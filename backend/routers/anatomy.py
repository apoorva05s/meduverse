# routers/anatomy.py
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse, JSONResponse
from sqlmodel import Session, select
from db import get_session
from models import Models
from schemas import ModelRead
import os
import json
from typing import List, Optional

router = APIRouter()
STATIC_DIR = os.path.join(os.path.dirname(__file__), "..", "static", "anatomy")
os.makedirs(STATIC_DIR, exist_ok=True)


@router.get("/models", response_model=List[ModelRead])
def list_models(
    system: Optional[str] = None,
    organ: Optional[str] = None,
    session: Session = Depends(get_session)
):
    """List all 3D anatomy models"""
    query = select(Models)
    
    if system:
        query = query.where(Models.system == system)
    if organ:
        query = query.where(Models.organ == organ)
    
    models = session.exec(query).all()
    
    result = []
    for model in models:
        labels = None
        layers = None
        if model.labels_json:
            try:
                labels = json.loads(model.labels_json)
            except:
                pass
        if model.layers_json:
            try:
                layers = json.loads(model.layers_json)
            except:
                pass
        
        result.append(ModelRead(
            id=model.id,
            name=model.name,
            system=model.system,
            organ=model.organ,
            file_path=model.file_path,
            labels_json=labels,
            layers_json=layers
        ))
    
    return result


@router.get("/models/{model_id}", response_model=ModelRead)
def get_model(model_id: int, session: Session = Depends(get_session)):
    """Get a specific 3D model"""
    model = session.exec(select(Models).where(Models.id == model_id)).first()
    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found"
        )
    
    labels = None
    layers = None
    if model.labels_json:
        try:
            labels = json.loads(model.labels_json)
        except:
            pass
    if model.layers_json:
        try:
            layers = json.loads(model.layers_json)
        except:
            pass
    
    return ModelRead(
        id=model.id,
        name=model.name,
        system=model.system,
        organ=model.organ,
        file_path=model.file_path,
        labels_json=labels,
        layers_json=layers
    )


@router.get("/asset/{filename}")
def get_asset(filename: str):
    """Get the 3D model file (GLB/GLTF)"""
    path = os.path.join(STATIC_DIR, filename)
    if not os.path.exists(path):
        return JSONResponse(
            status_code=404,
            content={"detail": "Model file not found"}
        )
    
    # Determine media type
    if filename.endswith('.glb'):
        media_type = "model/gltf-binary"
    elif filename.endswith('.gltf'):
        media_type = "model/gltf+json"
    else:
        media_type = "application/octet-stream"
    
    return FileResponse(path, media_type=media_type)
