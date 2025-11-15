# backend/utils/metrics.py
"""
Metrics computation utilities for dashboard real-time monitoring.
"""
from typing import List, Dict, Any
from datetime import datetime, timedelta


def compute_stress_wellness(activity_stream: List[Dict[str, Any]]) -> Dict[str, int]:
    """
    Compute stress and wellness indicators from activity stream.
    
    Args:
        activity_stream: List of activity events with timestamps and types
        
    Returns:
        Dict with 'stress' (0-100) and 'wellness' (0-100) scores
    """
    if not activity_stream:
        return {"stress": 0, "wellness": 100}
    
    # Analyze activity patterns
    now = datetime.utcnow()
    recent_activities = [
        a for a in activity_stream
        if isinstance(a.get("timestamp"), datetime) and (now - a["timestamp"]).total_seconds() < 3600
    ]
    
    # Stress indicators
    stress_factors = 0
    total_weight = 0
    
    # High activity frequency = stress
    if len(recent_activities) > 20:
        stress_factors += 30
        total_weight += 1
    
    # Long sessions = stress
    session_durations = [
        a.get("duration", 0) for a in recent_activities if a.get("duration")
    ]
    if session_durations and max(session_durations, default=0) > 180:  # > 3 hours
        stress_factors += 25
        total_weight += 1
    
    # Multiple failed attempts = stress
    failed_attempts = sum(1 for a in recent_activities if a.get("type") == "failed_attempt")
    if failed_attempts > 5:
        stress_factors += 20
        total_weight += 1
    
    # Late night activity = stress
    late_night_activities = sum(
        1 for a in recent_activities
        if isinstance(a.get("timestamp"), datetime) and 22 <= a["timestamp"].hour <= 6
    )
    if late_night_activities > 3:
        stress_factors += 15
        total_weight += 1
    
    # Calculate stress (0-100)
    stress = min(100, (stress_factors / max(total_weight, 1)) * 2) if total_weight > 0 else 0
    
    # Wellness is inverse of stress, with some baseline
    wellness = max(0, 100 - stress)
    
    # Adjust for positive activities
    positive_activities = sum(
        1 for a in recent_activities
        if a.get("type") in ["quiz_completed", "case_completed", "assessment_passed"]
    )
    if positive_activities > 0:
        wellness = min(100, wellness + (positive_activities * 5))
        stress = max(0, stress - (positive_activities * 3))
    
    return {
        "stress": int(stress),
        "wellness": int(wellness)
    }


def compute_performance_metrics(
    quizzes_completed: int,
    cases_completed: int,
    assessments_passed: int,
    total_attempts: int
) -> Dict[str, Any]:
    """
    Compute performance matrix metrics.
    
    Returns:
        Dict with performance metrics
    """
    accuracy = 0
    if total_attempts > 0:
        accuracy = (assessments_passed / total_attempts) * 100
    
    return {
        "quizzes_completed": quizzes_completed,
        "cases_completed": cases_completed,
        "accuracy": round(accuracy, 1),
        "total_attempts": total_attempts
    }


def compute_learning_progress(
    user_progress: List[Dict[str, Any]]
) -> Dict[str, float]:
    """
    Compute learning progress by module.
    
    Returns:
        Dict with module names and progress percentages
    """
    progress_by_module = {}
    
    for item in user_progress:
        module = item.get("type", "general")
        progress_data = item.get("progress_json", {})
        
        if isinstance(progress_data, str):
            import json
            try:
                progress_data = json.loads(progress_data)
            except:
                progress_data = {}
        
        # Calculate progress percentage
        if isinstance(progress_data, dict):
            completed = progress_data.get("completed", 0)
            total = progress_data.get("total", 1)
            progress = (completed / max(total, 1)) * 100
        else:
            progress = 0
        
        progress_by_module[module] = round(progress, 1)
    
    # Default modules if none exist
    if not progress_by_module:
        progress_by_module = {
            "anatomy": 0,
            "pharmacology": 0,
            "pathology": 0,
            "physiology": 0
        }
    
    return progress_by_module

