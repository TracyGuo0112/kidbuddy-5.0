#!/usr/bin/env python3
"""KidBuddy 原型本地服务：默认不发缓存，改完刷新即生效。

用法：
    python3 dev-server.py            # http://127.0.0.1:62528
    python3 dev-server.py 8080       # 指定端口

换端口时记得同步打开 http://127.0.0.1:<port>/interaction.html。
"""
import argparse
import errno
import io
import json
import shutil
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent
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


def build_vercel():
    output = ROOT / '.vercel' / 'output'
    static = output / 'static'
    if output.exists():
        shutil.rmtree(output)
    static.mkdir(parents=True)
    shutil.copyfile(ROOT / ENTRY[1:], static / ENTRY[1:])
    for directory in PUBLIC_DIRS:
        shutil.copytree(ROOT / directory, static / directory,
                        ignore=shutil.ignore_patterns('.*', '*.inc', '*.bundle.js'))

    # Keep the browser URL at the entry so relative assets and same-origin messages still work.
    entry_path = r'^/interaction\.html$'
    frame_query = {'type': 'query', 'key': 'frame'}
    routes = [
        {'src': entry_path, 'has': [
            {**frame_query, 'value': '|'.join(FRAME_VIEWS)},
            {'type': 'header', 'key': 'sec-fetch-dest', 'value': 'document'},
        ], 'status': 302, 'headers': {'Location': ENTRY, 'Cache-Control': 'no-store'}},
    ]
    frames = static / '_frames'
    frames.mkdir()
    for name, template in FRAME_VIEWS.items():
        target = frames / (name + '.html')
        shutil.copyfile(ROOT / template, target)
        routes.append({'src': entry_path, 'has': [{**frame_query, 'value': name}],
                       'dest': '/' + target.relative_to(static).as_posix()})
    routes.extend([
        {'src': entry_path, 'has': [frame_query], 'status': 404},
        {'src': '^/_frames/.*$', 'status': 404},
        {'src': '^/$', 'dest': ENTRY},
        {'handle': 'filesystem'},
    ])
    (output / 'config.json').write_text(json.dumps({'version': 3, 'routes': routes}, indent=2) + '\n')


class NoCacheHandler(SimpleHTTPRequestHandler):
    def redirect_to_entry(self, query=''):
        self.send_response(302)
        self.send_header('Location', ENTRY + ('?' + query if query else ''))
        self.send_header('Content-Length', '0')
        self.end_headers()

    def send_head(self):
        url = urlsplit(self.path)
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

    def log_message(self, fmt, *args):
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
