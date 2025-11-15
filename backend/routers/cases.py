# routers/cases.py
# Legacy router - new cases should use /api/ai/generate-case
from fastapi import APIRouter, Depends
from db import get_session
from sqlmodel import Session, select
from models import Cases
from deps import get_current_user
import json
from typing import List

router = APIRouter()


@router.get("")
def list_cases(
    skip: int = 0,
    limit: int = 20,
    session: Session = Depends(get_session)
):
    """List all cases (legacy endpoint)"""
    cases = session.exec(
        select(Cases).offset(skip).limit(limit).order_by(Cases.created_at.desc())
    ).all()
    
    result = []
    for case in cases:
        try:
            json_content = json.loads(case.json_content)
        except:
            json_content = {}
        
        result.append({
            "id": case.id,
            "title": case.title,
            "system": case.system,
            "difficulty": case.difficulty,
            "content": json_content,
            "created_by": case.created_by,
            "created_at": case.created_at.isoformat()
        })
    
    return result


@router.get("/{case_id}")
def get_case(case_id: int, session: Session = Depends(get_session)):
    """Get a specific case (legacy endpoint)"""
    case = session.exec(select(Cases).where(Cases.id == case_id)).first()
    if not case:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found"
        )
    
    try:
        json_content = json.loads(case.json_content)
    except:
        json_content = {}
    
    return {
        "id": case.id,
        "title": case.title,
        "system": case.system,
        "difficulty": case.difficulty,
        "content": json_content,
        "created_by": case.created_by,
        "created_at": case.created_at.isoformat()
    }
