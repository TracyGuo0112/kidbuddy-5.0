#!/usr/bin/env python3
"""KidBuddy 原型本地服务：默认不发缓存，改完刷新即生效。

用法：
    python3 dev-server.py            # http://127.0.0.1:62528
    python3 dev-server.py 8080       # 指定端口

换端口时记得同步打开 http://127.0.0.1:<port>/interaction.html。
"""
import argparse
import errno
import hashlib
import io
import json
import posixpath
import re
import shutil
import subprocess
import webbrowser
from functools import lru_cache, partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import BoundedSemaphore
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent
EDGE_TTS = shutil.which('edge-tts') or Path.home() / '.local/bin/edge-tts'
TTS_VOICES = {
    'zh-CN': ('zh-CN-XiaoyiNeural', 'zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiaNeural',
              'zh-CN-YunxiNeural', 'zh-CN-YunjianNeural'),
    'en-US': ('en-US-AnaNeural',),
}
TTS_LIMIT = 300
TTS_TIMEOUT = 10
TTS_SLOTS = BoundedSemaphore(4)
ENTRY = '/interaction.html'
PUBLIC_DIRS = ('assets', 'device', 'phone', 'shared')
FRAME_VIEWS = {
    'phone': 'phone/views/shell.inc',
    'guard': 'phone/views/guard.inc',
    'stories': 'phone/views/content-settings.inc',
    'mine': 'phone/views/account.inc',
    'content-settings': 'phone/views/content-settings.inc',
    'account': 'phone/views/account.inc',
    'messages': 'phone/views/messages.inc',
    'membership': 'phone/views/membership.inc',
    'device': 'device/view.inc',
}
STYLESHEET = re.compile(r"""<link\s+rel=["']stylesheet["']\s+href=["'](\./[^"']+\.css)["']\s*/?>""")
CSS_URL = re.compile(r"""url\(\s*(["']?)([^"')]+?)\1\s*\)""", re.I)
MODULE_SCRIPT = re.compile(r"""<script\s+type=["']module["'](?:\s+src=["']([^"']+)["'])?\s*>(.*?)</script>""", re.S)
STATIC_IMPORT = re.compile(
    r"""^\s*(?:import\s+(?:[^;'"()]*?\s+from\s*)?|export\s+(?:\{[^}]*\}|\*\s*(?:as\s+\w+)?)\s+from\s*)"""
    r"""["'](\.{1,2}/[^"']+\.m?js)["']""", re.M)
NAMED_IMPORT = re.compile(r"""^import\s+\{([^}]+)\}\s+from\s+['"][^'"]+['"];""", re.M)
NAMED_EXPORT = re.compile(r'^export (?=(?:const|(?:async )?function) (\w+))', re.M)


def write_bundle(static, name, extension, parts):
    directory = static / '_bundles'
    directory.mkdir(exist_ok=True)
    content = '\n'.join(parts).encode()
    digest = hashlib.sha256(content).hexdigest()[:8]
    filename = f'{name}.{digest}.{extension}'
    (directory / filename).write_bytes(content)
    return './_bundles/' + filename


def bundle_styles(html, name, static):
    styles = STYLESHEET.findall(html)
    if not styles:
        return html
    parts = []
    for href in styles:
        def rewrite(match):
            quote, url = match.groups()
            if url.startswith(('/', '#')) or urlsplit(url).scheme:
                return match.group()
            source = posixpath.join(posixpath.dirname(href), url)
            return f'url({quote}{posixpath.relpath(source, "_bundles")}{quote})'

        parts.append(CSS_URL.sub(rewrite, (static / href).read_text()))
    url = write_bundle(static, name, 'css', parts)
    link = f'<link rel="stylesheet" href="{url}">'
    first = STYLESHEET.search(html)
    return html[:first.start()] + link + STYLESHEET.sub('', html[first.end():])


def view_modules(html, name, static):
    modules = {}
    visited = set()

    def visit(path):
        path = posixpath.normpath(path)
        if path in visited:
            return
        visited.add(path)
        code = (static / path).read_text()
        for dependency in STATIC_IMPORT.findall(code):
            visit(posixpath.join(posixpath.dirname(path), dependency))
        # Keep dependencies before their consumers for the shared startup bundle.
        modules[path] = code

    # The entry guards its only module with a file: check for double-click previews.
    if name == 'interaction':
        visit('./shared/interaction.js')
    for src, code in MODULE_SCRIPT.findall(html):
        if src.startswith('./') and src.endswith(('.js', '.mjs')):
            visit(src)
        for path in STATIC_IMPORT.findall(code):
            visit(path)
    return modules


def bundle_helpers(static, name, modules):
    """Group closed, acyclic sets of named const/function exports, preserving private scopes."""
    parts = []
    exports = set()
    for path, code in modules.items():
        imports = NAMED_IMPORT.findall(code)
        required = {key.strip() for group in imports for key in group.split(',') if key.strip()}
        names = NAMED_EXPORT.findall(code)
        body = NAMED_EXPORT.sub('', NAMED_IMPORT.sub('', code))
        # A forwarded binding already has its export in the dependency.
        body = re.sub(r'^export \{ (\w+) \};$', lambda m: '' if m[1] in required else m[0], body, flags=re.M)
        if (not required <= exports or not names or exports.intersection(names)
                or re.search(r'^(import|export)\b|\bimport\s*[.(]', body, re.M)):
            raise ValueError(f'Unsupported startup module: {path}')
        exports.update(names)
        bindings = ', '.join(names)
        parts.append(f'// {path}\nexport const {{ {bindings} }} = (() => {{\n{body.strip()}\n'
                     f'return {{ {bindings} }};\n}})();')
    return write_bundle(static, name, 'js', parts)


def startup_bundles(static, graphs):
    # Reuse one URL in every frame, including when requests start concurrently.
    common = set.intersection(*(set(graphs[key]) for key in ('interaction', 'phone', 'guard', 'device')))
    shared = {path: code for path, code in graphs['interaction'].items() if path in common}
    device = {path: code for path, code in graphs['device'].items()
              if path.startswith('device/') and not STATIC_IMPORT.search(code)
              and not any(path in graph for key, graph in graphs.items() if key != 'device')}
    aliases = {}
    for name, group in [('common', shared), ('device', device)]:
        if len(group) > 1:
            url = bundle_helpers(static, name, group)
            aliases.update(dict.fromkeys(group, url))
    return aliases


def build_view(html, name, modules, aliases):
    hints = []
    imports = {'./' + path: aliases[path] for path in modules if path in aliases}
    if imports:
        mapping = json.dumps({'imports': imports}, separators=(',', ':'))
        hints.append(f'<script type="importmap">{mapping}</script>')
    if name == 'device':
        hints.append('<link rel="preload" as="image" href="./assets/bobo-front-idle.webp">')
    paths = dict.fromkeys(aliases.get(path, './' + path) for path in modules)
    hints.extend(f'<link rel="modulepreload" href="{path}">' for path in paths)
    # Keep charset first and resolve the import map before any module script.
    stylesheet = STYLESHEET.search(html)
    pos = stylesheet.end() if stylesheet else html.index('</title>') + len('</title>')
    return html[:pos] + '\n  ' + '\n  '.join(hints) + html[pos:]


def cache_route(pattern, policy):
    return {'src': pattern, 'headers': {'Cache-Control': 'public, ' + policy}, 'continue': True}


def build_vercel():
    output = ROOT / '.vercel' / 'output'
    static = output / 'static'
    if output.exists():
        shutil.rmtree(output)
    static.mkdir(parents=True)
    for directory in PUBLIC_DIRS:
        shutil.copytree(ROOT / directory, static / directory,
                        ignore=shutil.ignore_patterns('.*', '*.inc', '*.bundle.js'))
    templates = {'interaction': ENTRY[1:], **FRAME_VIEWS}
    views = {name: bundle_styles((ROOT / src).read_text(), name, static) for name, src in templates.items()}
    graphs = {name: view_modules(html, name, static) for name, html in views.items()}
    aliases = startup_bundles(static, graphs)
    frames = static / '_frames'
    frames.mkdir()
    for name, html in views.items():
        target = static / ENTRY[1:] if name == 'interaction' else frames / (name + '.html')
        target.write_text(build_view(html, name, graphs[name], aliases))

    # Keep the browser URL at the entry so relative assets and same-origin messages still work.
    entry_path = r'^/interaction\.html$'
    frame_query = {'type': 'query', 'key': 'frame'}
    routes = [
        {'src': entry_path, 'has': [
            {**frame_query, 'value': '|'.join(FRAME_VIEWS)},
            {'type': 'header', 'key': 'sec-fetch-dest', 'value': 'document'},
        ], 'status': 302, 'headers': {'Location': ENTRY, 'Cache-Control': 'no-store'}},
        cache_route(r'^/(interaction\.html)?$', 'max-age=0, must-revalidate'),
    ]
    for name in FRAME_VIEWS:
        target = frames / (name + '.html')
        routes.append({'src': entry_path, 'has': [{**frame_query, 'value': name}],
                       'dest': '/' + target.relative_to(static).as_posix()})
    routes.extend([
        {'src': entry_path, 'has': [frame_query], 'status': 404},
        {'src': '^/_frames/.*$', 'status': 404},
        {'src': '^/$', 'dest': ENTRY},
        cache_route('^/_bundles/.*$', 'max-age=31536000, immutable'),
        cache_route('^/assets/.*$', 'max-age=604800, stale-while-revalidate=2592000'),
        cache_route('^/(device|phone|shared)/.*$', 'max-age=3600, stale-while-revalidate=86400'),
        {'handle': 'filesystem'},
    ])
    (output / 'config.json').write_text(json.dumps({'version': 3, 'routes': routes}, indent=2) + '\n')


@lru_cache(maxsize=64)
def synthesize(text, voice):
    # Keep private text out of the process list and child-process logs.
    result = subprocess.run([EDGE_TTS, '--voice', voice, '--file', '-'],
                            input=text.encode('utf-8'), stdout=subprocess.PIPE,
                            stderr=subprocess.DEVNULL, timeout=TTS_TIMEOUT, check=True)
    if not result.stdout:
        raise OSError('Empty audio')
    return result.stdout


class NoCacheHandler(SimpleHTTPRequestHandler):
    def serve_tts(self, query):
        if self.headers.get('Sec-Fetch-Site', 'same-origin') not in ('same-origin', 'none'):
            return self.send_error(403)
        params = parse_qs(query, keep_blank_values=True)
        if params.keys() - {'text', 'lang', 'voice'} or any(len(v) != 1 for v in params.values()):
            return self.send_error(400)
        text = params.get('text', [''])[0]
        lang = params.get('lang', ['zh-CN'])[0]
        voices = TTS_VOICES.get(lang)
        if not voices or not text.strip() or len(text) > TTS_LIMIT or '\ufffd' in text or '\0' in text:
            return self.send_error(400)
        voice = params.get('voice', voices)[0]
        if voice not in voices:
            return self.send_error(400)
        if not TTS_SLOTS.acquire(blocking=False):
            return self.send_error(429)
        try:
            audio = synthesize(' '.join(text.split()), voice)
        except subprocess.TimeoutExpired:
            return self.send_error(504)
        except (OSError, subprocess.CalledProcessError):
            return self.send_error(503)
        finally:
            TTS_SLOTS.release()
        self.send_response(200)
        self.send_header('Content-Type', 'audio/mpeg')
        self.send_header('Content-Length', str(len(audio)))
        self.end_headers()
        return io.BytesIO(audio)

    def redirect_to_entry(self, query=''):
        self.send_response(302)
        self.send_header('Location', ENTRY + ('?' + query if query else ''))
        self.send_header('Content-Length', '0')
        self.end_headers()

    def send_head(self):
        url = urlsplit(self.path)
        if url.path == '/api/tts' and self.command == 'GET':
            return self.serve_tts(url.query)
        if url.path == '/':
            return self.redirect_to_entry(url.query)
        if url.path == ENTRY:
            frames = parse_qs(url.query, keep_blank_values=True).get('frame')
            if frames is None:
                return super().send_head()
            if len(frames) != 1 or frames[0] not in FRAME_VIEWS:
                return self.send_error(404)
            dest = self.headers.get('Sec-Fetch-Dest')
            # Older browsers may identify same-origin frames only by their referrer.
            if dest is None:
                referrer = urlsplit(self.headers.get('Referer', ''))
                dest = 'iframe' if referrer.path == ENTRY and referrer.netloc == self.headers['Host'] else 'document'
            if dest not in ('iframe', 'frame'):
                return self.redirect_to_entry()
            content = (ROOT / FRAME_VIEWS[frames[0]]).read_bytes()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(content)))
            self.end_headers()
            return io.BytesIO(content)
        resource = Path(self.translate_path(self.path)).resolve()
        if ROOT not in resource.parents:
            return self.send_error(404)
        parts = resource.relative_to(ROOT).parts
        if (parts[0] not in PUBLIC_DIRS or
                any(part.startswith('.') for part in parts) or resource.suffix == '.inc' or not resource.is_file()):
            return self.send_error(404)
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # Interrupting a spoken turn can close an in-flight download.
            self.close_connection = True

    def log_message(self, fmt, *args):
        if getattr(self, 'path', '').startswith('/api/tts'):
            return
        # 只记录 4xx/5xx，避免刷屏
        status = args[1] if len(args) > 1 else ''
        if str(status).startswith(('4', '5')):
            super().log_message(fmt, *args)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('port', nargs='?', type=int, default=62528)
    parser.add_argument('--open', action='store_true')
    parser.add_argument('--build', action='store_true', help='Build the static Vercel deployment')
    args = parser.parse_args()
    if args.build:
        build_vercel()
        return
    handler = partial(NoCacheHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), handler)
    except OSError as error:
        if error.errno != errno.EADDRINUSE or not args.open:
            raise
        server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    url = f'http://127.0.0.1:{server.server_port}/interaction.html'
    print(f'KidBuddy 原型已启动：{url}', flush=True)
    if args.open:
        webbrowser.open(url)
    print('按 Ctrl+C 停止。')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止')


if __name__ == '__main__':
    main()
