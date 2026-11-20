#!/usr/bin/env python3
"""KidBuddy 原型本地服务：默认不发缓存，改完刷新即生效。

用法：
    python3 dev-server.py            # http://127.0.0.1:62528
    python3 dev-server.py 8080       # 指定端口

换端口时记得同步打开 http://127.0.0.1:<port>/interaction.html。
"""
import argparse
import errno
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class NoCacheHandler(SimpleHTTPRequestHandler):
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
    args = parser.parse_args()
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
