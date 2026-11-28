import sys
from pathlib import Path

# Tambahkan folder backend-web-api ke Python path agar seluruh modul terbaca di Vercel Serverless
BACKEND_DIR = Path(__file__).resolve().parent.parent / "WEB" / "backend-web-api"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402, F401
