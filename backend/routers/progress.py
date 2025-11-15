# routers/progress.py
from fastapi import APIRouter, Depends
from db import engine
from sqlmodel import Session, select
from models import UserProgress
from deps import get_current_user
import json

router = APIRouter()

@router.post("/save")
def save_progress(item_type: str, item_id: int, payload: dict, user=Depends(get_current_user)):
    with Session(engine) as s:
        up = UserProgress(user_id=user.id, type=item_type, item_id=item_id, progress_json=json.dumps(payload))
        s.add(up); s.commit(); s.refresh(up)
    return {"status":"ok","id":up.id}

@router.get("/list")
def list_progress(user=Depends(get_current_user)):
    with Session(engine) as s:
        rows = s.exec(select(UserProgress).where(UserProgress.user_id==user.id)).all()
        return [{"id": r.id, "type": r.type, "item_id": r.item_id, "progress": json.loads(r.progress_json)} for r in rows]
