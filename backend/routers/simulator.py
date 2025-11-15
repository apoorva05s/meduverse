# routers/simulator.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from db import get_session
from models import Simulations, Cases
from deps import get_current_user
from schemas import SimActionRequest, SimState
import json
from datetime import datetime
from typing import Dict, Any

router = APIRouter()


def calculate_score(state: Dict[str, Any], case_data: Dict[str, Any]) -> float:
    """Calculate simulation score based on actions and case data"""
    score = 0.0
    max_score = 100.0
    
    # Check if key investigations were ordered
    expected_investigations = case_data.get("labs", []) + case_data.get("imaging", [])
    ordered = state.get("investigations_ordered", [])
    if expected_investigations:
        correct_investigations = sum(1 for inv in expected_investigations if any(inv.lower() in o.lower() for o in ordered))
        score += (correct_investigations / len(expected_investigations)) * 40
    
    # Check if appropriate management was prescribed
    expected_management = case_data.get("management", [])
    prescribed = state.get("treatments_prescribed", [])
    if expected_management:
        correct_management = sum(1 for mgmt in expected_management if any(mgmt.lower() in p.lower() for p in prescribed))
        score += (correct_management / len(expected_management)) * 40
    
    # Check if appropriate questions were asked
    actions = state.get("actions_taken", [])
    if len(actions) > 0:
        score += min(20, len(actions) * 2)  # Up to 20 points for asking questions
    
    return min(score, max_score)


@router.get("/{case_id}/start", response_model=SimState)
def start_simulation(
    case_id: int,
    user = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Start a new simulation for a case"""
    # Verify case exists
    case = session.exec(select(Cases).where(Cases.id == case_id)).first()
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found"
        )
    
    # Check if simulation already exists
    existing = session.exec(
        select(Simulations).where(
            Simulations.case_id == case_id,
            Simulations.user_id == user.id
        )
    ).first()
    
    if existing:
        # Return existing simulation
        state = json.loads(existing.state_json)
        return SimState(
            case_id=existing.case_id,
            current_stage=state.get("current_stage", "history"),
            actions_taken=state.get("actions_taken", []),
            investigations_ordered=state.get("investigations_ordered", []),
            treatments_prescribed=state.get("treatments_prescribed", []),
            score=existing.score
        )
    
    # Create new simulation
    initial_state = {
        "current_stage": "history",
        "actions_taken": [],
        "investigations_ordered": [],
        "treatments_prescribed": []
    }
    
    sim = Simulations(
        case_id=case_id,
        user_id=user.id,
        state_json=json.dumps(initial_state),
        score=0.0
    )
    session.add(sim)
    session.commit()
    session.refresh(sim)
    
    return SimState(
        case_id=sim.case_id,
        current_stage=initial_state["current_stage"],
        actions_taken=initial_state["actions_taken"],
        investigations_ordered=initial_state["investigations_ordered"],
        treatments_prescribed=initial_state["treatments_prescribed"],
        score=sim.score
    )


@router.post("/{sim_id}/action", response_model=SimState)
def take_action(
    sim_id: int,
    action: SimActionRequest,
    user = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Take an action in the simulation"""
    # Get simulation
    sim = session.exec(
        select(Simulations).where(
            Simulations.id == sim_id,
            Simulations.user_id == user.id
        )
    ).first()
    
    if not sim:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Simulation not found"
        )
    
    # Get case data
    case = session.exec(select(Cases).where(Cases.id == sim.case_id)).first()
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found"
        )
    
    case_data = json.loads(case.json_content)
    state = json.loads(sim.state_json)
    
    # Process action
    action_type = action.action_type
    
    if action_type == "ask_question":
        question = action.content.get("question", "")
        state["actions_taken"].append({
            "type": "question",
            "content": question,
            "timestamp": datetime.utcnow().isoformat()
        })
        # Update stage if needed
        if state["current_stage"] == "history":
            state["current_stage"] = "examination"
    
    elif action_type == "request_investigation":
        investigation = action.content.get("investigation", "")
        if investigation not in state["investigations_ordered"]:
            state["investigations_ordered"].append(investigation)
        state["actions_taken"].append({
            "type": "investigation",
            "content": investigation,
            "timestamp": datetime.utcnow().isoformat()
        })
        if state["current_stage"] in ["history", "examination"]:
            state["current_stage"] = "investigation"
    
    elif action_type == "prescribe_treatment":
        treatment = action.content.get("treatment", "")
        if treatment not in state["treatments_prescribed"]:
            state["treatments_prescribed"].append(treatment)
        state["actions_taken"].append({
            "type": "treatment",
            "content": treatment,
            "timestamp": datetime.utcnow().isoformat()
        })
        state["current_stage"] = "management"
    
    # Calculate score
    score = calculate_score(state, case_data)
    
    # Update simulation
    sim.state_json = json.dumps(state)
    sim.score = score
    sim.updated_at = datetime.utcnow()
    session.add(sim)
    session.commit()
    session.refresh(sim)
    
    return SimState(
        case_id=sim.case_id,
        current_stage=state["current_stage"],
        actions_taken=state["actions_taken"],
        investigations_ordered=state["investigations_ordered"],
        treatments_prescribed=state["treatments_prescribed"],
        score=sim.score
    )


@router.get("/{sim_id}", response_model=SimState)
def get_simulation(
    sim_id: int,
    user = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get current simulation state"""
    sim = session.exec(
        select(Simulations).where(
            Simulations.id == sim_id,
            Simulations.user_id == user.id
        )
    ).first()
    
    if not sim:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Simulation not found"
        )
    
    state = json.loads(sim.state_json)
    
    return SimState(
        case_id=sim.case_id,
        current_stage=state.get("current_stage", "history"),
        actions_taken=state.get("actions_taken", []),
        investigations_ordered=state.get("investigations_ordered", []),
        treatments_prescribed=state.get("treatments_prescribed", []),
        score=sim.score
    )

