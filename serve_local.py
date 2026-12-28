import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


PROJECT_PREFIX = "/VAMSIKRISHNAPORTFOLIO"


class PortfolioHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        url_path = urlsplit(path).path
        if url_path == PROJECT_PREFIX:
            path = "/"
        elif url_path.startswith(PROJECT_PREFIX + "/"):
            path = url_path[len(PROJECT_PREFIX):]
        return super().translate_path(path)


if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    address = (host, port)
    with ThreadingHTTPServer(address, PortfolioHandler) as server:
        print(f"Serving portfolio at http://{address[0]}:{address[1]}/")
        print(f"Also available at http://{address[0]}:{address[1]}{PROJECT_PREFIX}/")
        server.serve_forever()
