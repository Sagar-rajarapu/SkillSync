from fastapi import APIRouter, Depends, HTTPException, status, Body, Query
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.models.schemas import UserCreate, UserResponse
from app.models.models import Job as JobModel, ApplicationStatus, JobApplication as ApplicationModel
from app.models.user import UserModel, RoleEnum
from sqlalchemy.orm import Session
from app.models.database import get_db
from typing import List, Optional
from uuid import UUID
from datetime import datetime, timedelta
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/auth", tags=["Authentication"])

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

@router.get("/me", response_model=UserResponse)
async def get_current_user(user: SupabaseUser = Depends(get_authenticated_user)):
    """Get the current authenticated user's profile"""
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "avatar": user.avatar,
        "created_at": user.created_at,
        "last_login": user.last_login
    }

@router.get("/verify")
async def verify_token(user: SupabaseUser = Depends(get_authenticated_user)):
    """Verify that the authentication token is valid"""
    return {
        "valid": True,
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role
        }
    }

@router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    """Send a password reset email to the user"""
    try:
        # In a real implementation, this would send a password reset email via Supabase
        # For now, we'll just return a success response
        return {
            "success": True,
            "message": f"Password reset email sent to {request.email}"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error sending password reset email: {str(e)}"
        )

@router.get("/users", response_model=List[UserResponse])
async def list_users(
    role: Optional[str] = None,
    active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    List all users with optional filtering.
    Only available to admins.
    """
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can list users"
        )
    
    query = db.query(UserModel)
    
    # Apply filters
    if role:
        query = query.filter(UserModel.role == role)
    if active is not None:
        query = query.filter(UserModel.is_active == active)
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (UserModel.name.ilike(search_term)) |
            (UserModel.email.ilike(search_term))
        )
    
    # Pagination
    total = query.count()
    users = query.order_by(UserModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    return users

@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get details about a specific user.
    Admins can view any user.
    Recruiters and candidates can only view their own profile.
    """
    # Check permissions
    if user.role != "admin" and str(user_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view this user"
        )
    
    db_user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return db_user

@router.put("/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id: UUID,
    role: RoleEnum = Body(..., embed=True),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Update a user's role.
    Only available to admins.
    """
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can update user roles"
        )
    
    db_user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Update role
    db_user.role = role
    db_user.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(db_user)
    
    return db_user

@router.put("/users/{user_id}/status")
async def update_user_status(
    user_id: UUID,
    is_active: bool = Body(..., embed=True),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Activate or deactivate a user account.
    Only available to admins.
    """
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can update user status"
        )
    
    db_user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Cannot deactivate your own account
    if str(db_user.id) == user.id and not is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own account"
        )
    
    # Update status
    db_user.is_active = is_active
    db_user.updated_at = datetime.utcnow()
    
    db.commit()
    
    return {"message": f"User {'activated' if is_active else 'deactivated'} successfully"}

@router.get("/dashboard/stats")
async def get_admin_dashboard_stats(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get system-wide statistics for the admin dashboard.
    Only available to admins.
    """
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view system statistics"
        )
    
    # Count users by role
    total_users = db.query(UserModel).count()
    total_candidates = db.query(UserModel).filter(UserModel.role == "candidate").count()
    total_recruiters = db.query(UserModel).filter(UserModel.role == "recruiter").count()
    total_admins = db.query(UserModel).filter(UserModel.role == "admin").count()
    
    # Count active jobs
    total_jobs = db.query(JobModel).filter(JobModel.is_active == True).count()
    
    # Count applications by status
    total_applications = db.query(ApplicationModel).count()
    applications_by_status = {}
    for status_value in ApplicationStatus:
        count = db.query(ApplicationModel).filter(ApplicationModel.status == status_value).count()
        applications_by_status[status_value] = count
    
    # Calculate user growth
    last_month = datetime.utcnow() - timedelta(days=30)
    new_users_last_month = db.query(UserModel).filter(UserModel.created_at >= last_month).count()
    
    # Calculate job posting growth
    new_jobs_last_month = db.query(JobModel).filter(JobModel.created_at >= last_month).count()
    
    return {
        "users": {
            "total": total_users,
            "candidates": total_candidates,
            "recruiters": total_recruiters,
            "admins": total_admins,
            "new_last_month": new_users_last_month
        },
        "jobs": {
            "total_active": total_jobs,
            "new_last_month": new_jobs_last_month
        },
        "applications": {
            "total": total_applications,
            "by_status": applications_by_status
        },
        "system": {
            "uptime_days": 30,  # Mock value
            "api_requests_today": 1500,  # Mock value
            "average_response_time_ms": 150  # Mock value
        }
    }

@router.post("/users/{user_id}/verify")
async def verify_user(
    user_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Manually verify a user's account.
    Only available to admins.
    """
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can verify users"
        )
    
    db_user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    db_user.is_verified = True
    db_user.updated_at = datetime.utcnow()
    
    db.commit()
    
    return {"message": "User verified successfully"} 