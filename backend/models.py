# backend/models.py
from typing import Optional, Dict, Any
from sqlmodel import SQLModel, Field, Column, JSON, Text
from datetime import datetime
from sqlalchemy import DateTime

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: Optional[str] = None  # Made optional for old users
    email: str = Field(index=True, unique=True)
    password_hash: Optional[str] = None  # New schema
    role: str = Field(default="student")  # student, admin
    created_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))
    # Legacy fields for old database schema
    username: Optional[str] = Field(default=None)
    hashed_password: Optional[str] = Field(default=None)  # Old schema password hash

class LibraryDocs(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    author: Optional[str] = None
    tags: Optional[str] = None  # JSON string or comma-separated
    description: Optional[str] = None
    file_path: str
    uploaded_by: Optional[int] = Field(default=None, foreign_key="user.id")
    created_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

class Models(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    system: Optional[str] = None
    organ: Optional[str] = None
    file_path: str
    labels_json: Optional[str] = None  # JSON string
    layers_json: Optional[str] = None  # JSON string

class Cases(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    system: Optional[str] = None
    difficulty: Optional[str] = None  # beginner, intermediate, advanced, expert
    json_content: str = Field(sa_column=Column(Text))  # Full case JSON
    created_by: Optional[int] = Field(default=None, foreign_key="user.id")
    created_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

class Conversations(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    messages_json: str = Field(sa_column=Column(Text))  # JSON array of messages
    created_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

class Simulations(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    case_id: int = Field(foreign_key="cases.id")
    user_id: int = Field(foreign_key="user.id")
    state_json: str = Field(sa_column=Column(Text))  # Current simulation state
    score: Optional[float] = None
    created_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))
    updated_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

class AIUsage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: Optional[int] = Field(default=None, foreign_key="user.id")
    endpoint: str  # e.g., "chat", "generate-case", "embedding"
    tokens_in: int = 0
    tokens_out: int = 0
    cost_estimate: Optional[float] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

# Legacy models for backward compatibility
class LibraryResource(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    filename: str
    description: Optional[str]
    uploaded_by: Optional[int]

class CaseRecord(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    content: str
    created_by: Optional[int]
    created_at: datetime = Field(default_factory=datetime.utcnow)

class QuizRecord(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    data_json: str

class UserProgress(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int
    type: str
    item_id: int
    progress_json: str
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class CaseAssessment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    case_id: int = Field(foreign_key="cases.id")
    assessment_json: str = Field(sa_column=Column(Text))  # Full assessment JSON with questions
    metadata_json: str = Field(sa_column=Column(Text))  # Metadata like difficulty, time_limit
    created_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

class AssessmentRecord(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    assessment_id: int = Field(foreign_key="caseassessment.id")
    user_id: int = Field(foreign_key="user.id")
    case_id: int = Field(foreign_key="cases.id")
    answers_json: str = Field(sa_column=Column(Text))  # JSON array of answers
    score: Optional[float] = None  # Overall score (0-100)
    total_points: Optional[float] = None
    earned_points: Optional[float] = None
    submitted_at: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))

class UserActiveTime(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    date: datetime = Field(sa_column=Column(DateTime(timezone=True)))  # Date (without time) for daily aggregation
    active_minutes: float = Field(default=0.0)  # Total active minutes for this day
    last_updated: datetime = Field(default_factory=datetime.utcnow, sa_column=Column(DateTime(timezone=True)))
