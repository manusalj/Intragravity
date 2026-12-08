#!/usr/bin/env python3
"""API mínima para editar las cards de la landing desde el propio sitio.

  PUT  /api/products   guarda la lista completa de productos en data/products.json
  POST /api/images     guarda una imagen (data URL png/jpeg/webp) y devuelve su ruta

Sin autenticación a propósito (temporal). Solo usa la librería estándar.
En local también sirve el sitio:  python3 api/server.py  ->  http://localhost:8000
"""
import base64
import binascii
import json
import os
import re
import secrets
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATIC_DIR = os.environ.get("STATIC_DIR", str(ROOT) if (ROOT / "index.html").exists() else "")
DATA = Path(os.environ.get("DATA_DIR", ROOT / "data"))
PRODUCTS = DATA / "products.json"
UPLOADS = DATA / "uploads"
PORT = int(os.environ.get("PORT", "8000"))

MAX_BODY = 12 * 1024 * 1024
MAX_IMAGE = 8 * 1024 * 1024
MAX_PRODUCTS = 24

ID_RE = re.compile(r"^[a-z0-9-]{1,40}$")
URL_RE = re.compile(r"^https?://[^\s<>\"']{1,300}$")
IMAGE_RE = re.compile(r"^(assets/[\w./-]{1,200}|data/uploads/[\w.-]{1,120}|https://[^\s<>\"']{1,500})$")
DATA_URL_RE = re.compile(r"^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$")
CONTROL_RE = re.compile(r"[\x00-\x09\x0b-\x1f\x7f]")  # deja pasar solo los saltos de línea
MAX_DESCRIPTION = 240
MAX_MRR = 32

lock = threading.Lock()


def write_atomic(path: Path, data: bytes) -> None:
    tmp = path.with_name(f".{path.name}.{secrets.token_hex(4)}.tmp")
    tmp.write_bytes(data)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path)


def is_image(kind: str, raw: bytes) -> bool:
    if kind == "png":
        return raw.startswith(b"\x89PNG\r\n\x1a\n")
    if kind == "jpeg":
        return raw.startswith(b"\xff\xd8\xff")
    return raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"


def clean_products(items) -> list:
    if not isinstance(items, list) or not 0 < len(items) <= MAX_PRODUCTS:
        raise ValueError("Lista de productos inválida")
    out, seen = [], set()
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Producto inválido")
        pid = str(item.get("id", "")).strip()
        name = str(item.get("name", "")).strip()
        url = str(item.get("url", "")).strip()
        image = str(item.get("image") or "").strip()
        description = CONTROL_RE.sub("", str(item.get("description") or "")).strip()
        mrr = CONTROL_RE.sub("", str(item.get("mrr") or "")).replace("\n", " ").strip()
        if not ID_RE.match(pid) or pid in seen:
            raise ValueError(f"Identificador inválido: {pid!r}")
        if not 0 < len(name) <= 40:
            raise ValueError("El nombre debe tener entre 1 y 40 caracteres")
        if not URL_RE.match(url):
            raise ValueError("La URL debe empezar con http:// o https://")
        if image and (not IMAGE_RE.match(image) or ".." in image):
            raise ValueError("Ruta de imagen inválida")
        if len(description) > MAX_DESCRIPTION:
            raise ValueError(f"La descripción admite hasta {MAX_DESCRIPTION} caracteres")
        if len(mrr) > MAX_MRR:
            raise ValueError(f"El MRR admite hasta {MAX_MRR} caracteres")
        seen.add(pid)
        out.append({"id": pid, "name": name, "url": url, "image": image, "description": description, "mrr": mrr})
    return out


def prune_uploads(products: list) -> None:
    """Borra imágenes que ya nadie usa (con más de una hora, por si hay una subida en curso)."""
    used = {p["image"].rsplit("/", 1)[-1] for p in products if p["image"].startswith("data/uploads/")}
    for f in UPLOADS.glob("*"):
        if f.is_file() and f.name not in used and time.time() - f.stat().st_mtime > 3600:
            f.unlink(missing_ok=True)


class Handler(SimpleHTTPRequestHandler):
    server_version = "intragravity"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR or None, **kwargs)

    def end_headers(self):
        if self.path.startswith(("/api/", "/data/")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        if self.path.startswith("/api/"):
            super().log_message(fmt, *args)

    def reply(self, status: int, payload) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if not 0 < length <= MAX_BODY:
            raise ValueError("La petición está vacía o es demasiado grande")
        try:
            return json.loads(self.rfile.read(length))
        except json.JSONDecodeError as e:
            raise ValueError("JSON inválido") from e

    def handle_api(self, routes: dict) -> None:
        action = routes.get(self.path)
        if not action:
            return self.reply(404, {"error": "No encontrado"})
        try:
            action()
        except ValueError as e:  # incluye JSON mal formado
            self.reply(400, {"error": str(e)})
        except Exception as e:  # noqa: BLE001
            self.log_error("error: %r", e)
            self.reply(500, {"error": "Error del servidor"})

    def do_GET(self):
        if not STATIC_DIR:
            return self.reply(404, {"error": "No encontrado"})
        super().do_GET()

    def do_HEAD(self):
        if not STATIC_DIR:
            return self.reply(404, {"error": "No encontrado"})
        super().do_HEAD()

    def do_PUT(self):
        self.handle_api({"/api/products": self.save_products})

    def do_POST(self):
        self.handle_api({"/api/images": self.save_image})

    def save_products(self):
        products = clean_products(self.read_json())
        with lock:
            DATA.mkdir(parents=True, exist_ok=True)
            write_atomic(PRODUCTS, json.dumps(products, ensure_ascii=False, indent=2).encode() + b"\n")
            prune_uploads(products)
        self.reply(200, {"products": products})

    def save_image(self):
        payload = self.read_json()
        pid = str(payload.get("id", ""))
        match = DATA_URL_RE.match(str(payload.get("data", "")))
        if not ID_RE.match(pid) or not match:
            raise ValueError("Imagen inválida: usa PNG, JPEG o WebP")
        kind = match.group(1)
        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except binascii.Error as e:
            raise ValueError("Imagen dañada") from e
        if len(raw) > MAX_IMAGE:
            raise ValueError("La imagen pesa más de 8 MB")
        if not is_image(kind, raw):
            raise ValueError("El archivo no es una imagen válida")
        name = f"{pid}-{int(time.time())}-{secrets.token_hex(3)}.{'jpg' if kind == 'jpeg' else kind}"
        with lock:
            UPLOADS.mkdir(parents=True, exist_ok=True)
            write_atomic(UPLOADS / name, raw)
        self.reply(201, {"image": f"data/uploads/{name}"})


if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1" if STATIC_DIR else "0.0.0.0")
    print(f"Intragravity en http://{host}:{PORT}  (datos en {DATA})", flush=True)
    ThreadingHTTPServer((host, PORT), Handler).serve_forever()
