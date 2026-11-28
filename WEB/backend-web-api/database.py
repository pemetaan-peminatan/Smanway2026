import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

DEFAULT_SQLITE_PATH = BASE_DIR / "pemetaan_web.db"
RAW_DATABASE_URL = os.getenv(
    "DATABASE_URL", f"sqlite:///{DEFAULT_SQLITE_PATH.as_posix()}"
).strip()

# Normalisasi prefix URL database untuk SQLAlchemy 2 (kompatibel Supabase Pooler + Vercel)
if RAW_DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = RAW_DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif RAW_DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = RAW_DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
elif RAW_DATABASE_URL.startswith("sqlite:///./"):
    rel_name = RAW_DATABASE_URL.replace("sqlite:///./", "", 1)
    DATABASE_URL = f"sqlite:///{(BASE_DIR / rel_name).as_posix()}"
else:
    DATABASE_URL = RAW_DATABASE_URL

is_sqlite = DATABASE_URL.startswith("sqlite")
is_psycopg3 = DATABASE_URL.startswith("postgresql+psycopg://")
is_vercel = os.getenv("VERCEL") == "1"

engine_kwargs = {"pool_pre_ping": True}
if is_sqlite:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    if is_psycopg3:
        # Wajib untuk Supabase Transaction Pooler (PgBouncer port 6543) agar tidak kena DuplicatePreparedStatement
        engine_kwargs["connect_args"] = {"prepare_threshold": None}
    if is_vercel:
        # Di Vercel Serverless + Supabase Pooler, NullPool mencegah kehabisan koneksi pool
        engine_kwargs["poolclass"] = NullPool

engine = create_engine(DATABASE_URL, **engine_kwargs)

if is_sqlite:
    @event.listens_for(engine, "connect")
    def _enable_sqlite_fk(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
