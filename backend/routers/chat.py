# routers/chat.py
from fastapi import APIRouter, Depends, HTTPException
from deps import get_current_user
from routers.ai import get_gemini_api_key, call_gemini_with_retry, GEMINI_BASE_URL, GEMINI_MODEL
import os, httpx
import json
import random
from typing import Dict, Any

router = APIRouter()
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "AIzaSyBSegtXFU3id9bxtH_ABqcoUM-_b2yIB6E")

# Curated list of Indian names for fallback
INDIAN_NAMES = [
    "Asha Patel", "Rajesh Kumar", "Priya Sharma", "Amit Singh", "Kavita Desai",
    "Vikram Mehta", "Sunita Reddy", "Arjun Joshi", "Meera Iyer", "Rohan Gupta",
    "Anjali Nair", "Suresh Rao", "Deepa Menon", "Kiran Shah", "Lakshmi Venkatesh",
    "Nikhil Agarwal", "Divya Krishnan", "Ravi Malhotra", "Sneha Nair", "Aditya Kapoor"
]

@router.post("/ai-patient")
async def ai_patient(question: dict, user=Depends(get_current_user)):
    prompt = question.get("prompt", "")
    if not prompt:
        raise HTTPException(status_code=400, detail="Empty prompt")
    if GEMINI_KEY:
        system_instruction = "You are a patient answering questions from a medical student. Be concise, realistic, and include symptom duration, severity, and relevant context."
        full_prompt = f"{system_instruction}\n\n{prompt}"
        
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
        params = {"key": GEMINI_KEY}
        body = {
            "contents": [{
                "role": "user",
                "parts": [{"text": full_prompt}]
            }],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 500,
                "topP": 0.95
            }
        }
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(url, params=params, json=body)
                resp.raise_for_status()
                data = resp.json()
                if "candidates" in data and len(data["candidates"]) > 0:
                    content = data["candidates"][0]["content"]["parts"][0]["text"]
                    return {"response": content}
        except Exception as e:
            # fall through to fallback if Gemini fails
            pass
    # fallback simple rule-based patient
    low = prompt.lower()
    if "headache" in low:
        return {"response":"It started two days ago, constant dull ache, worsens with light. Paracetamol helps a bit."}
    if "fever" in low:
        return {"response":"Fever since last night around 101°F, reduced with antipyretic."}
    return {"response":"Tell me more about your symptoms — when did they start, and are there other complaints?"}


@router.get("/api/chat/random-patient")
async def get_random_patient(user=Depends(get_current_user)):
    """
    Generate a random patient profile with Indian name, age, gender, and chief complaint.
    """
    api_key = get_gemini_api_key()
    
    prompt = """Generate a random patient profile for a medical education simulation.

Requirements:
- Name: A realistic Indian name (first name + last name)
- Age: Random age between 1 and 100
- Gender: One of "Male", "Female", or "Others"
- Chief Complaint: A realistic medical complaint in 15 words or less
- Vitals: Optional basic vitals (BP, HR, Temp in Celsius, SpO2)

Return ONLY a JSON object with this exact structure:
{
    "patient": {
        "name": "Asha Patel",
        "age": 34,
        "gender": "Female",
        "chief_complaint": "Shortness of breath for 3 days",
        "vitals": {
            "bp": "120/78",
            "hr": 88,
            "temp_c": 37.2,
            "spo2": 98
        }
    }
}

Make it realistic and varied. Return ONLY the JSON, no markdown, no code blocks."""
    
    url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
    params = {"key": api_key}
    body = {
        "contents": [{
            "role": "user",
            "parts": [{"text": prompt}]
        }],
        "generationConfig": {
            "temperature": 0.9,
            "maxOutputTokens": 300,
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
                raise Exception("Empty response from AI")
            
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
            
            # Validate and sanitize
            patient = result.get("patient", {})
            
            # Validate name
            name = patient.get("name", "").strip()
            if not name or len(name.split()) < 2:
                name = random.choice(INDIAN_NAMES)
            
            # Validate age
            age = patient.get("age", 0)
            if not isinstance(age, int) or age < 1 or age > 100:
                age = random.randint(1, 100)
            
            # Validate gender
            gender = patient.get("gender", "").strip()
            if gender not in ["Male", "Female", "Others"]:
                gender = random.choice(["Male", "Female", "Others"])
            
            # Validate chief complaint
            complaint = patient.get("chief_complaint", "").strip()
            if not complaint or len(complaint.split()) > 15:
                complaint = "General discomfort"
            
            # Validate vitals
            vitals = patient.get("vitals", {})
            if not isinstance(vitals, dict):
                vitals = {}
            
            # Ensure vitals have reasonable defaults
            if "bp" not in vitals:
                vitals["bp"] = f"{random.randint(100, 140)}/{random.randint(60, 90)}"
            if "hr" not in vitals:
                vitals["hr"] = random.randint(60, 100)
            if "temp_c" not in vitals:
                vitals["temp_c"] = round(random.uniform(36.5, 37.5), 1)
            if "spo2" not in vitals:
                vitals["spo2"] = random.randint(95, 100)
            
            return {
                "patient": {
                    "name": name,
                    "age": age,
                    "gender": gender,
                    "chief_complaint": complaint,
                    "vitals": vitals
                }
            }
            
    except Exception as e:
        # Fallback to deterministic generation
        print(f"AI generation failed, using fallback: {e}")
        name = random.choice(INDIAN_NAMES)
        age = random.randint(1, 100)
        gender = random.choice(["Male", "Female", "Others"])
        
        # Simple complaints based on age
        if age < 18:
            complaints = [
                "Fever and cough for 2 days",
                "Abdominal pain since morning",
                "Rash on body",
                "Difficulty breathing"
            ]
        elif age < 50:
            complaints = [
                "Chest pain for 3 hours",
                "Headache for 2 days",
                "Shortness of breath",
                "Abdominal discomfort"
            ]
        else:
            complaints = [
                "Chest pain radiating to arm",
                "Dizziness and weakness",
                "Joint pain and stiffness",
                "Shortness of breath on exertion"
            ]
        
        complaint = random.choice(complaints)
        
        return {
            "patient": {
                "name": name,
                "age": age,
                "gender": gender,
                "chief_complaint": complaint,
                "vitals": {
                    "bp": f"{random.randint(100, 140)}/{random.randint(60, 90)}",
                    "hr": random.randint(60, 100),
                    "temp_c": round(random.uniform(36.5, 37.5), 1),
                    "spo2": random.randint(95, 100)
                }
            }
        }
