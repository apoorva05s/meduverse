from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlmodel import SQLModel
import os
import traceback
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables from .env file BEFORE importing routers
# This ensures environment variables are available when router modules import
env_path = Path(__file__).parent / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path, override=True)
    print(f"✔ Environment variables loaded from {env_path}")
else:
    print(f"⚠ Warning: .env file not found at {env_path}")
    # Try loading from current directory as fallback
    load_dotenv(override=True)

# Now import routers (they will have access to environment variables)
from routers import auth, library, anatomy, cases, drugs, quiz, progress, chat, ai, simulator, realtime, assessments, activity, anatomy_sketchfab
from db import engine

app = FastAPI(
    title="MedEd Pro Backend",
    description="AI-based medical education and patient-simulator platform",
    version="1.0.0"
)

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Handle all unhandled exceptions"""
    print(f"Unhandled exception: {exc}")
    print(traceback.format_exc())
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": f"Internal server error: {str(exc)}"}
    )

# CORS configuration
origins = [
    os.getenv("FRONTEND_URL", "http://localhost:3000"),
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",  # Vite default port
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")

@app.on_event("startup")
def on_startup():
    """Initialize database and seed data"""
    from db import Session
    from models import Models
    from sqlmodel import select
    
    # Create tables
    SQLModel.metadata.create_all(engine)
    print("✔ Database tables created")
    
    # Seed quiz data if available
    try:
        from routers.quiz import seed
        seed()
        print("✔ Quiz seeded successfully")
    except Exception as e:
        print("❗ Quiz seeding skipped:", e)
    
    # Seed anatomy models if available
    try:
        
        with Session(engine) as session:
            existing = session.exec(select(Models)).first()
            if not existing:
                # Seed default models from static directory
                anatomy_dir = os.path.join(os.path.dirname(__file__), "static", "anatomy")
                if os.path.exists(anatomy_dir):
                    for filename in os.listdir(anatomy_dir):
                        if filename.endswith(('.glb', '.gltf')):
                            name = filename.replace('.glb', '').replace('.gltf', '').replace('_', ' ').title()
                            system_map = {
                                'heart': 'cardiovascular',
                                'brain': 'nervous',
                                'skeleton': 'musculoskeletal',
                                'lungs': 'respiratory',
                                'eye': 'sensory',
                                'ear': 'sensory',
                            }
                            system = 'general'
                            for key, val in system_map.items():
                                if key in filename.lower():
                                    system = val
                                    break
                            
                            model = Models(
                                name=name,
                                system=system,
                                file_path=filename
                            )
                            session.add(model)
                    session.commit()
                    print("✔ Anatomy models seeded")
    except Exception as e:
        print("❗ Anatomy seeding skipped:", e)


@app.get("/")
def root():
    """Root endpoint - API information"""
    return {
        "service": "MedEd Pro Backend",
        "version": "1.0.0",
        "description": "AI-based medical education and patient-simulator platform",
        "endpoints": {
            "health": "/api/health",
            "authentication": "/api/auth",
            "digital_library": "/api/library",
            "3d_models": "/api/models",
            "ai_services": "/api/ai",
            "patient_simulator": "/api/sim",
            "drug_interactions": "/api/drugs"
        },
        "documentation": "/docs",
        "openapi_spec": "/openapi.json"
    }


@app.get("/api/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "MedEd Pro Backend",
        "version": "1.0.0"
    }


# API Routes
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(library.router, prefix="/api/library", tags=["Digital Library"])
app.include_router(anatomy.router, prefix="/api/models", tags=["3D Models"])
app.include_router(anatomy_sketchfab.router, prefix="/api", tags=["Sketchfab Models"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI Services"])
app.include_router(simulator.router, prefix="/api/sim", tags=["Patient Simulator"])
app.include_router(realtime.router, tags=["Real-time Dashboard"])
app.include_router(assessments.router, prefix="/api", tags=["Assessments"])
app.include_router(activity.router, tags=["Activity Tracking"])

# Legacy routes (for backward compatibility)
app.include_router(cases.router, prefix="/cases", tags=["Cases (Legacy)"])
app.include_router(drugs.router, prefix="/api/drugs", tags=["Drug Interactions"])
app.include_router(quiz.router, prefix="/quiz", tags=["Quiz (Legacy)"])
app.include_router(progress.router, prefix="/progress", tags=["Progress (Legacy)"])
app.include_router(chat.router, prefix="/chat", tags=["Chat (Legacy)"])
