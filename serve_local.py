import os
import json
import mimetypes
import re
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from email.parser import BytesParser


PROJECT_PREFIX = "/VAMSIKRISHNAPORTFOLIO"
UPLOAD_DIRECTORY = os.path.join(os.path.dirname(__file__), "assets", "uploads")
PHOTO_MANIFEST = os.path.join(UPLOAD_DIRECTORY, "photos.json")
ALLOWED_PHOTO_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/avif": ".avif",
}


class PortfolioHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def translate_path(self, path):
        url_path = urlsplit(path).path
        if url_path == PROJECT_PREFIX:
            path = "/"
        elif url_path.startswith(PROJECT_PREFIX + "/"):
            path = url_path[len(PROJECT_PREFIX):]
        return super().translate_path(path)

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def load_photo_manifest(self):
        try:
            with open(PHOTO_MANIFEST, "r", encoding="utf-8-sig") as manifest_file:
                photos = json.load(manifest_file)
                return photos if isinstance(photos, list) else []
        except (FileNotFoundError, json.JSONDecodeError):
            return []

    def save_photo_manifest(self, photos):
        os.makedirs(UPLOAD_DIRECTORY, exist_ok=True)
        with open(PHOTO_MANIFEST, "w", encoding="utf-8") as manifest_file:
            json.dump(photos, manifest_file, ensure_ascii=False, indent=2)

    def do_GET(self):
        if urlsplit(self.path).path == "/api/photos":
            self.send_json(200, self.load_photo_manifest())
            return
        super().do_GET()

    def do_POST(self):
        if urlsplit(self.path).path != "/api/photos/upload":
            self.send_json(404, {"error": "Not found"})
            return

        content_type = self.headers.get("Content-Type", "")
        content_length = int(self.headers.get("Content-Length", "0"))
        if "multipart/form-data" not in content_type or content_length <= 0:
            self.send_json(400, {"error": "A photo file is required"})
            return

        body = self.rfile.read(content_length)
        message = BytesParser().parsebytes(
            f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("ascii")
            + body
        )
        saved_photos = []

        for part in message.walk():
            if part.is_multipart():
                continue
            if part.get_content_disposition() != "form-data":
                continue
            filename = part.get_filename()
            mime_type = part.get_content_type()
            data = part.get_payload(decode=True)
            if not filename or mime_type not in ALLOWED_PHOTO_TYPES or not data:
                continue

            os.makedirs(UPLOAD_DIRECTORY, exist_ok=True)
            photo_id = f"uploaded-{uuid.uuid4().hex}"
            safe_name = re.sub(r"[^A-Za-z0-9._-]+", "-", os.path.basename(filename)).strip("-")
            extension = ALLOWED_PHOTO_TYPES[mime_type]
            disk_name = f"{photo_id}{extension}"
            disk_path = os.path.join(UPLOAD_DIRECTORY, disk_name)
            with open(disk_path, "wb") as photo_file:
                photo_file.write(data)

            title = os.path.splitext(safe_name)[0] or "Uploaded photo"
            photo = {
                "id": photo_id,
                "title": title,
                "caption": "",
                "url": f"assets/uploads/{disk_name}",
                "createdAt": int(__import__("time").time() * 1000),
            }
            photos = self.load_photo_manifest()
            photos.append(photo)
            self.save_photo_manifest(photos)
            saved_photos.append(photo)

        if not saved_photos:
            self.send_json(400, {"error": "No supported photo files were uploaded"})
            return
        self.send_json(201, {"photos": saved_photos})


if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    address = (host, port)
    with ThreadingHTTPServer(address, PortfolioHandler) as server:
        print(f"Serving portfolio at http://{address[0]}:{address[1]}/")
        print(f"Also available at http://{address[0]}:{address[1]}{PROJECT_PREFIX}/")
        server.serve_forever()
