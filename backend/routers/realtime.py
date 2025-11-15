# backend/routers/realtime.py
"""
WebSocket endpoint for real-time dashboard updates.
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlmodel import Session, select
from db import get_session
from deps import get_current_user
from models import User, Cases, Conversations, Simulations, AIUsage, QuizRecord, UserProgress, UserActiveTime, AssessmentRecord
from utils.metrics import compute_stress_wellness, compute_performance_metrics, compute_learning_progress
from typing import Dict, List, Set
from datetime import datetime, timedelta
import json
import asyncio

router = APIRouter()

# Store active WebSocket connections
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, Set[WebSocket]] = {}  # user_id -> set of websockets
        self.activity_streams: Dict[int, List[Dict]] = {}  # user_id -> activity list
    
    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
    
    def disconnect(self, websocket: WebSocket, user_id: int):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
    
    async def broadcast_to_user(self, user_id: int, message: dict):
        """Broadcast message to all connections of a specific user"""
        if user_id in self.active_connections:
            disconnected = set()
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except:
                    disconnected.add(connection)
            # Clean up disconnected connections
            for conn in disconnected:
                self.disconnect(conn, user_id)
    
    async def broadcast_platform_usage(self, message: dict):
        """Broadcast platform usage to all connected users"""
        disconnected_users = []
        for user_id, connections in self.active_connections.items():
            disconnected = set()
            for connection in connections:
                try:
                    await connection.send_json(message)
                except:
                    disconnected.add(connection)
            for conn in disconnected:
                self.disconnect(conn, user_id)
            if not self.active_connections.get(user_id):
                disconnected_users.append(user_id)
        for uid in disconnected_users:
            if uid in self.active_connections:
                del self.active_connections[uid]
    
    def add_activity(self, user_id: int, activity: Dict):
        """Add activity to user's activity stream"""
        if user_id not in self.activity_streams:
            self.activity_streams[user_id] = []
        self.activity_streams[user_id].append({
            **activity,
            "timestamp": datetime.utcnow()
        })
        # Keep only last 100 activities
        if len(self.activity_streams[user_id]) > 100:
            self.activity_streams[user_id] = self.activity_streams[user_id][-100:]

manager = ConnectionManager()


async def get_user_metrics(user_id: int, session: Session) -> Dict:
    """Get current user metrics for dashboard"""
    # Get cases completed
    cases_count = len(session.exec(
        select(Cases).where(Cases.created_by == user_id)
    ).all())
    
    # Get conversations (chat sessions)
    conversations_count = len(session.exec(
        select(Conversations).where(Conversations.user_id == user_id)
    ).all())
    
    # Get simulations
    simulations_count = len(session.exec(
        select(Simulations).where(Simulations.user_id == user_id)
    ).all())
    
    # Get quizzes completed
    quizzes = session.exec(select(QuizRecord)).all()
    quizzes_completed = len([q for q in quizzes if q.data_json])
    
    # Get assessment records for this user
    assessment_records = session.exec(
        select(AssessmentRecord).where(AssessmentRecord.user_id == user_id)
    ).all()
    assessments_completed = len(assessment_records)
    # Calculate average accuracy from assessments
    assessment_scores = [r.score for r in assessment_records if r.score is not None]
    assessment_accuracy = sum(assessment_scores) / len(assessment_scores) if assessment_scores else None
    
    # Get user progress
    progress_items = session.exec(
        select(UserProgress).where(UserProgress.user_id == user_id)
    ).all()
    progress_data = [
        {
            "type": p.type,
            "progress_json": p.progress_json
        }
        for p in progress_items
    ]
    
    # Compute learning progress
    learning_progress = compute_learning_progress(progress_data)
    
    # Get activity stream for stress/wellness
    activity_stream = manager.activity_streams.get(user_id, [])
    stress_wellness = compute_stress_wellness(activity_stream)
    
    # Get total study hours from UserActiveTime
    active_time_records = session.exec(
        select(UserActiveTime).where(UserActiveTime.user_id == user_id)
    ).all()
    total_study_minutes = sum(record.active_minutes for record in active_time_records)
    study_hours = round(total_study_minutes / 60, 2)
    
    # Compute performance metrics
    # Use actual assessment records for accuracy calculation
    assessments_passed = assessments_completed
    total_attempts = cases_count + conversations_count + simulations_count + assessments_completed
    
    # Use assessment accuracy if available, otherwise use performance metrics
    if assessment_accuracy is not None:
        accuracy = round(assessment_accuracy, 1)
    else:
        performance = compute_performance_metrics(
            quizzes_completed,
            cases_count,
            assessments_passed,
            max(total_attempts, 1)
        )
        accuracy = performance["accuracy"]
    
    return {
        "user_id": user_id,
        "cases_completed": cases_count,
        "quizzes_completed": quizzes_completed,
        "assessments_completed": assessments_completed,
        "study_hours": study_hours,
        "accuracy": accuracy,
        "learning_progress": learning_progress,
        "stress": stress_wellness["stress"],
        "wellness": stress_wellness["wellness"],
        "last_activity_ts": activity_stream[-1]["timestamp"].isoformat() if activity_stream else None
    }


async def get_platform_usage(session: Session) -> Dict:
    """Get platform-wide usage statistics"""
    now = datetime.utcnow()
    one_minute_ago = now - timedelta(minutes=1)
    one_hour_ago = now - timedelta(hours=1)
    
    # Active users (users with activity in last hour)
    active_users = session.exec(
        select(User)
    ).all()
    active_users_count = len(active_users)  # Simplified - in production, track last activity
    
    # API calls in last minute
    api_calls_last_min = len(session.exec(
        select(AIUsage).where(AIUsage.timestamp >= one_minute_ago)
    ).all())
    
    # API calls in last hour
    api_calls_last_hour = len(session.exec(
        select(AIUsage).where(AIUsage.timestamp >= one_hour_ago)
    ).all())
    
    # Concurrent simulations
    concurrent_simulations = len(session.exec(
        select(Simulations)
    ).all())
    
    return {
        "active_users_count": active_users_count,
        "api_calls_last_min": api_calls_last_hour,  # Using hour for demo
        "api_calls_last_hour": api_calls_last_hour,
        "concurrent_simulations": concurrent_simulations
    }


@router.websocket("/api/realtime")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time dashboard updates.
    
    Broadcasts:
    - student_update: User metrics updates
    - platform_usage: Platform-wide statistics
    
    Authentication: Token passed as query parameter 'token'
    """
    await websocket.accept()
    user_id = None
    
    try:
        # Get token from query params
        token = websocket.query_params.get("token")
        if not token:
            await websocket.close(code=1008, reason="Authentication required")
            return
        
        # Verify token
        from auth_utils import decode_token
        payload = decode_token(token)
        if not payload or payload.get("type") != "access":
            await websocket.close(code=1008, reason="Invalid token")
            return
        
        user_id = int(payload.get("sub"))
        if not user_id:
            await websocket.close(code=1008, reason="Invalid user")
            return
        
        await manager.connect(websocket, user_id)
        
        # Get session for database queries
        from db import Session, engine
        
        with Session(engine) as session:
            # Send initial data
            user_metrics = await get_user_metrics(user_id, session)
            await websocket.send_json({
                "type": "student_update",
                "data": user_metrics
            })
            
            platform_usage = await get_platform_usage(session)
            await websocket.send_json({
                "type": "platform_usage",
                "data": platform_usage
            })
        
        # Keep connection alive and send periodic updates
        while True:
            try:
                # Wait for ping or timeout
                data = await asyncio.wait_for(websocket.receive_text(), timeout=30.0)
                
                # Handle ping/pong
                if data == "ping":
                    await websocket.send_text("pong")
                
            except asyncio.TimeoutError:
                # Send periodic updates every 30 seconds
                with Session(engine) as session:
                    user_metrics = await get_user_metrics(user_id, session)
                    await websocket.send_json({
                        "type": "student_update",
                        "data": user_metrics
                    })
                    
                    platform_usage = await get_platform_usage(session)
                    await websocket.send_json({
                        "type": "platform_usage",
                        "data": platform_usage
                    })
                
    except WebSocketDisconnect:
        if user_id:
            manager.disconnect(websocket, user_id)
    except Exception as e:
        print(f"WebSocket error: {e}")
        if user_id:
            manager.disconnect(websocket, user_id)


@router.get("/api/dashboard/stats")
async def get_dashboard_stats(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    REST endpoint to get dashboard statistics snapshot.
    """
    user_metrics = await get_user_metrics(user.id, session)
    platform_usage = await get_platform_usage(session)
    
    return {
        "student_metrics": user_metrics,
        "platform_usage": platform_usage
    }

