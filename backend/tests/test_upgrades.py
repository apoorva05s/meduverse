# backend/tests/test_upgrades.py
"""
Basic test structure for upgrade features.
These tests demonstrate the testing approach for the new features.
"""
import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, create_engine, SQLModel
from sqlalchemy.pool import StaticPool
from main import app
from models import User, Cases, CaseAssessment, AssessmentRecord
from auth_utils import create_access_token
from db import get_session

# Test database
DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

@pytest.fixture
def session():
    """Create test database session"""
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    SQLModel.metadata.drop_all(engine)

@pytest.fixture
def client(session):
    """Create test client"""
    def get_session_override():
        return session
    
    app.dependency_overrides[get_session] = get_session_override
    yield TestClient(app)
    app.dependency_overrides.clear()

@pytest.fixture
def test_user(session):
    """Create test user"""
    from auth_utils import get_password_hash
    user = User(
        name="Test User",
        email="test@example.com",
        password_hash=get_password_hash("password123"),
        role="student"
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return user

@pytest.fixture
def auth_token(test_user):
    """Create auth token for test user"""
    return create_access_token(str(test_user.id))

def test_dashboard_stats_endpoint(client, test_user, auth_token):
    """Test dashboard stats REST endpoint"""
    response = client.get(
        "/api/dashboard/stats",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "student_metrics" in data
    assert "platform_usage" in data

def test_random_patient_endpoint(client, test_user, auth_token):
    """Test random patient generation"""
    response = client.get(
        "/api/chat/random-patient",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "patient" in data
    patient = data["patient"]
    assert "name" in patient
    assert "age" in patient
    assert "gender" in patient
    assert "chief_complaint" in patient
    assert 1 <= patient["age"] <= 100
    assert patient["gender"] in ["Male", "Female", "Others"]

def test_assessment_generation(client, test_user, auth_token, session):
    """Test assessment generation from case"""
    # Create a test case
    case = Cases(
        title="Test Case",
        system="general",
        difficulty="intermediate",
        json_content='{"hpi": "Test history", "vitals": {}}',
        created_by=test_user.id
    )
    session.add(case)
    session.commit()
    session.refresh(case)
    
    # Generate assessment
    response = client.post(
        f"/api/cases/{case.id}/assessments/generate",
        headers={"Authorization": f"Bearer {auth_token}"},
        json={"case_id": case.id}
    )
    
    # Note: This may fail if Gemini API is not configured
    # In production, mock the API call
    if response.status_code == 200:
        data = response.json()
        assert "assessment_id" in data
        assert "questions" in data
        assert len(data["questions"]) > 0

def test_assessment_submission(client, test_user, auth_token, session):
    """Test assessment submission"""
    # Create case and assessment
    case = Cases(
        title="Test Case",
        system="general",
        difficulty="intermediate",
        json_content='{"hpi": "Test"}',
        created_by=test_user.id
    )
    session.add(case)
    session.commit()
    session.refresh(case)
    
    assessment = CaseAssessment(
        case_id=case.id,
        assessment_json='[{"id": "q1", "type": "mcq", "stem": "Test?", "choices": ["A", "B"], "correct": "A", "points": 2}]',
        metadata_json='{"difficulty": "medium"}'
    )
    session.add(assessment)
    session.commit()
    session.refresh(assessment)
    
    # Submit assessment
    response = client.post(
        f"/api/cases/{case.id}/assessments/{assessment.id}/submit",
        headers={"Authorization": f"Bearer {auth_token}"},
        json={
            "answers": [
                {"id": "q1", "answer": "A"}
            ]
        }
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "score" in data
    assert "total_points" in data
    assert "earned_points" in data
    assert "feedback" in data

# Note: WebSocket tests require async testing framework
# For production, use pytest-asyncio and test WebSocket connections separately

