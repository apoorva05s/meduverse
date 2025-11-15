# backend/routers/assessments.py
"""
Assessment endpoints for case-based assessments.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from db import get_session
from deps import get_current_user
from models import User, Cases, CaseAssessment, AssessmentRecord
from schemas import CaseRead
from routers.ai import get_gemini_api_key, call_gemini_with_retry, track_ai_usage, GEMINI_BASE_URL, GEMINI_MODEL
import json
import httpx
from typing import List, Dict, Any
from pydantic import BaseModel

router = APIRouter()


class AssessmentQuestion(BaseModel):
    id: str
    type: str  # "mcq" or "short"
    stem: str
    choices: List[str] = []  # For MCQ
    correct: str  # Correct answer
    points: int = 2
    rubric: str = ""  # For short answer grading


class AssessmentMetadata(BaseModel):
    difficulty: str = "medium"
    time_limit_min: int = 15


class AssessmentGenerateRequest(BaseModel):
    case_id: int


class AssessmentGenerateResponse(BaseModel):
    assessment_id: int
    case_id: int
    questions: List[Dict[str, Any]]
    metadata: Dict[str, Any]


class AnswerSubmission(BaseModel):
    id: str
    answer: str


class AssessmentSubmitRequest(BaseModel):
    answers: List[AnswerSubmission]


class AssessmentSubmitResponse(BaseModel):
    score: float
    total_points: float
    earned_points: float
    feedback: Dict[str, Any]


@router.post("/cases/{case_id}/assessments/generate", response_model=AssessmentGenerateResponse)
async def generate_assessment(
    case_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Generate an assessment from a generated case.
    """
    print(f"[ASSESSMENT] Starting assessment generation for case_id={case_id}, user_id={user.id}")
    
    # Get the case
    case = session.get(Cases, case_id)
    if not case:
        print(f"[ASSESSMENT] ERROR: Case {case_id} not found")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found"
        )
    print(f"[ASSESSMENT] Case found: {case.title}")
    
    # Check if user has access (case creator or public)
    if case.created_by and case.created_by != user.id:
        # For now, allow all authenticated users
        pass
    
    # Parse case JSON
    try:
        case_data = json.loads(case.json_content) if isinstance(case.json_content, str) else case.json_content
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid case data"
        )
    
    # Get API key
    try:
        api_key = get_gemini_api_key()
        if not api_key:
            print("[ASSESSMENT] ERROR: API key is empty")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Gemini API key not configured. Please ensure GEMINI_API_KEY is set in backend/.env"
            )
        print(f"[ASSESSMENT] API key retrieved: {api_key[:20]}...")
    except HTTPException as e:
        print(f"[ASSESSMENT] ERROR: API key exception - {e.detail}")
        raise
    except Exception as e:
        print(f"[ASSESSMENT] ERROR: Unexpected error getting API key - {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"API configuration error: {str(e)}. Please ensure GEMINI_API_KEY is set in backend/.env"
        )
    
    # Build prompt for assessment generation
    prompt = f"""Generate a comprehensive medical assessment based on the following patient case.

CASE INFORMATION:
Title: {case.title}
Difficulty: {case.difficulty or 'intermediate'}
System: {case.system or 'general'}

CASE DETAILS:
{json.dumps(case_data, indent=2)}

Generate 5-8 assessment questions that test understanding of:
1. Diagnosis and differential diagnosis
2. Key clinical findings
3. Appropriate investigations
4. Management principles
5. Learning objectives from the case

Return a JSON object with this exact structure:
{{
    "questions": [
        {{
            "id": "q1",
            "type": "mcq",
            "stem": "Question text here",
            "choices": ["Option A", "Option B", "Option C", "Option D"],
            "correct": "Option A",
            "points": 2,
            "rubric": ""
        }},
        {{
            "id": "q2",
            "type": "short",
            "stem": "Short answer question here",
            "choices": [],
            "correct": "Expected key points in answer",
            "points": 3,
            "rubric": "Key points to look for: point1, point2, point3"
        }}
    ],
    "metadata": {{
        "difficulty": "{case.difficulty or 'medium'}",
        "time_limit_min": 15
    }}
}}

Return ONLY the JSON, no markdown formatting, no code blocks."""
    
    # Call Gemini API
    url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
    params = {"key": api_key}
    body = {
        "contents": [{
            "role": "user",
            "parts": [{"text": prompt}]
        }],
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 3000,
            "topP": 0.95
        }
    }
    
    print(f"[ASSESSMENT] Calling Gemini API: {url}")
    print(f"[ASSESSMENT] Model: {GEMINI_MODEL}")
    print(f"[ASSESSMENT] Prompt length: {len(prompt)} characters")
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            print("[ASSESSMENT] Sending request to Gemini API...")
            resp = await call_gemini_with_retry(
                client,
                url,
                params,
                body,
                max_retries=3,
                initial_delay=1.0
            )
            print(f"[ASSESSMENT] Gemini API response status: {resp.status_code}")
            data = resp.json()
            print(f"[ASSESSMENT] Response keys: {list(data.keys())}")
            
            # Parse response
            if "candidates" in data and len(data["candidates"]) > 0:
                content = data["candidates"][0]["content"]["parts"][0]["text"]
                print(f"[ASSESSMENT] Received content length: {len(content)} characters")
            else:
                print(f"[ASSESSMENT] ERROR: No candidates in response. Full response: {data}")
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Gemini API returned empty response. Check API key and model availability."
                )
            
            # Estimate tokens
            usage = data.get("usageMetadata", {})
            tokens_in = usage.get("promptTokenCount", len(prompt) // 4)
            tokens_out = usage.get("candidatesTokenCount", len(content) // 4)
            
            # Track usage
            track_ai_usage(session, user.id, "generate-assessment", tokens_in, tokens_out)
            
            # Parse JSON from response
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:]
            if content.startswith("```"):
                content = content[3:]
            if content.endswith("```"):
                content = content[:-3]
            content = content.strip()
            
            assessment_data = json.loads(content)
            print(f"[ASSESSMENT] Parsed JSON successfully. Keys: {list(assessment_data.keys())}")
            
            # Validate structure
            if "questions" not in assessment_data:
                print(f"[ASSESSMENT] ERROR: No 'questions' key in assessment_data. Keys: {list(assessment_data.keys())}")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Invalid assessment structure from AI: missing 'questions' field"
                )
            
            questions_count = len(assessment_data["questions"]) if isinstance(assessment_data["questions"], list) else 0
            print(f"[ASSESSMENT] Found {questions_count} questions")
            
            if questions_count == 0:
                print("[ASSESSMENT] ERROR: Empty questions array")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Assessment generated with no questions. Please try again."
                )
            
            # Create assessment record
            assessment = CaseAssessment(
                case_id=case_id,
                assessment_json=json.dumps(assessment_data["questions"]),
                metadata_json=json.dumps(assessment_data.get("metadata", {}))
            )
            session.add(assessment)
            session.commit()
            session.refresh(assessment)
            print(f"[ASSESSMENT] Assessment saved with ID: {assessment.id}")
            
            return AssessmentGenerateResponse(
                assessment_id=assessment.id,
                case_id=case_id,
                questions=assessment_data["questions"],
                metadata=assessment_data.get("metadata", {"difficulty": "medium", "time_limit_min": 15})
            )
            
    except json.JSONDecodeError as e:
        print(f"JSON decode error: {e}")
        print(f"Content received: {content[:500] if 'content' in locals() else 'No content'}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to parse assessment JSON. The AI response may be malformed. Error: {str(e)}"
        )
    except httpx.HTTPError as e:
        print(f"HTTP error during assessment generation: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Gemini API error: {str(e)}. Please check your API key and network connection."
        )
    except Exception as e:
        print(f"Unexpected error during assessment generation: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unexpected error generating assessment: {str(e)}"
        )


@router.post("/cases/{case_id}/assessments/{assessment_id}/submit", response_model=AssessmentSubmitResponse)
async def submit_assessment(
    case_id: int,
    assessment_id: int,
    request: AssessmentSubmitRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Submit assessment answers and get graded results.
    """
    # Get assessment
    assessment = session.get(CaseAssessment, assessment_id)
    if not assessment or assessment.case_id != case_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found"
        )
    
    # Parse questions
    try:
        questions = json.loads(assessment.assessment_json) if isinstance(assessment.assessment_json, str) else assessment.assessment_json
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid assessment data"
        )
    
    # Grade answers
    total_points = 0
    earned_points = 0
    feedback = {}
    
    # Create answer map
    answer_map = {ans.id: ans.answer for ans in request.answers}
    
    for question in questions:
        q_id = question.get("id")
        q_type = question.get("type", "mcq")
        points = question.get("points", 2)
        correct_answer = question.get("correct", "")
        user_answer = answer_map.get(q_id, "")
        
        total_points += points
        
        if q_type == "mcq":
            # Exact match for MCQ
            if user_answer.strip().lower() == correct_answer.strip().lower():
                earned_points += points
                feedback[q_id] = {
                    "correct": True,
                    "points_earned": points,
                    "feedback": "Correct!"
                }
            else:
                feedback[q_id] = {
                    "correct": False,
                    "points_earned": 0,
                    "feedback": f"Correct answer: {correct_answer}"
                }
        elif q_type == "short":
            # Use AI to grade short answers with rubric
            rubric = question.get("rubric", "")
            if rubric:
                # Use AI to score short answer (0-1 scale)
                score = await grade_short_answer(user_answer, correct_answer, rubric, session, user.id)
                points_earned = points * score
                earned_points += points_earned
                feedback[q_id] = {
                    "correct": score >= 0.7,
                    "points_earned": round(points_earned, 1),
                    "score": round(score, 2),
                    "feedback": f"Key points expected: {correct_answer}"
                }
            else:
                # Simple keyword matching fallback
                user_lower = user_answer.lower()
                correct_lower = correct_answer.lower()
                # Check if key terms are present
                key_terms = [term.strip() for term in correct_answer.split(",")]
                matches = sum(1 for term in key_terms if term.lower() in user_lower)
                score = matches / max(len(key_terms), 1)
                points_earned = points * score
                earned_points += points_earned
                feedback[q_id] = {
                    "correct": score >= 0.7,
                    "points_earned": round(points_earned, 1),
                    "score": round(score, 2),
                    "feedback": f"Key points expected: {correct_answer}"
                }
    
    # Calculate final score
    final_score = (earned_points / total_points * 100) if total_points > 0 else 0
    
    # Save assessment record
    record = AssessmentRecord(
        assessment_id=assessment_id,
        user_id=user.id,
        case_id=case_id,
        answers_json=json.dumps([{"id": ans.id, "answer": ans.answer} for ans in request.answers]),
        score=final_score,
        total_points=total_points,
        earned_points=earned_points
    )
    session.add(record)
    session.commit()
    
    return AssessmentSubmitResponse(
        score=round(final_score, 1),
        total_points=total_points,
        earned_points=round(earned_points, 1),
        feedback=feedback
    )


async def grade_short_answer(
    user_answer: str,
    correct_answer: str,
    rubric: str,
    session: Session,
    user_id: int
) -> float:
    """
    Use AI to grade short answer questions based on rubric.
    Returns score 0-1.
    """
    api_key = get_gemini_api_key()
    
    prompt = f"""Grade the following short answer question on a scale of 0.0 to 1.0.

STUDENT ANSWER:
{user_answer}

EXPECTED ANSWER / KEY POINTS:
{correct_answer}

RUBRIC / GRADING CRITERIA:
{rubric}

Return ONLY a JSON object with this structure:
{{
    "score": 0.85,
    "reasoning": "Brief explanation of the score"
}}

Score should be between 0.0 and 1.0, where:
- 1.0 = Perfect answer, all key points covered
- 0.7-0.9 = Good answer, most key points covered
- 0.5-0.6 = Partial answer, some key points missing
- 0.0-0.4 = Incorrect or missing key points

Return ONLY the JSON, no markdown, no code blocks."""
    
    url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
    params = {"key": api_key}
    body = {
        "contents": [{
            "role": "user",
            "parts": [{"text": prompt}]
        }],
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 200,
            "topP": 0.95
        }
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await call_gemini_with_retry(
                client,
                url,
                params,
                body,
                max_retries=2,
                initial_delay=1.0
            )
            data = resp.json()
            
            if "candidates" in data and len(data["candidates"]) > 0:
                content = data["candidates"][0]["content"]["parts"][0]["text"]
            else:
                return 0.5  # Fallback score
            
            # Parse JSON
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:]
            if content.startswith("```"):
                content = content[3:]
            if content.endswith("```"):
                content = content[:-3]
            content = content.strip()
            
            result = json.loads(content)
            score = float(result.get("score", 0.5))
            return max(0.0, min(1.0, score))  # Clamp between 0 and 1
            
    except Exception as e:
        print(f"Error grading short answer: {e}")
        return 0.5  # Fallback score


@router.get("/assessments/recent")
async def get_recent_assessments(
    limit: int = 10,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Get recent assessment results for the user (for Feedback page).
    """
    records = session.exec(
        select(AssessmentRecord)
        .where(AssessmentRecord.user_id == user.id)
        .order_by(AssessmentRecord.submitted_at.desc())
        .limit(limit)
    ).all()
    
    results = []
    for record in records:
        # Get case title
        case = session.get(Cases, record.case_id)
        case_title = case.title if case else f"Case #{record.case_id}"
        
        results.append({
            "id": record.id,
            "case_id": record.case_id,
            "case_title": case_title,
            "score": record.score,
            "total_points": record.total_points,
            "earned_points": record.earned_points,
            "submitted_at": record.submitted_at.isoformat() if record.submitted_at else None
        })
    
    return {"assessments": results}

