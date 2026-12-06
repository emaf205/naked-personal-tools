"""NAKED local launcher. Serve only the tools and the explicitly selected image."""
import argparse
import mimetypes
import secrets
import sys
import threading
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
SITE = (ROOT.parent / "site").resolve()
MAX_IMAGE = 32 * 1024 * 1024
MIMES = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json"}

def image_bytes(path):
    with path.expanduser().open("rb") as file:
        data = file.read(MAX_IMAGE + 1)
    if not data or len(data) > MAX_IMAGE:
        raise ValueError("Choose a non-empty image of at most 32 MB.")
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return data, "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return data, "image/jpeg"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return data, "image/gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return data, "image/webp"
    raise ValueError("Use a PNG, JPEG, GIF, or WebP image.")

def site_asset(path):
    parts = path.split("/")
    if any(p.startswith(".") or p == "_headers" or "\\" in p for p in parts):
        return None
    target = (SITE / path).resolve()
    if target.is_dir():
        target = (target / "index.html").resolve()
    try:
        target.relative_to(SITE)
    except ValueError:
        return None
    return target if target.is_file() else None

def main():
    parser = argparse.ArgumentParser(description="Open NAKED tools in your local browser.")
    parser.add_argument("tool", nargs="?", choices=("menu", "palette", "transcript", "pdf", "voce"), default="menu")
    parser.add_argument("image", nargs="?", type=Path, help="PNG, JPEG, GIF or WebP for palette")
    parser.add_argument("--port", type=int, default=8765, help="local port (default: 8765)")
    parser.add_argument("--no-browser", action="store_true", help="print the URL only")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("--port must be between 1 and 65535")
    if args.image and args.tool != "palette":
        parser.error("an image is only accepted with palette")
    try:
        preloaded = image_bytes(args.image) if args.image else None
    except (OSError, ValueError) as err:
        parser.error(str(err))
    token = "/local-input/" + secrets.token_urlsafe(24) if preloaded else None
    pages = {"/": ROOT / "index.html", "/palette/": ROOT / "palette.html",
             "/palette.js": ROOT / "palette.js", "/local.css": ROOT / "local.css"}

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.serve(head=False)
        def do_HEAD(self):
            self.serve(head=True)
        def serve(self, head):
            if self.headers.get("Host") not in {"127.0.0.1:" + str(args.port), "localhost:" + str(args.port)}:
                self.send_error(HTTPStatus.FORBIDDEN)
                return
            path = unquote(urlsplit(self.path).path)
            local_ui = path in pages
            try:
                if preloaded and path == token:
                    data, mime = preloaded
                else:
                    file = pages.get(path)
                    if file is None and path.startswith("/site/") and not path.startswith("/site//"):
                        file = site_asset(path[len("/site/"):])
                    if file is None or not file.is_file():
                        self.send_error(HTTPStatus.NOT_FOUND)
                        return
                    data = file.read_bytes()
                    mime = MIMES.get(file.suffix, mimetypes.guess_type(str(file))[0] or "application/octet-stream")
            except (OSError, ValueError, RuntimeError):
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            if local_ui:
                self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
            self.end_headers()
            if not head:
                self.wfile.write(data)
        def log_message(self, fmt, *values):
            return  # Do not log capability paths or local input activity.

    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except OSError as err:
        print("NAKED could not open port %s. Try --port 8766. (%s)" % (args.port, err), file=sys.stderr)
        return 1
    url = "http://127.0.0.1:%s/" % args.port
    if args.tool == "palette":
        url += "palette/" + ("?image=" + token if token else "")
    elif args.tool == "transcript":
        url += "site/tools/transcript-to-article/index.html"
    elif args.tool == "pdf":
        url += "site/tools/simple-pdf-sign/index.html"
    elif args.tool == "voce":
        url += "site/tools/studio-voce/index.html"
    print("NAKED local: " + url, flush=True)
    print("Keep this window open while working. Ctrl+C stops NAKED.", flush=True)
    with server:
        if not args.no_browser:
            threading.Timer(0.15, webbrowser.open, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0

if __name__ == "__main__":
    sys.exit(main())
