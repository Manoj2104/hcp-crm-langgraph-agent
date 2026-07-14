import os
import sys
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from backend.config import settings

Base = declarative_base()

# Attempt to connect to PostgreSQL. Fallback to SQLite if connection fails.
DATABASE_URL = settings.DATABASE_URL
engine = None

if not DATABASE_URL or DATABASE_URL.startswith("sqlite"):
    print("Database URL is empty or configured for SQLite. Using SQLite fallback...")
    DATABASE_URL = "sqlite:///./hcp_crm.db"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    try:
        # Convert standard URL to use pg8000 dialect for pure Python compatibility
        pg_url = DATABASE_URL
        if DATABASE_URL.startswith("postgresql://"):
            pg_url = DATABASE_URL.replace("postgresql://", "postgresql+pg8000://", 1)
            
        print(f"Connecting to PostgreSQL at {pg_url}...")
        engine = create_engine(pg_url, pool_pre_ping=True)
        # Test connection
        conn = engine.connect()
        conn.close()
        print("Connected to PostgreSQL successfully.")
    except Exception as e:
        print(f"PostgreSQL connection failed: {e}")
        print("Falling back to local SQLite database (hcp_crm.db)...")
        DATABASE_URL = "sqlite:///./hcp_crm.db"
        engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
