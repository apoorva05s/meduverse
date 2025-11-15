# routers/activity.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from datetime import datetime, date
from deps import get_current_user, get_session
from models import User, UserActiveTime
from typing import Optional

router = APIRouter()

@router.post("/api/user/active-time")
async def update_active_time(
    minutes: float,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Update user's active study time.
    Called by frontend every 30-60 seconds when user is active.
    """
    if minutes < 0 or minutes > 2:  # Max 2 minutes per ping (safety check)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid minutes value"
        )
    
    # Get today's date (UTC)
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    existing = session.exec(
        select(UserActiveTime).where(
            UserActiveTime.user_id == user.id,
            UserActiveTime.date >= today_start,
            UserActiveTime.date < today_end
        )
    ).first()
    
    if existing:
        existing.active_minutes += minutes
        existing.last_updated = datetime.utcnow()
    else:
        existing = UserActiveTime(
            user_id=user.id,
            date=datetime.utcnow(),
            active_minutes=minutes,
            last_updated=datetime.utcnow()
        )
        session.add(existing)
    
    session.commit()
    session.refresh(existing)
    
    return {
        "success": True,
        "total_minutes_today": existing.active_minutes,
        "total_hours_today": round(existing.active_minutes / 60, 2)
    }

@router.get("/api/user/active-time")
async def get_active_time(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Get user's total active study time (all time and today).
    """
    # Get today's time
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    today_record = session.exec(
        select(UserActiveTime).where(
            UserActiveTime.user_id == user.id,
            UserActiveTime.date >= today_start,
            UserActiveTime.date < today_end
        )
    ).first()
    
    today_minutes = today_record.active_minutes if today_record else 0.0
    
    # Get all-time total
    all_records = session.exec(
        select(UserActiveTime).where(UserActiveTime.user_id == user.id)
    ).all()
    
    total_minutes = sum(record.active_minutes for record in all_records)
    
    return {
        "today_minutes": round(today_minutes, 2),
        "today_hours": round(today_minutes / 60, 2),
        "total_minutes": round(total_minutes, 2),
        "total_hours": round(total_minutes / 60, 2)
    }

