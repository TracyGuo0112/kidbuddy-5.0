#!/usr/bin/env python3
"""KidBuddy 原型本地服务：默认不发缓存，改完刷新即生效。

用法：
    python3 dev-server.py            # http://127.0.0.1:4400
    python3 dev-server.py 8080       # 指定端口

换端口时记得同步打开 http://127.0.0.1:<port>/interaction.html。
"""
import sys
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
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4400
    handler = partial(NoCacheHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', port), handler)
    print(f'KidBuddy 原型已启动：http://127.0.0.1:{port}/interaction.html')
    print('按 Ctrl+C 停止。')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止')


if __name__ == '__main__':
    main()
