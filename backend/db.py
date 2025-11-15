# backend/db.py
from sqlmodel import create_engine, SQLModel, Session
from sqlalchemy.pool import StaticPool
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://ammar@localhost:5432/meduuu")

# Create engine
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
else:
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)

def get_session():
    """Dependency for getting database session"""
    with Session(engine) as session:
        yield session
