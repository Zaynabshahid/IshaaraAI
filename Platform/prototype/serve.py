"""Local web server for the Ishaara AI prototype.
Serves the Platform folder (the page needs ../data and ../../library/avatars), then open:
    http://localhost:8000/prototype/web/index.html      (demo)
    http://localhost:8000/prototype/web/avatar.html     (avatar test page)
Run from Platform:  python prototype/serve.py   [port]
or double click Start_Demo.bat in this folder.
"""
import http.server, sys, functools, os, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript',
                      '.vrm': 'model/gltf-binary', '.json': 'application/json'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *a): pass
    def send_head(self):
        """Adds HTTP Range support so <video> can seek."""
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = re.match(r'bytes=(\d*)-(\d*)', rng)
        size = os.path.getsize(path)
        start = int(m.group(1)) if m and m.group(1) else 0
        end = int(m.group(2)) if m and m.group(2) else size - 1
        end = min(end, size - 1)
        f = open(path, 'rb'); f.seek(start)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(end - start + 1))
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        self._left = end - start + 1
        return f
    def copyfile(self, src, dst):
        left = getattr(self, '_left', None)
        if left is None:
            return super().copyfile(src, dst)
        while left > 0:
            buf = src.read(min(65536, left))
            if not buf: break
            dst.write(buf); left -= len(buf)
        self._left = None

print(f"Serving {ROOT} on http://localhost:{PORT}/prototype/web/index.html  (Ctrl+C to stop)")
http.server.ThreadingHTTPServer(('', PORT), functools.partial(Handler, directory=str(ROOT))).serve_forever()
