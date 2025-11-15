# routers/drugs.py
from fastapi import APIRouter, HTTPException, Depends, status
from sqlmodel import Session
from db import get_session
from deps import get_current_user
from models import User, AIUsage
import json, os
import httpx
import asyncio
from typing import Optional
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
    except:
        pass

GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
GEMINI_MODEL = "gemini-2.0-flash"  # Using Gemini 2.0 Flash model


def get_gemini_api_key() -> str:
    """
    Reliably get Google Gemini API key from multiple sources.
    Tries in order: module-level variable, environment variable, direct file read.
    Returns empty string if not found (for optional usage in drugs endpoint).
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
    
    return api_key


DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "drug_interactions.json")
if not os.path.exists(os.path.dirname(DATA_PATH)):
    os.makedirs(os.path.dirname(DATA_PATH), exist_ok=True)
if not os.path.exists(DATA_PATH):
    with open(DATA_PATH, "w") as f:
        json.dump({}, f)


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
                    delay = initial_delay * (2 ** attempt)
                    try:
                        error_data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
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
                        error_detail = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
                        error_msg = error_detail.get('message', 'Too many requests')
                    except:
                        error_msg = 'Too many requests'
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail=f"Gemini API rate limit exceeded after {max_retries + 1} attempts. Please wait a few minutes and try again. Details: {error_msg}"
                    )
            
            # Other HTTP errors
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
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Gemini API unexpected error: {str(e)}"
            )


def track_ai_usage(session: Session, user_id: int, endpoint: str, tokens_in: int, tokens_out: int):
    """Track AI usage for drug interactions"""
    pricing = {"input": 0.075, "output": 0.30}  # gemini-2.0-flash pricing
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

@router.get("/search")
async def search_drug(
    query: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Search and validate a drug name using AI.
    Returns drug information if found.
    """
    if not query or len(query.strip()) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query must be at least 2 characters"
        )
    
    api_key = get_gemini_api_key()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini API key not configured"
        )
    
    prompt = f"""You are a medical pharmacology expert. Validate and provide information about the drug: "{query}".

Return ONLY a JSON object with this exact structure:
{{
    "valid": true/false,
    "name": "Standard drug name (if valid)",
    "class": "Drug class/category",
    "common_uses": "Brief description of common uses"
}}

If the drug name is not valid or not found, set "valid" to false. Otherwise, provide accurate information."""
    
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
                return result
            else:
                return {"valid": False, "name": query, "class": "Unknown", "common_uses": "Drug not found"}
    except Exception as e:
        return {"valid": False, "name": query, "class": "Unknown", "common_uses": f"Error: {str(e)}"}


@router.get("/check")
async def check_interaction(
    drug1: str, 
    drug2: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Check drug interactions using Gemini API for accurate, real-time data"""
    # Normalize drug names
    drug1_clean = drug1.strip().lower()
    drug2_clean = drug2.strip().lower()
    
    if not drug1_clean or not drug2_clean:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both drug names are required"
        )
    
    # Check local cache first
    try:
        with open(DATA_PATH, "r") as f:
            db = json.load(f)
        d1 = db.get(drug1_clean, {})
        if drug2_clean in d1:
            return {
                "drug1": drug1,
                "drug2": drug2,
                "interaction": d1[drug2_clean],
                "source": "local_cache"
            }
        d2 = db.get(drug2_clean, {})
        if drug1_clean in d2:
            return {
                "drug1": drug1,
                "drug2": drug2,
                "interaction": d2[drug1_clean],
                "source": "local_cache"
            }
    except:
        pass
    
    # Get API key using reliable helper function
    api_key = get_gemini_api_key()
    
    # Use Gemini API for real-time drug interaction data
    if api_key:
        prompt = f"""You are a medical pharmacology expert. Provide accurate, evidence-based information about drug interactions between {drug1} and {drug2}.

Return ONLY a JSON object with this exact structure:
{{
    "severity": "None/Minor/Moderate/Major/Severe",
    "mechanism": "Brief explanation of how they interact",
    "risk": "What this means for patient care",
    "recommendation": "What should be done (monitor, avoid, adjust dose, etc.)",
    "clinical_significance": "Detailed clinical implications",
    "evidence_level": "Low/Medium/High"
}}

Format the response as clean, structured points. Be specific, accurate, and cite common interactions. If no significant interaction exists, set severity to "None"."""

        system_instruction = "You are a medical pharmacology expert. Provide accurate, evidence-based drug interaction information. Always include safety warnings for serious interactions."
        full_prompt = f"{system_instruction}\n\n{prompt}"
        
        url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
        params = {"key": api_key}
        body = {
            "contents": [{
                "role": "user",
                "parts": [{"text": full_prompt}]
            }],
            "generationConfig": {
                "temperature": 0.3,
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
                    interaction_text = data["candidates"][0]["content"]["parts"][0]["text"]
                else:
                    raise HTTPException(
                        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                        detail="Gemini API returned empty response"
                    )
                
                # Try to parse as JSON, fallback to plain text
                interaction_data = None
                try:
                    interaction_text_clean = interaction_text.strip()
                    if interaction_text_clean.startswith("```json"):
                        interaction_text_clean = interaction_text_clean[7:]
                    if interaction_text_clean.startswith("```"):
                        interaction_text_clean = interaction_text_clean[3:]
                    if interaction_text_clean.endswith("```"):
                        interaction_text_clean = interaction_text_clean[:-3]
                    interaction_text_clean = interaction_text_clean.strip()
                    interaction_data = json.loads(interaction_text_clean)
                except:
                    # If JSON parsing fails, use plain text
                    interaction_data = None
                
                usage = data.get("usageMetadata", {})
                tokens_in = usage.get("promptTokenCount", len(full_prompt) // 4)
                tokens_out = usage.get("candidatesTokenCount", len(interaction_text) // 4)
                
                # Track usage
                track_ai_usage(session, user.id, "drug-interactions", tokens_in, tokens_out)
                
                # Format response
                if interaction_data:
                    # Structured JSON response
                    formatted_interaction = f"""• Interaction Severity: {interaction_data.get('severity', 'Unknown')}
• Mechanism: {interaction_data.get('mechanism', 'Not specified')}
• Risk: {interaction_data.get('risk', 'Not specified')}
• Clinical Recommendation: {interaction_data.get('recommendation', 'Not specified')}
• Clinical Significance: {interaction_data.get('clinical_significance', 'Not specified')}
• Evidence Level: {interaction_data.get('evidence_level', 'Not specified')}"""
                else:
                    # Plain text response
                    formatted_interaction = interaction_text
                
                # Cache the result
                try:
                    with open(DATA_PATH, "r") as f:
                        db = json.load(f)
                    if drug1_clean not in db:
                        db[drug1_clean] = {}
                    db[drug1_clean][drug2_clean] = formatted_interaction
                    with open(DATA_PATH, "w") as f:
                        json.dump(db, f, indent=2)
                except:
                    pass
                
                return {
                    "drug1": drug1,
                    "drug2": drug2,
                    "interaction": formatted_interaction,
                    "source": "gemini_api",
                    "structured": interaction_data is not None
                }
        except httpx.HTTPError as e:
            # Fallback if API fails
            return {
                "drug1": drug1,
                "drug2": drug2,
                "interaction": f"Unable to fetch real-time data. Please consult authoritative drug interaction databases (e.g., Micromedex, Lexicomp) for accurate information. Error: Gemini API error: {str(e)}",
                "source": "error"
            }
    else:
        return {
            "drug1": drug1,
            "drug2": drug2,
            "interaction": "Gemini API key not configured. Please configure GEMINI_API_KEY in backend/.env file to get real-time drug interaction data.",
            "source": "unavailable"
        }
