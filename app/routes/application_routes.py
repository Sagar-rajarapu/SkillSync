from fastapi import APIRouter, Depends, HTTPException, status, Query, Body, Path
from typing import List, Optional
import logging
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.models.schemas import ApplicationCreate, ApplicationResponse, ResumeMatchResponse
from app.models.models import JobApplication as ApplicationModel, ApplicationStatus, Job as JobModel, Resume as ResumeModel
from sqlalchemy.orm import Session
from app.models.database import get_db
from app.services.ml_models import MLModel
from uuid import UUID
from datetime import datetime

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/applications", tags=["Applications"])

@router.get("/", response_model=List[ApplicationResponse])
async def list_applications(
    status: Optional[str] = None,
    job_id: Optional[UUID] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    List applications relevant to the current user based on their role.
    
    - Candidates can view their own applications
    - Recruiters can view applications for their jobs
    - Admins can view all applications
    """
    query = db.query(ApplicationModel)
    
    if user.role == "candidate":
        # Candidates can only see their own applications
        query = query.filter(ApplicationModel.candidate_id == user.id)
    elif user.role == "recruiter":
        # Recruiters can see applications for jobs they created
        query = query.join(JobModel).filter(JobModel.recruiter_id == user.id)
    elif user.role != "admin":
        # Non-admin, non-recruiter, non-candidate users have no access
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # Apply filters
    if status:
        query = query.filter(ApplicationModel.status == status)
    if job_id:
        query = query.filter(ApplicationModel.job_id == job_id)
    
    # Pagination
    applications = query.order_by(ApplicationModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    return applications

@router.post("/", response_model=ApplicationResponse)
async def create_application(
    application_data: ApplicationCreate,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Create a new job application.
    Only available to candidates.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can submit job applications"
        )
    
    # Verify job exists and is active
    job = db.query(JobModel).filter(
        JobModel.id == application_data.job_id,
        JobModel.is_active == True
    ).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or is no longer active"
        )
    
    # Verify resume exists and belongs to the candidate
    resume = db.query(ResumeModel).filter(
        ResumeModel.id == application_data.resume_id,
        ResumeModel.candidate_id == user.id
    ).first()
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found or does not belong to you"
        )
    
    # Check if candidate has already applied to this job
    existing_application = db.query(ApplicationModel).filter(
        ApplicationModel.candidate_id == user.id,
        ApplicationModel.job_id == application_data.job_id
    ).first()
    
    if existing_application:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already applied to this job"
        )
    
    # Calculate match score using ML model
    try:
        ml_model = MLModel()
        
        # Get resume data
        resume = db.query(ResumeModel).filter(ResumeModel.id == application_data.resume_id).first()
        resume_text = ""
        if resume and resume.parsed_data:
            resume_text = resume.parsed_data.get("extracted_text", "")
        
        # Get job description
        job_description = job.description
        
        # Perform matching
        match_result = ml_model.match_resume_to_job(resume_text, job_description)
        
        # Extract results
        match_score = match_result.get("match_score", 0.5)
        skills_analysis = match_result.get("skills_match", {})
        
        # Convert to proper format
        skills_match = {
            "matched": skills_analysis.get("matched", []),
            "missing": skills_analysis.get("missing", [])
        }
        
        # Simple experience calculation
        exp_score = 0.5  # Default
        
    except Exception as e:
        # Fallback to basic matching if ML fails
        logger.warning(f"ML matching failed: {str(e)}, using fallback")
        match_score = 0.5
        skills_match = {"matched": [], "missing": []}
        exp_score = 0.5
    
    # Create new application
    new_application = ApplicationModel(
        candidate_id=user.id,
        resume_id=application_data.resume_id,
        job_id=application_data.job_id,
        cover_letter=application_data.cover_letter,
        status=ApplicationStatus.submitted,
        match_score=match_score,
        skills_match=skills_match,
        experience_match=exp_score
    )
    
    db.add(new_application)
    
    # Increment application count for the job
    job.applications_count += 1
    
    db.commit()
    db.refresh(new_application)
    
    return new_application

@router.get("/{application_id}", response_model=ApplicationResponse)
async def get_application(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Get detailed information about a specific application.
    
    - Candidates can view their own applications
    - Recruiters can view applications for their jobs
    - Admins can view all applications
    """
    application = db.query(ApplicationModel).filter(ApplicationModel.id == application_id).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Check permissions
    if user.role == "candidate" and str(application.candidate_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view this application"
        )
    elif user.role == "recruiter":
        job = db.query(JobModel).filter(JobModel.id == application.job_id).first()
        if not job or str(job.recruiter_id) != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to view this application"
            )
    elif user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    return application

@router.put("/{application_id}/status", response_model=ApplicationResponse)
async def update_application_status(
    application_id: UUID,
    status: ApplicationStatus = Body(..., embed=True),
    feedback: Optional[str] = Body(None, embed=True),
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Update the status of an application.
    Only available to recruiters who own the job and admins.
    """
    if user.role not in ["recruiter", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters and admins can update application status"
        )
    
    application = db.query(ApplicationModel).filter(ApplicationModel.id == application_id).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Check permissions for recruiters
    if user.role == "recruiter":
        job = db.query(JobModel).filter(JobModel.id == application.job_id).first()
        if not job or str(job.recruiter_id) != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to update this application"
            )
    
    # Update application status
    application.status = status
    if feedback:
        if not application.feedback:
            application.feedback = {}
        application.feedback[datetime.utcnow().isoformat()] = {
            "status": status,
            "feedback": feedback,
            "user_id": user.id
        }
    application.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(application)
    
    # TODO: Send notification to candidate about status change
    
    return application

@router.get("/jobs/{job_id}", response_model=List[ApplicationResponse])
async def get_applications_by_job(
    job_id: UUID,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Get all applications for a specific job.
    Only available to the recruiter who owns the job and admins.
    """
    job = db.query(JobModel).filter(JobModel.id == job_id).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    # Check permissions
    if user.role == "recruiter" and str(job.recruiter_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view applications for this job"
        )
    elif user.role == "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates cannot view all applications for a job"
        )
    
    # Query applications
    query = db.query(ApplicationModel).filter(ApplicationModel.job_id == job_id)
    
    if status:
        query = query.filter(ApplicationModel.status == status)
    
    applications = query.order_by(ApplicationModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    return applications

@router.get("/candidate/jobs/{job_id}/match", response_model=ResumeMatchResponse)
async def get_resume_job_match(
    job_id: UUID,
    resume_id: UUID,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user),
    ml_model: MLModel = Depends(lambda: MLModel())
):
    """
    Get a match score between a candidate's resume and a job.
    Only available to candidates for their own resumes.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can check their match score"
        )
    
    # Verify resume belongs to the candidate
    resume = db.query(ResumeModel).filter(
        ResumeModel.id == resume_id,
        ResumeModel.candidate_id == user.id
    ).first()
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found or does not belong to you"
        )
    
    # Verify job exists and is active
    job = db.query(JobModel).filter(
        JobModel.id == job_id,
        JobModel.is_active == True
    ).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or is no longer active"
        )
    
    # Get resume text and job description
    resume_text = ""
    if resume.parsed_data and "extracted_text" in resume.parsed_data:
        resume_text = resume.parsed_data["extracted_text"]
    else:
        # If no extracted text is available, we can't perform matching
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume text not available for matching"
        )
    
    # Get job description
    job_description = job.description
    
    # Use ML model to match resume to job
    match_result = ml_model.match_resume_to_job(resume_text, job_description)
    
    # Format the response according to the schema
    skills_analysis = {
        "matched": match_result["skills_match"]["matched"],
        "missing": match_result["skills_match"]["missing"],
        "additional": []
    }
    
    # Format experience match
    experience_match = {
        "candidate_years": 0,  # This would come from resume parsing
        "required_years": 0,   # This would come from job requirements
        "meets_requirement": True
    }
    
    # Format highlights
    highlights = {
        "strong_points": [f"{skill} expertise" for skill in match_result["skills_match"]["matched"][:2]],
        "improvement_areas": [f"Add {skill} to your skillset" for skill in match_result["skills_match"]["missing"][:2]]
    }
    
    return {
        "resume_id": str(resume_id),
        "job_id": str(job_id),
        "job_title": job.title,
        "match_score": match_result["match_score"],
        "skills_analysis": skills_analysis,
        "experience_match": experience_match,
        "highlights": highlights,
        "recommendations": match_result["recommendations"]
    }

@router.delete("/{application_id}")
async def withdraw_application(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Withdraw a job application.
    Only available to candidates for their own applications.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can withdraw applications"
        )
    
    application = db.query(ApplicationModel).filter(
        ApplicationModel.id == application_id,
        ApplicationModel.candidate_id == user.id
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found or does not belong to you"
        )
    
    # Check if application can be withdrawn (only if not in certain statuses)
    if application.status in [ApplicationStatus.offer, ApplicationStatus.accepted]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot withdraw application in current status"
        )
    
    # Delete the application
    db.delete(application)
    
    # Update job application count
    job = db.query(JobModel).filter(JobModel.id == application.job_id).first()
    if job:
        job.applications_count = max(0, job.applications_count - 1)
    
    db.commit()
    
    return {"message": "Application withdrawn successfully"}