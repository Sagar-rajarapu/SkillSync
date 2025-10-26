# filepath: main.py
from fastapi import FastAPI, UploadFile, File, HTTPException, status, Form, Request, Depends, Body, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from starlette.middleware.authentication import AuthenticationMiddleware
from starlette.responses import JSONResponse, RedirectResponse
from sqlalchemy import text
from sqlalchemy.orm import Session
import shutil
import logging
import uuid
from datetime import datetime
from pathlib import Path
from contextlib import asynccontextmanager
import os
import httpx
import asyncio
import time
from typing import Optional, Any, Dict
from supabase import Client  # Add import for type annotation

from app.core.config import settings
from app.core.logger import setup_logging, get_logger
from app.models.database import init_db, get_db, SessionLocal
from app.models.schemas import ResumeUploadResponse, UploadError, JobDescription, UserCreate, UserResponse, JobCreate
from app.models.models import Job, JobApplication, Resume, Notification
# Skip ML-related imports to avoid dependency issues
from app.services.search_factory import get_search_service
from app.middleware.auth_backend import AuthBackend
from app.middleware.role_middleware import RoleBasedAccessControl
from app.middleware.error_handler import (
    handle_validation_error,
    handle_not_found,
    handle_rate_limit,
    ValidationError,
    NotFoundError,
    RateLimitError
)
from app.middleware.rate_limit import RateLimitMiddleware, rate_limiter
from app.middleware.logging import LoggingMiddleware
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.routes import (
    resume_routes, job_routes, application_routes, auth_routes, 
    message_routes, notification_routes, public_routes,
    candidate_routes, recruiter_routes, admin_routes
)
from app.core.security import get_current_user

# Configure logging
logger = setup_logging()
app_logger = get_logger(__name__)

# Initialize services
search_service = None  # Will be initialized in lifespan

# Initialize Supabase client
supabase_url = None
supabase_key = None
supabase: Optional[Client] = None

# Try to load from local config file first
try:
    from app.core.env_local import SUPABASE_CONFIG
    supabase_url = SUPABASE_CONFIG.get("url")
    supabase_key = SUPABASE_CONFIG.get("service_role_key")
    app_logger.info("Using local Supabase configuration")
except ImportError:
    # Fall back to environment variables
    supabase_url = os.environ.get("SUPABASE_URL", "")
    supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    app_logger.info("Using environment variables for Supabase configuration")

if supabase_url and supabase_key:
    try:
        from supabase import create_client, Client
        supabase = create_client(supabase_url, supabase_key)
        app_logger.info("Supabase client initialized successfully")
    except Exception as e:
        app_logger.error(f"Failed to initialize Supabase client: {str(e)}")
else:
    app_logger.warning("Supabase URL or key not provided, functionality will be limited")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for FastAPI application"""
    try:
        # Startup
        app_logger.info("Starting application initialization...")
        global search_service
        
        # Initialize database
        app_logger.info("Initializing database connection...")
        await init_db()
        
        # Initialize search service
        app_logger.info("Initializing search service...")
        search_service = await get_search_service()
        
        # Create necessary directories
        app_logger.info("Setting up directory structure...")
        Path("temp_uploads").mkdir(exist_ok=True)
        Path("data/resumes").mkdir(parents=True, exist_ok=True)
        Path("data/jobs").mkdir(parents=True, exist_ok=True)
        Path("data/local_search").mkdir(parents=True, exist_ok=True)
        
        app_logger.info("Application startup complete")
        yield
        
        # Shutdown
        app_logger.info("Starting application shutdown...")
        
        # Close search service
        if search_service:
            app_logger.info("Closing search service...")
            await search_service.close()
            
        # Cleanup
        if Path("temp_uploads").exists():
            app_logger.info("Cleaning up temporary files...")
            shutil.rmtree("temp_uploads")
            
        app_logger.info("Application shutdown complete")
    except Exception as e:
        app_logger.error(f"Error during application lifecycle: {str(e)}")
        raise

# Initialize FastAPI with enhanced settings and security features
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Applicant Tracking System API",
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/api/v1/openapi.json",
    lifespan=lifespan,
    debug=settings.DEBUG,
    root_path=settings.API_V1_STR if settings.ENVIRONMENT == "production" else "",
    swagger_ui_parameters={"persistAuthorization": True}
)

# Configure middleware stack
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.DEBUG else [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        settings.FRONTEND_URL
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=3600
)

# Add core middleware in correct order
app.add_middleware(LoggingMiddleware)  # First for request logging
app.add_middleware(RateLimitMiddleware)  # Rate limiting before authentication

# Include public routes without authentication dependency BEFORE adding auth middleware
app.include_router(public_routes.router, prefix="/api/v1")

# Add authentication middleware AFTER registering public routes
app.add_middleware(AuthenticationMiddleware, backend=AuthBackend())  # Authentication next

# Add role-based access control middleware
rbac = RoleBasedAccessControl()
app.add_middleware(rbac.get_middleware())  # RBAC after authentication

# Register exception handlers
app.add_exception_handler(ValidationError, handle_validation_error)
app.add_exception_handler(NotFoundError, handle_not_found)
app.add_exception_handler(RateLimitError, handle_rate_limit)

@app.on_event("startup")
async def ensure_directories():
    """Create required directories at startup"""
    try:
        Path("data/resumes").mkdir(parents=True, exist_ok=True)
        Path("data/jobs").mkdir(parents=True, exist_ok=True)
        Path("logs").mkdir(exist_ok=True)
    except Exception as e:
        app_logger.error(f"Failed to create directories: {str(e)}")

@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Quick DB connection check - without using get_db which is an async generator
        from sqlalchemy.orm import Session
        from app.models.database import SessionLocal
        
        # Use a direct session without the async generator
        db = SessionLocal()
        try:
            db.execute(text("SELECT 1"))
            db_status = "ok"
        except Exception as db_err:
            app_logger.error(f"Database connection failed: {str(db_err)}")
            db_status = "error"
        finally:
            db.close()
        
        # Check services
        services_status = {
            "database": db_status,
            "search": "ok" if search_service is not None else "not_initialized",
            "supabase": "ok" if supabase is not None else "not_configured",
            "ml_features": "disabled"
        }
        
        return {
            "status": "ok",
            "version": settings.VERSION,
            "environment": settings.ENVIRONMENT,
            "services": services_status,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        app_logger.error(f"Health check failed: {str(e)}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"status": "error", "message": str(e)}
        )

@app.get("/api/user-roles")
async def get_user_roles():
    """Test endpoint to get user roles information"""
    from app.services.user_roles import UserRole
    return {
        "roles": [role.name for role in UserRole],
        "permissions": {role.name: role.permissions for role in UserRole}
    }

@app.get("/")
async def root():
    """Root endpoint redirects to API documentation"""
    if settings.ENVIRONMENT == "development":
        return RedirectResponse(url="/docs")
    else:
        return {"message": "SkillSync API Service"}

# Include all API routers
app.include_router(resume_routes.router, prefix="/api/v1")
app.include_router(job_routes.router, prefix="/api/v1")
app.include_router(application_routes.router, prefix="/api/v1")
app.include_router(auth_routes.router, prefix="/api/v1/auth")
app.include_router(message_routes.router, prefix="/api/v1")
app.include_router(notification_routes.router, prefix="/api/v1")
app.include_router(candidate_routes.router, prefix="/api/v1/candidate")
app.include_router(recruiter_routes.router, prefix="/api/v1/recruiter")
app.include_router(admin_routes.router, prefix="/api/v1/admin")

@app.get("/api/v1/test/jobs")
async def test_jobs():
    """Test endpoint to verify job API functionality"""
    try:
        default_jobs = [
            {
                "title": "Frontend Developer",
                "company": "TechCorp", 
                "location": "Remote",
                "salary_min": 70000,
                "salary_max": 90000,
                "description": "Experienced frontend developer with React skills"
            },
            {
                "title": "Backend Engineer",
                "company": "DataSys",
                "location": "New York, NY",
                "salary_min": 80000,
                "salary_max": 110000,
                "description": "Python/FastAPI developer for our backend systems"
            }
        ]
        
        return {
            "status": "success",
            "jobs": default_jobs,
            "note": "This is test data. In production, this would come from the database."
        }
    except Exception as e:
        app_logger.error(f"Test jobs endpoint error: {str(e)}")
        return {"status": "error", "message": str(e)}

@app.get("/api/v1/public/test")
async def public_test():
    """Public test endpoint that doesn't require authentication"""
    return {
        "status": "success",
        "message": "This is a public endpoint",
        "timestamp": datetime.now().isoformat()
    }
