from fastapi import APIRouter, Depends, HTTPException, status, Query, Body
from typing import List, Optional, Dict, Any
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.models.schemas import JobCreate, JobResponse, JobStats
from sqlalchemy.orm import Session
from app.models.database import get_db
from app.models.models import Job as JobModel, ApplicationStatus
from app.dependencies.pagination import PaginationParams, PaginatedResponse
from app.services.cache_fixed import cache, cached
from app.middleware.error_handler import NotFoundError
from uuid import UUID
from datetime import datetime, timedelta

router = APIRouter(prefix="/jobs", tags=["Jobs"])

@router.get("/", response_model=PaginatedResponse[JobResponse])
# Skip caching for now until we fix the issues
async def list_jobs(
    title: Optional[str] = None,
    location: Optional[str] = None,
    job_type: Optional[str] = None,
    remote: Optional[bool] = None,
    skills: Optional[str] = None,
    min_experience: Optional[int] = None,
    pagination: PaginationParams = Depends(PaginationParams),
    db: Session = Depends(get_db),
    user: Optional[SupabaseUser] = Depends(get_authenticated_user)
):
    """
    List all active jobs with filtering options.
    Available to all users (candidates, recruiters, admins).
    
    Results are paginated and can be filtered by various criteria.
    """
    # Start with a base query for active jobs
    query = db.query(JobModel).filter(JobModel.is_active == True)
    
    # Apply filters if provided
    if title:
        query = query.filter(JobModel.title.ilike(f"%{title}%"))
    if location:
        query = query.filter(JobModel.location.ilike(f"%{location}%"))
    if job_type:
        query = query.filter(JobModel.job_type == job_type)
    if remote is not None:
        query = query.filter(JobModel.remote == remote)
    if min_experience is not None:
        query = query.filter(JobModel.required_experience >= min_experience)
    if skills:
        # This is a simplified approach - in production, you'd use a more sophisticated
        # query to match skills from the JSON array
        skill_list = skills.split(',')
        for skill in skill_list:
            query = query.filter(JobModel.required_skills.contains([skill.strip()]))
    
    # Apply sorting if specified
    if pagination.sort_by:
        # Get the column to sort by
        sort_column = getattr(JobModel, pagination.sort_by, JobModel.created_at)
        
        # Apply sort direction
        if pagination.sort_order and pagination.sort_order.lower() == "desc":
            sort_column = sort_column.desc()
        else:
            sort_column = sort_column.asc()
            
        query = query.order_by(sort_column)
    else:
        # Default sort by created_at desc
        query = query.order_by(JobModel.created_at.desc())
    
    # Count total items for pagination
    total = query.count()
    
    # Apply pagination
    jobs = query.offset(pagination.offset).limit(pagination.limit).all()
    
    # Increment view count for jobs - in production, would be done asynchronously
    for job in jobs:
        job.view_count += 1
    db.commit()
    
    # Return paginated response
    return PaginatedResponse.create(jobs, total, pagination)

@router.post("/", response_model=JobResponse)
async def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Create a new job posting.
    Only available to recruiters and admins.
    """
    if user.role not in ["recruiter", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters and admins can create jobs"
        )
    
    # Set default expiry date to 30 days from now if not provided
    expiry_date = datetime.utcnow() + timedelta(days=30)
    
    # Create new job
    new_job = JobModel(
        title=job_data.title,
        company=job_data.company,
        description=job_data.description,
        requirements=job_data.requirements,
        required_skills=job_data.requirements.split(','),  # Simple parsing - improve as needed
        required_experience=job_data.required_experience if hasattr(job_data, 'required_experience') else 0,
        salary_range=job_data.salary_range,
        location=job_data.location,
        job_type=job_data.job_type,
        remote=job_data.remote if hasattr(job_data, 'remote') else False,
        recruiter_id=user.id,
        expiry_date=expiry_date
    )
    
    db.add(new_job)
    db.commit()
    db.refresh(new_job)
    
    # Don't try to invalidate cache yet
    # await cache.delete_pattern("jobs:list*")
    
    return new_job

@router.get("/{job_id}", response_model=JobResponse)
# Skip caching for now
async def get_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    user: Optional[SupabaseUser] = Depends(get_authenticated_user)
):
    """
    Get detailed information about a specific job.
    Available to all users.
    """
    job = db.query(JobModel).filter(JobModel.id == job_id).first()
    
    if not job:
        raise NotFoundError(f"Job with ID {job_id} not found")
    
    # Increment view count
    job.view_count += 1
    db.commit()
    
    return job

@router.put("/{job_id}", response_model=JobResponse)
async def update_job(
    job_id: UUID,
    job_data: JobCreate,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Update a job posting.
    Only available to the recruiter who created the job or admins.
    """
    job = db.query(JobModel).filter(JobModel.id == job_id).first()
    
    if not job:
        raise NotFoundError(f"Job with ID {job_id} not found")
    
    # Check permissions
    if user.role != "admin" and str(job.recruiter_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to update this job"
        )
    
    # Update job fields
    job.title = job_data.title
    job.company = job_data.company
    job.description = job_data.description
    job.requirements = job_data.requirements
    job.required_skills = job_data.requirements.split(',')  # Simple parsing
    if hasattr(job_data, 'required_experience'):
        job.required_experience = job_data.required_experience
    job.salary_range = job_data.salary_range
    job.location = job_data.location
    job.job_type = job_data.job_type
    if hasattr(job_data, 'remote'):
        job.remote = job_data.remote
    job.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(job)
    
    # Don't try to invalidate cache yet
    # await cache.delete(f"jobs:detail:job_id:{job_id}")
    # await cache.delete_pattern("jobs:list*")
    
    return job

@router.delete("/{job_id}")
async def delete_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Delete (deactivate) a job posting.
    Only available to the recruiter who created the job or admins.
    """
    job = db.query(JobModel).filter(JobModel.id == job_id).first()
    
    if not job:
        raise NotFoundError(f"Job with ID {job_id} not found")
    
    # Check permissions
    if user.role != "admin" and str(job.recruiter_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to delete this job"
        )
    
    # Soft delete by setting is_active to False
    job.is_active = False
    job.updated_at = datetime.utcnow()
    
    db.commit()
    
    # Don't try to invalidate cache yet
    # await cache.delete(f"jobs:detail:job_id:{job_id}")
    # await cache.delete_pattern("jobs:list*")
    
    return {"message": "Job successfully deleted"}

@router.get("/recruiter/jobs", response_model=List[JobResponse])
async def get_recruiter_jobs(
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Get all jobs posted by the current recruiter.
    Only available to recruiters.
    """
    if user.role != "recruiter":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can access their posted jobs"
        )
    
    jobs = db.query(JobModel).filter(
        JobModel.recruiter_id == user.id
    ).order_by(JobModel.created_at.desc()).all()
    
    return jobs

@router.get("/{job_id}/stats", response_model=JobStats)
async def get_job_stats(
    job_id: UUID,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Get statistics for a specific job posting.
    Only available to the recruiter who created the job or admins.
    """
    job = db.query(JobModel).filter(JobModel.id == job_id).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    # Check permissions
    if user.role != "admin" and str(job.recruiter_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view stats for this job"
        )
    
    # Get application statistics
    application_count = len(job.applications)
    
    # Calculate average match score
    total_score = 0
    for app in job.applications:
        if app.match_score:
            total_score += app.match_score
    
    avg_match_score = total_score / application_count if application_count > 0 else 0
    
    return {
        "job_id": str(job.id),
        "title": job.title,
        "applications_count": application_count,
        "view_count": job.view_count,
        "average_match_score": avg_match_score
    }

@router.get("/search", response_model=List[JobResponse])
async def search_jobs(
    query: str,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: Optional[SupabaseUser] = Depends(get_authenticated_user)
):
    """
    Search for jobs using a text query.
    Available to all users.
    """
    # Basic search implementation - in production, use full-text search capabilities
    search_query = f"%{query}%"
    
    jobs = db.query(JobModel).filter(
        JobModel.is_active == True,
        (
            JobModel.title.ilike(search_query) |
            JobModel.description.ilike(search_query) |
            JobModel.company.ilike(search_query) |
            JobModel.location.ilike(search_query)
        )
    ).order_by(JobModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    return jobs 