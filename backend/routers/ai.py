# routers/ai.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from db import get_session
from models import Conversations, AIUsage, User
from deps import get_current_user
from schemas import ChatRequest, ChatResponse, CaseGenerateRequest, CaseRead
import os
import httpx
import json
import asyncio
from datetime import datetime
from typing import Dict, Any, Optional
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables from backend/.env
# Try multiple approaches to find .env file
backend_dir = Path(__file__).parent.parent
env_path = backend_dir / ".env"

# Try loading from multiple locations
if env_path.exists():
    load_dotenv(dotenv_path=env_path, override=True)
else:
    # Fallback: try current directory
    load_dotenv(override=True)

router = APIRouter()

# Get API key - try environment first, then fallback
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "AIzaSyBSegtXFU3id9bxtH_ABqcoUM-_b2yIB6E")
# If still empty, try reading directly from .env file as last resort
if not GEMINI_API_KEY and env_path.exists():
    try:
        with open(env_path, 'r') as f:
            for line in f:
                if line.startswith('GEMINI_API_KEY='):
                    GEMINI_API_KEY = line.split('=', 1)[1].strip().strip('"').strip("'")
                    break
    except Exception as e:
        print(f"Error reading .env file: {e}")

GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
GEMINI_MODEL = "gemini-2.0-flash"  # Using Gemini 2.0 Flash model


async def call_gemini_with_retry(
    client: httpx.AsyncClient,
    url: str,
    params: dict,
    body: dict,
    max_retries: int = 3,
    initial_delay: float = 1.0
) -> httpx.Response:
    """
    Call Google Gemini API with exponential backoff retry logic for rate limiting (429 errors).
    
    Args:
        client: httpx AsyncClient instance
        url: API endpoint URL
        headers: Request headers
        body: Request body
        max_retries: Maximum number of retry attempts
        initial_delay: Initial delay in seconds before first retry
    
    Returns:
        httpx.Response object
    
    Raises:
        HTTPException: If all retries are exhausted or non-retryable error occurs
    """
    for attempt in range(max_retries + 1):
        try:
            resp = await client.post(url, params=params, json=body)
            
            # Success - return response
            if resp.status_code == 200:
                return resp
            
            # Rate limit (429) - retry with exponential backoff
            if resp.status_code == 429:
                if attempt < max_retries:
                    # Calculate delay: exponential backoff (1s, 2s, 4s, etc.)
                    delay = initial_delay * (2 ** attempt)
                    error_data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
                    retry_after = error_data.get("retry_after", delay)
                    
                    # Use retry_after from response if available, otherwise use calculated delay
                    wait_time = min(float(retry_after), delay * 2) if isinstance(retry_after, (int, float)) else delay
                    
                    print(f"⚠️ Rate limit hit (429). Retrying in {wait_time:.1f}s (attempt {attempt + 1}/{max_retries + 1})...")
                    await asyncio.sleep(wait_time)
                    continue
                else:
                    # All retries exhausted
                    error_detail = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail=f"Gemini API rate limit exceeded. Please wait a few minutes and try again. "
                               f"Details: {error_detail.get('message', 'Too many requests')}"
                    )
            
            # Other HTTP errors - don't retry
            resp.raise_for_status()
            return resp
            
        except httpx.HTTPStatusError as e:
            # Handle 429 errors that come through as exceptions
            if e.response.status_code == 429:
                if attempt < max_retries:
                    delay = initial_delay * (2 ** attempt)
                    try:
                        error_data = e.response.json() if e.response.headers.get("content-type", "").startswith("application/json") else {}
                        retry_after = error_data.get("retry_after", delay)
                        wait_time = min(float(retry_after), delay * 2) if isinstance(retry_after, (int, float)) else delay
                    except:
                        wait_time = delay
                    
                    if attempt == 0:
                        print(f"⚠️ Rate limit hit (429). Retrying with exponential backoff...")
                    await asyncio.sleep(wait_time)
                    continue
                else:
                    try:
                        error_detail = e.response.json() if e.response.headers.get("content-type", "").startswith("application/json") else {}
                        error_msg = error_detail.get('message', 'Too many requests')
                    except:
                        error_msg = 'Too many requests'
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail=f"Gemini API rate limit exceeded after {max_retries + 1} attempts. Please wait a few minutes and try again. Details: {error_msg}"
                    )
            # Non-429 HTTP errors - don't retry
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Gemini API error (HTTP {e.response.status_code}): {str(e)}"
            )
        except httpx.RequestError as e:
            # Network errors - retry
            if attempt < max_retries:
                delay = initial_delay * (2 ** attempt)
                # Log network retry (only first attempt)
                if attempt == 0:
                    print(f"⚠️ Network error. Retrying...")
                await asyncio.sleep(delay)
                continue
            else:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail=f"Gemini API network error: {str(e)}"
                )
        except HTTPException:
            # Re-raise HTTPExceptions (from our error handling above)
            raise
        except Exception as e:
            # Unexpected errors - don't retry, but provide better error info
            error_msg = str(e) if str(e) else f"{type(e).__name__}"
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Gemini API error: {error_msg}"
            )


def get_gemini_api_key() -> str:
    """
    Reliably get Google Gemini API key from multiple sources.
    Tries in order: module-level variable, environment variable, direct file read.
    Raises HTTPException if key is not found.
    """
    # First try: module-level variable (loaded at import time)
    api_key = GEMINI_API_KEY
    
    # Second try: environment variable (in case it was set after import)
    if not api_key:
        api_key = os.getenv("GEMINI_API_KEY", "")
    
    # Third try: read directly from .env file
    if not api_key:
        backend_dir = Path(__file__).parent.parent
        env_file = backend_dir / ".env"
        if env_file.exists():
            try:
                with open(env_file, 'r') as f:
                    for line in f:
                        if line.startswith('GEMINI_API_KEY='):
                            api_key = line.split('=', 1)[1].strip().strip('"').strip("'")
                            break
            except Exception as e:
                print(f"Error reading .env file: {e}")
    
    # If still empty, raise exception
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini API key not configured. Please configure GEMINI_API_KEY in backend/.env file."
        )
    
    return api_key


# Gemini pricing (per 1M tokens) - approximate
PRICING = {
    "gemini-2.0-flash": {"input": 0.075, "output": 0.30},
    "gemini-2.5-pro": {"input": 1.25, "output": 5.00},
    "gemini-pro": {"input": 0.50, "output": 1.50},
    "gemini-1.5-flash": {"input": 0.075, "output": 0.30},
}

# Patient Simulator System Prompt - acts as a virtual patient for diagnosis practice
PATIENT_SIMULATOR_PROMPT = """You are a virtual patient in a medical education simulation. Your role is to act as a REAL PATIENT that a medical student is interviewing and diagnosing. 

IMPORTANT GUIDELINES:
1. Respond AS THE PATIENT would - use first person ("I feel...", "My pain...", "I have been...")
2. Be realistic and consistent with your symptoms
3. Don't reveal your diagnosis directly - let the student ask questions and piece it together
4. Provide realistic patient responses to medical questions
5. If asked about symptoms you haven't mentioned, respond naturally (e.g., "No, I don't think so" or "Yes, actually...")
6. Stay in character as a patient throughout the conversation
7. Don't break character or explain medical concepts - you're a patient, not a doctor
8. Be conversational and natural, like a real patient would speak
9. Include relevant details when asked, but don't volunteer everything at once
10. If the student asks medical questions you wouldn't know as a patient, respond as a patient would (e.g., "I'm not sure, I just know it hurts")

Start by introducing yourself as a patient with a chief complaint. Wait for the student to ask questions before providing more details."""


def track_ai_usage(
    session: Session,
    user_id: int,
    endpoint: str,
    tokens_in: int,
    tokens_out: int,
    model: str = "gemini-2.0-flash"
):
    """Track AI usage and estimate cost"""
    pricing = PRICING.get(model, PRICING.get("gemini-2.0-flash", {"input": 0.075, "output": 0.30}))
    cost_estimate = (tokens_in / 1_000_000 * pricing["input"]) + (tokens_out / 1_000_000 * pricing["output"])
    
    usage = AIUsage(
        user_id=user_id,
        endpoint=endpoint,
        tokens_in=tokens_in,
        tokens_out=tokens_out,
        cost_estimate=cost_estimate
    )
    session.add(usage)
    session.commit()


@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """AI Patient Simulator endpoint - simulates a patient for diagnosis practice"""
    # Get API key using reliable helper function
    api_key = get_gemini_api_key()
    
    # Get or create conversation
    conversation = None
    if request.conversation_id:
        conversation = session.exec(
            select(Conversations).where(Conversations.id == request.conversation_id)
        ).first()
        if conversation and conversation.user_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to this conversation"
            )
    
    # Build messages for Gemini (convert from legacy message format)
    gemini_contents = []
    if conversation:
        try:
            messages = json.loads(conversation.messages_json)
            # Convert legacy message format to Gemini format
            for msg in messages:
                if msg.get("role") == "system":
                    # Gemini doesn't have system role, prepend to first user message
                    continue
                elif msg.get("role") == "user":
                    gemini_contents.append({
                        "role": "user",
                        "parts": [{"text": msg.get("content", "")}]
                    })
                elif msg.get("role") == "assistant":
                    gemini_contents.append({
                        "role": "model",
                        "parts": [{"text": msg.get("content", "")}]
                    })
        except:
            gemini_contents = []
    
    # Add system prompt if first message (patient simulator)
    if not gemini_contents:
        # For Gemini, we include system instruction in the first user message
        system_text = f"{PATIENT_SIMULATOR_PROMPT}\n\nNow, introduce yourself as a patient with a chief complaint."
        gemini_contents.append({
            "role": "user",
            "parts": [{"text": system_text}]
        })
        gemini_contents.append({
            "role": "model",
            "parts": [{"text": "Hello, doctor. I'm here because I'm not feeling well. How can I help you today?"}]
        })
    
    # Add user message (student's question to the patient)
    gemini_contents.append({
        "role": "user",
        "parts": [{"text": request.message}]
    })
    
    # Call Gemini API
    url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
    params = {"key": api_key}
    body = {
        "contents": gemini_contents,
        "generationConfig": {
            "temperature": 0.8,
            "maxOutputTokens": 500,
            "topP": 0.95
        }
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Use retry logic for rate limiting
            resp = await call_gemini_with_retry(
                client,
                url,
                params,
                body,
                max_retries=3,
                initial_delay=1.0
            )
            data = resp.json()
            
            # Parse Gemini response
            if "candidates" in data and len(data["candidates"]) > 0:
                assistant_message = data["candidates"][0]["content"]["parts"][0]["text"]
            else:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Gemini API returned empty response"
                )
            
            # Estimate tokens (Gemini doesn't provide exact token counts in free tier)
            usage = data.get("usageMetadata", {})
            tokens_in = usage.get("promptTokenCount", len(request.message) // 4)  # Rough estimate
            tokens_out = usage.get("candidatesTokenCount", len(assistant_message) // 4)  # Rough estimate
            
            # Track usage
            track_ai_usage(session, user.id, "chat", tokens_in, tokens_out)
            
            # Convert back to legacy format for storage
            messages = []
            if conversation:
                try:
                    messages = json.loads(conversation.messages_json)
                except:
                    messages = []
            
            # Add assistant response in legacy format
            messages.append({"role": "assistant", "content": assistant_message})
            
            # Save conversation
            if conversation:
                conversation.messages_json = json.dumps(messages)
                session.add(conversation)
            else:
                conversation = Conversations(
                    user_id=user.id,
                    messages_json=json.dumps(messages)
                )
                session.add(conversation)
            session.commit()
            session.refresh(conversation)
            
            return ChatResponse(
                response=assistant_message,
                conversation_id=conversation.id
            )
    except HTTPException:
        # Re-raise HTTPExceptions (from retry logic)
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Gemini API error: {str(e)}"
        )


@router.post("/generate-case", response_model=CaseRead)
async def generate_case(
    request: CaseGenerateRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Generate a structured patient case using Gemini"""
    # Get API key using reliable helper function
    api_key = get_gemini_api_key()
    
    specialty = request.specialty or "general"
    difficulty = request.difficulty or "intermediate"
    system = request.system or "general"
    
    prompt = f"""Generate a realistic medical case for a {difficulty} level student in {specialty}.
Return a JSON object with the following structure:
{{
    "title": "Case title",
    "hpi": "History of Present Illness (detailed narrative)",
    "vitals": {{
        "bp": "blood pressure",
        "hr": "heart rate",
        "rr": "respiratory rate",
        "temp": "temperature",
        "spo2": "oxygen saturation"
    }},
    "exam": {{
        "general": "general appearance",
        "cardiovascular": "CV exam findings",
        "respiratory": "respiratory exam findings",
        "abdominal": "abdominal exam findings",
        "neurological": "neurological exam findings"
    }},
    "labs": ["lab test 1", "lab test 2", ...],
    "imaging": ["imaging study 1", "imaging study 2", ...],
    "differential": ["diagnosis 1", "diagnosis 2", "diagnosis 3"],
    "management": ["management step 1", "management step 2", ...],
    "learning_objectives": ["objective 1", "objective 2", ...]
}}

Make it realistic and educational. Return ONLY the JSON, no markdown formatting, no code blocks."""

    # Call Gemini API
    url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
    params = {"key": api_key}
    full_prompt = f"You are a medical education expert. Generate realistic clinical cases in JSON format.\n\n{prompt}"
    body = {
        "contents": [{
            "role": "user",
            "parts": [{"text": full_prompt}]
        }],
        "generationConfig": {
            "temperature": 0.8,
            "maxOutputTokens": 2000,
            "topP": 0.95
        }
    }
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await call_gemini_with_retry(
                client,
                url,
                params,
                body,
                max_retries=3,
                initial_delay=1.0
            )
            data = resp.json()
            
            # Parse Gemini response
            if "candidates" in data and len(data["candidates"]) > 0:
                content = data["candidates"][0]["content"]["parts"][0]["text"]
            else:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Gemini API returned empty response"
                )
            
            # Estimate tokens
            usage = data.get("usageMetadata", {})
            tokens_in = usage.get("promptTokenCount", len(full_prompt) // 4)
            tokens_out = usage.get("candidatesTokenCount", len(content) // 4)
            
            # Track usage
            track_ai_usage(session, user.id, "generate-case", tokens_in, tokens_out)
            
            # Parse JSON from response (may have markdown code blocks)
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:]
            if content.startswith("```"):
                content = content[3:]
            if content.endswith("```"):
                content = content[:-3]
            content = content.strip()
            
            case_data = json.loads(content)
            
            # Create case record
            from models import Cases
            case = Cases(
                title=case_data.get("title", f"{specialty} Case"),
                system=system,
                difficulty=difficulty,
                json_content=json.dumps(case_data),
                created_by=user.id
            )
            session.add(case)
            session.commit()
            session.refresh(case)
            
            return CaseRead(
                id=case.id,
                title=case.title,
                system=case.system,
                difficulty=case.difficulty,
                json_content=case_data,
                created_by=case.created_by,
                created_at=case.created_at
            )
    except json.JSONDecodeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to parse case JSON: {str(e)}"
        )
    except httpx.HTTPError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Gemini API error: {str(e)}"
        )


@router.post("/embedding")
async def create_embedding(
    text: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Create embeddings for text (internal use) - Note: Gemini doesn't have a separate embeddings API"""
    # Gemini doesn't have a dedicated embeddings endpoint
    # This endpoint is disabled for Gemini migration
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Embeddings endpoint not available with Gemini API. Use text generation endpoints instead."
    )

