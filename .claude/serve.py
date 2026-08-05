"""開発用の静的ファイルサーバ。本番(Netlify)では不要。"""
import functools
import http.server
import os
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765

os.chdir(ROOT)


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == '__main__':
    handler = functools.partial(Handler, directory=ROOT)
    print('serving %s on http://127.0.0.1:%d' % (ROOT, PORT), flush=True)
    with Server(('127.0.0.1', PORT), handler) as httpd:
        httpd.serve_forever()
