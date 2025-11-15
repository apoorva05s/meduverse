# routers/library.py
from fastapi import APIRouter, File, UploadFile, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlmodel import Session, select, or_
from db import get_session
from models import LibraryDocs
from deps import get_current_user, get_current_admin_user
from schemas import LibraryDocRead
import os
import shutil
import uuid
import json
from typing import List, Optional

router = APIRouter()
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "static", "library")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("", response_model=LibraryDocRead, status_code=status.HTTP_201_CREATED)
async def upload_resource(
    title: str,
    author: Optional[str] = None,
    tags: Optional[str] = None,
    description: Optional[str] = None,
    file: UploadFile = File(...),
    user = Depends(get_current_admin_user),
    session: Session = Depends(get_session)
):
    """Upload a PDF document (admin only)"""
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are allowed"
        )
    
    filename = f"{uuid.uuid4().hex}_{file.filename}"
    dest = os.path.join(UPLOAD_DIR, filename)
    
    # Save file
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    
    # Create database record
    doc = LibraryDocs(
        title=title,
        author=author,
        tags=tags,
        description=description,
        file_path=filename,
        uploaded_by=user.id
    )
    session.add(doc)
    session.commit()
    session.refresh(doc)
    
    return LibraryDocRead(
        id=doc.id,
        title=doc.title,
        author=doc.author,
        tags=doc.tags,
        description=doc.description,
        file_path=doc.file_path,
        uploaded_by=doc.uploaded_by,
        created_at=doc.created_at
    )


@router.get("", response_model=List[LibraryDocRead])
def list_resources(
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    session: Session = Depends(get_session)
):
    """List all library documents with optional search and pagination"""
    query = select(LibraryDocs)
    
    if search:
        search_term = f"%{search}%"
        query = query.where(
            or_(
                LibraryDocs.title.ilike(search_term),
                LibraryDocs.description.ilike(search_term),
                LibraryDocs.author.ilike(search_term),
                LibraryDocs.tags.ilike(search_term)
            )
        )
    
    query = query.offset(skip).limit(limit).order_by(LibraryDocs.created_at.desc())
    docs = session.exec(query).all()
    
    return [
        LibraryDocRead(
            id=doc.id,
            title=doc.title,
            author=doc.author,
            tags=doc.tags,
            description=doc.description,
            file_path=doc.file_path,
            uploaded_by=doc.uploaded_by,
            created_at=doc.created_at
        )
        for doc in docs
    ]


@router.get("/{doc_id}", response_model=LibraryDocRead)
def get_resource(doc_id: int, session: Session = Depends(get_session)):
    """Get a specific library document"""
    doc = session.exec(select(LibraryDocs).where(LibraryDocs.id == doc_id)).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )
    
    return LibraryDocRead(
        id=doc.id,
        title=doc.title,
        author=doc.author,
        tags=doc.tags,
        description=doc.description,
        file_path=doc.file_path,
        uploaded_by=doc.uploaded_by,
        created_at=doc.created_at
    )


@router.get("/{doc_id}/file")
def download_resource(doc_id: int, session: Session = Depends(get_session)):
    """Download the PDF file for a document"""
    doc = session.exec(select(LibraryDocs).where(LibraryDocs.id == doc_id)).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )
    
    path = os.path.join(UPLOAD_DIR, doc.file_path)
    if not os.path.exists(path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found on server"
        )
    
    return FileResponse(
        path,
        filename=doc.file_path,
        media_type="application/pdf"
    )


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resource(
    doc_id: int,
    user = Depends(get_current_admin_user),
    session: Session = Depends(get_session)
):
    """Delete a library document (admin only)"""
    doc = session.exec(select(LibraryDocs).where(LibraryDocs.id == doc_id)).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )
    
    # Delete file
    file_path = os.path.join(UPLOAD_DIR, doc.file_path)
    if os.path.exists(file_path):
        os.remove(file_path)
    
    # Delete database record
    session.delete(doc)
    session.commit()
    
    return None
