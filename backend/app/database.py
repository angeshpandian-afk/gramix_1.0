from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import get_settings

settings = get_settings()

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    future=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def ensure_schema_migrations(target_engine=engine) -> None:
    """Safely add newly introduced columns on existing databases without dropping data."""
    inspector = inspect(target_engine)
    if "user_profiles" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("user_profiles")}
    additions = [
        ("selected_documents", "JSON DEFAULT '[]' NOT NULL"),
        ("has_aadhaar", "BOOLEAN DEFAULT 0 NOT NULL"),
        ("aadhaar_masked", "VARCHAR(32)"),
        ("has_pan", "BOOLEAN DEFAULT 0 NOT NULL"),
        ("pan_masked", "VARCHAR(32)"),
        ("has_voter_id", "BOOLEAN DEFAULT 0 NOT NULL"),
        ("voter_id_masked", "VARCHAR(32)"),
        ("has_smart_card", "BOOLEAN DEFAULT 0 NOT NULL"),
        ("smart_card_masked", "VARCHAR(32)"),
        ("has_driving_licence", "BOOLEAN DEFAULT 0 NOT NULL"),
        ("driving_licence_masked", "VARCHAR(32)"),
        ("has_other_document", "BOOLEAN DEFAULT 0 NOT NULL"),
        ("other_document_name", "VARCHAR(160)"),
        ("other_document_masked", "VARCHAR(64)"),
    ]
    with target_engine.begin() as conn:
        for col_name, col_type in additions:
            if col_name not in existing:
                conn.execute(text(f"ALTER TABLE user_profiles ADD COLUMN {col_name} {col_type}"))


def get_db():
    """Yield a transactional database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
