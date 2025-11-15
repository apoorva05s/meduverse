from fastapi import APIRouter, HTTPException
from db import engine
from sqlmodel import Session, select
from models import QuizRecord
from pydantic import BaseModel
import json

router = APIRouter()

SEED_QUIZ = {
    "title":"Basic Anatomy Quiz",
    "questions": [
        {"id":1, "q":"Which chamber of the heart pumps deoxygenated blood to the lungs?",
         "options":["Left ventricle","Right ventricle","Left atrium","Right atrium"], "answer":2},

        {"id":2, "q":"Which organ produces bile?",
         "options":["Pancreas","Liver","Spleen","Kidney"], "answer":2}
    ]
}

# FIX: no router.on_event here
def seed():
    with Session(engine) as s:
        exists = s.exec(select(QuizRecord)).first()
        if not exists:
            qr = QuizRecord(
                title=SEED_QUIZ["title"],
                data_json=json.dumps(SEED_QUIZ)
            )
            s.add(qr)
            s.commit()

class QuizAnswer(BaseModel):
    quiz_id: int
    answers: dict

@router.get("/list")
def list_quizzes():
    with Session(engine) as s:
        rows = s.exec(select(QuizRecord)).all()
        return [{"id": r.id, "title": r.title} for r in rows]

@router.get("/{quiz_id}")
def get_quiz(quiz_id: int):
    with Session(engine) as s:
        q = s.get(QuizRecord, quiz_id)
        if not q:
            raise HTTPException(404, "Quiz not found")
        return json.loads(q.data_json)

@router.post("/submit")
def submit_quiz(payload: QuizAnswer):
    with Session(engine) as s:
        q = s.get(QuizRecord, payload.quiz_id)
        if not q:
            raise HTTPException(404, "Quiz not found")

        data = json.loads(q.data_json)
        score = 0

        for item in data["questions"]:
            qid = item["id"]
            correct = item["answer"]
            given = payload.answers.get(str(qid)) or payload.answers.get(qid)
            if given is not None and int(given) == int(correct):
                score += 1

        return {"score": score, "total": len(data["questions"])}