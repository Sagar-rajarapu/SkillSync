from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form, Query
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from uuid import UUID

from app.models.database import get_db
from app.models.schemas import (
    JobResponse, JobSearch, ApplicationCreate, ApplicationResponse, 
    ResumeUploadResponse, ProfileUpdate
)
from app.models.models import UserModel, Resume, Job, JobApplication, Interview, ApplicationStatus
from app.services.resume_processor import ResumeProcessor
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.middleware.role_middleware import require_roles, require_permissions
from app.services.user_roles import UserRole

router = APIRouter(prefix="/candidate", tags=["Candidate"])

# ===== Dashboard =====
@router.get("/dashboard", summary="Get candidate dashboard data")
async def get_dashboard(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get candidate dashboard data including:
    - Recent applications
    - Recommended jobs
    - Saved jobs
    - Upcoming interviews
    """
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
    
    # Fetch recent applications
    recent_applications = db.query(JobApplication).filter(
        JobApplication.user_id == user.id
    ).order_by(JobApplication.created_at.desc()).limit(5).all()
    
    # Fetch active jobs for recommendations
    recommended_jobs = db.query(Job).filter(
        Job.is_active == True
    ).order_by(Job.created_at.desc()).limit(5).all()
    
    # Fetch upcoming interviews
    upcoming_interviews = db.query(Interview).filter(
        Interview.candidate_id == user.id,
        Interview.status == "scheduled",
        Interview.scheduled_time >= datetime.utcnow()
    ).order_by(Interview.scheduled_time.asc()).limit(5).all()
    
    return {
        "recent_applications": [
            {
                "id": str(app.id),
                "job_id": str(app.job_id),
                "job_title": app.job.title if app.job else "Unknown",
                "status": app.status,
                "created_at": app.created_at.isoformat() if app.created_at else None,
                "match_score": app.match_score
            } for app in recent_applications
        ],
        "recommended_jobs": [
            {
                "id": str(job.id),
                "title": job.title,
                "company": job.company,
                "location": job.location,
                "job_type": job.job_type
            } for job in recommended_jobs
        ],
        "saved_jobs": [],  # TODO: Implement saved jobs functionality
        "upcoming_interviews": [
            {
                "id": str(interview.id),
                "job_id": str(interview.application.job_id) if interview.application else None,
                "job_title": interview.application.job.title if interview.application and interview.application.job else "Unknown",
                "scheduled_time": interview.scheduled_time.isoformat() if interview.scheduled_time else None,
                "is_virtual": interview.is_virtual,
                "location": interview.location
            } for interview in upcoming_interviews
        ]
    }

# ===== Profile Management =====
@router.get("/profile", summary="Get candidate profile")
async def get_profile(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """Get the candidate's profile information"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
    
    # Fetch user profile from database
    db_user = db.query(UserModel).filter(UserModel.id == user.id).first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found"
        )
    
    # Fetch user's resumes
    resumes = db.query(Resume).filter(
        Resume.candidate_id == user.id
    ).all()
    
    return {
        "id": str(db_user.id),
        "email": db_user.email,
        "name": db_user.name,
        "phone": db_user.phone,
        "location": db_user.location,
        "bio": db_user.bio,
        "skills": db_user.skills if db_user.skills else [],
        "experience_years": db_user.experience_years,
        "job_preferences": db_user.job_preferences if db_user.job_preferences else [],
        "resumes": [
            {
                "id": str(r.id),
                "filename": r.filename,
                "created_at": r.created_at.isoformat() if r.created_at else None
            } for r in resumes
        ]
    }

@router.put("/profile", summary="Update candidate profile")
async def update_profile(
    profile: ProfileUpdate,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """Update the candidate's profile information"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
    
    # Fetch user profile from database
    db_user = db.query(UserModel).filter(UserModel.id == user.id).first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found"
        )
    
    # Update profile fields
    if profile.name is not None:
        db_user.name = profile.name
    if profile.phone is not None:
        db_user.phone = profile.phone
    if profile.location is not None:
        db_user.location = profile.location
    if profile.bio is not None:
        db_user.bio = profile.bio
    if profile.skills is not None:
        db_user.skills = profile.skills
    # Note: experience and education would need custom handling
    
    db_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_user)
    
    return {
        "id": str(db_user.id),
        "email": db_user.email,
        "name": db_user.name,
        "phone": db_user.phone,
        "location": db_user.location,
        "bio": db_user.bio,
        "skills": db_user.skills if db_user.skills else [],
        "updated_at": db_user.updated_at.isoformat() if db_user.updated_at else None
    }

# ===== Resume Management =====
@router.get("/resumes", summary="Get candidate resumes")
async def get_resumes(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """Get all resumes uploaded by the candidate"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
    
    # Fetch user's resumes
    resumes = db.query(Resume).filter(
        Resume.candidate_id == user.id,
        Resume.is_active == True
    ).order_by(Resume.created_at.desc()).all()
    
    return [
        {
            "id": str(r.id),
            "filename": r.filename,
            "file_type": r.file_type,
            "file_size": r.file_size,
            "skills": r.skills,
            "created_at": r.created_at.isoformat() if r.created_at else None
        } for r in resumes
    ]

@router.post("/resumes/upload", summary="Upload a new resume")
async def upload_resume(
    file: UploadFile = File(...),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
    resume_processor: ResumeProcessor = Depends(lambda: ResumeProcessor())
) -> ResumeUploadResponse:
    """Upload and process a new resume"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement resume upload and processing
    
    # Example implementation (placeholder)
    resume_text = await resume_processor.extract_text(file)
    parsed_data = resume_processor.parse_resume(resume_text)
    
    return {
        "resume_id": "sample-resume-id",
        "filename": file.filename,
        "content_type": file.content_type,
        "size": 0,
        "uploaded_at": "2023-01-01T00:00:00Z",
        "status": "processed",
        "parsed_data": parsed_data,
        "extracted_text": resume_text
    }

# ===== Job Search & Applications =====
@router.get("/jobs", summary="Search for jobs")
async def search_jobs(
    search: Optional[str] = None,
    location: Optional[str] = None,
    category: Optional[str] = None,
    experience: Optional[int] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """Search for jobs with various filters"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement job search
    
    return {
        "results": [],
        "total": 0,
        "page": page,
        "page_size": page_size,
        "total_pages": 0
    }

@router.get("/jobs/{job_id}", summary="Get job details")
async def get_job(
    job_id: str,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
) -> JobResponse:
    """Get detailed information about a specific job"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement job fetching
    
    # Example implementation (placeholder)
    return {
        "id": job_id,
        "title": "Sample Job",
        "company": "Sample Company",
        "description": "This is a sample job description",
        "requirements": "Sample requirements",
        "location": "Remote",
        "salary_range": "$100k-$150k",
        "job_type": "Full-time",
        "posted_at": "2023-01-01T00:00:00Z",
        "deadline": "2023-02-01T00:00:00Z",
        "recruiter_id": "sample-recruiter-id",
        "is_active": True
    }

@router.post("/jobs/{job_id}/apply", summary="Apply for a job")
async def apply_for_job(
    job_id: str,
    application: ApplicationCreate,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
) -> ApplicationResponse:
    """Submit a job application"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement job application submission
    
    # Example implementation (placeholder)
    return {
        "id": "sample-application-id",
        "job_id": job_id,
        "user_id": user.id,
        "resume_id": application.resume_id,
        "cover_letter": application.cover_letter,
        "status": "pending",
        "created_at": "2023-01-01T00:00:00Z",
        "updated_at": "2023-01-01T00:00:00Z"
    }

@router.post("/jobs/{job_id}/save", summary="Save a job")
async def save_job(
    job_id: str,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """Save a job for later"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement job saving
    
    return {"message": f"Job {job_id} saved successfully"}

# ===== Applications Management =====
@router.get("/applications", summary="Get candidate applications")
async def get_applications(
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """Get all applications submitted by the candidate"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement applications fetching
    
    return {
        "results": [],
        "total": 0,
        "page": page,
        "page_size": page_size,
        "total_pages": 0
    }

@router.get("/applications/{application_id}", summary="Get application details")
async def get_application(
    application_id: str,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
) -> ApplicationResponse:
    """Get detailed information about a specific application"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement application fetching
    
    # Example implementation (placeholder)
    return {
        "id": application_id,
        "job_id": "sample-job-id",
        "user_id": user.id,
        "resume_id": "sample-resume-id",
        "cover_letter": "This is a sample cover letter.",
        "status": "pending",
        "created_at": "2023-01-01T00:00:00Z",
        "updated_at": "2023-01-01T00:00:00Z"
    }

@router.delete("/applications/{application_id}", summary="Withdraw application")
async def withdraw_application(
    application_id: str,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """Withdraw a job application"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement application withdrawal
    
    return {"message": f"Application {application_id} withdrawn successfully"}

# ===== Interviews =====
@router.get("/interviews", summary="Get scheduled interviews")
async def get_interviews(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """Get all scheduled interviews for the candidate"""
    if user.role != UserRole.CANDIDATE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only candidates can access this endpoint."
        )
        
    # TODO: Implement interview fetching
    
    return [] 