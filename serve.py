"""Preview the site. Double-click "Open site.bat", or run: python serve.py"""
import functools
import http.server
import pathlib
import sys
import threading
import time
import webbrowser

PORT = 4174
URL = f"http://127.0.0.1:{PORT}/"


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".webp": "image/webp",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # so a second start is noticed on Windows


if "--open" in sys.argv:
    threading.Timer(0.6, webbrowser.open, [URL]).start()
try:
    root = pathlib.Path(__file__).parent
    server = Server(("127.0.0.1", PORT), functools.partial(Handler, directory=root))
except OSError:
    print(f"The preview is already running at {URL}")
    time.sleep(1)  # let the browser open first
    sys.exit()
print(f"Site running at {URL}  (close this window to stop it)")
server.serve_forever()
