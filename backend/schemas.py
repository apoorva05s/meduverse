# backend/schemas.py
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# Auth schemas
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserRead(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime

class RefreshTokenRequest(BaseModel):
    refresh_token: str

# Library schemas
class LibraryDocCreate(BaseModel):
    title: str
    author: Optional[str] = None
    tags: Optional[str] = None
    description: Optional[str] = None

class LibraryDocRead(BaseModel):
    id: int
    title: str
    author: Optional[str]
    tags: Optional[str]
    description: Optional[str]
    file_path: str
    uploaded_by: Optional[int]
    created_at: datetime

# Case schemas
class CaseGenerateRequest(BaseModel):
    specialty: Optional[str] = None
    difficulty: Optional[str] = None
    system: Optional[str] = None

class CaseRead(BaseModel):
    id: int
    title: str
    system: Optional[str]
    difficulty: Optional[str]
    json_content: Dict[str, Any]
    created_by: Optional[int]
    created_at: datetime

# Chat schemas
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None

class ChatResponse(BaseModel):
    response: str
    conversation_id: int

# Simulator schemas
class SimActionRequest(BaseModel):
    action_type: str  # "ask_question", "request_investigation", "prescribe_treatment"
    content: Dict[str, Any]

class SimState(BaseModel):
    case_id: int
    current_stage: str
    actions_taken: List[Dict[str, Any]]
    investigations_ordered: List[str]
    treatments_prescribed: List[str]
    score: Optional[float] = None

# Model schemas
class ModelRead(BaseModel):
    id: int
    name: str
    system: Optional[str]
    organ: Optional[str]
    file_path: str
    labels_json: Optional[Dict[str, Any]]
    layers_json: Optional[Dict[str, Any]]
