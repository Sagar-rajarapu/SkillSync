from pydantic import BaseModel, Field, EmailStr, field_validator, ConfigDict, HttpUrl
from typing import List, Optional, Dict, Any, Union
from datetime import datetime, date
import re
from enum import Enum
import uuid

from app.services.user_roles import UserRole

class UserBase(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=2, max_length=100)

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=100)
    role: str = Field(default="candidate", pattern="^(admin|recruiter|candidate)$")
    
    @field_validator('password')
    @classmethod
    def password_strength(cls, v):
        """Validate password has minimum complexity requirements"""
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one number')
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', v):
            raise ValueError('Password must contain at least one special character')
        return v
    
    @field_validator('email')
    @classmethod
    def email_domain_check(cls, v):
        """Validate email isn't from suspicious domains"""
        domain = v.split('@')[1].lower()
        suspicious_domains = ['tempmail.com', 'throwaway.com', 'mailinator.com']
        if domain in suspicious_domains:
            raise ValueError(f'Email from {domain} is not allowed')
        return v

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    role: Optional[str] = Field(None, pattern="^(admin|recruiter|candidate)$")
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    id: str
    role: str
    created_at: str
    last_login: Optional[str] = None
    is_active: bool
    profile: Dict[str, Any] = {}

class Experience(BaseModel):
    title: str = Field(..., min_length=2, max_length=100)
    company: str = Field(..., min_length=2, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    start_date: str = Field(..., pattern=r"^\d{4}-\d{2}(-\d{2})?$")  # YYYY-MM or YYYY-MM-DD
    end_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}(-\d{2})?$")
    description: Optional[str] = Field(None, max_length=5000)
    
    @field_validator('end_date')
    @classmethod
    def end_date_after_start_date(cls, v, info):
        """Validate end_date is after start_date if provided"""
        if v and 'start_date' in info.data:
            start = info.data['start_date'].split('-')
            end = v.split('-')
            
            # Compare years first
            if int(end[0]) < int(start[0]):
                raise ValueError('End date must be after start date')
            
            # If same year, compare months
            if int(end[0]) == int(start[0]) and len(end) > 1 and len(start) > 1:
                if int(end[1]) < int(start[1]):
                    raise ValueError('End date must be after start date')
        return v
    
class Education(BaseModel):
    degree: str = Field(..., min_length=2, max_length=100)
    institution: str = Field(..., min_length=2, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    start_date: str = Field(..., pattern=r"^\d{4}-\d{2}(-\d{2})?$")
    end_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}(-\d{2})?$")
    description: Optional[str] = Field(None, max_length=5000)
    
    @field_validator('end_date')
    @classmethod
    def end_date_after_start_date(cls, v, info):
        """Validate end_date is after start_date if provided"""
        if v and 'start_date' in info.data:
            start = info.data['start_date'].split('-')
            end = v.split('-')
            
            # Compare years first
            if int(end[0]) < int(start[0]):
                raise ValueError('End date must be after start date')
            
            # If same year, compare months
            if int(end[0]) == int(start[0]) and len(end) > 1 and len(start) > 1:
                if int(end[1]) < int(start[1]):
                    raise ValueError('End date must be after start date')
        return v

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None
    skills: Optional[List[str]] = None
    experience: Optional[List[Experience]] = None
    education: Optional[List[Education]] = None

class ResumeUploadResponse(BaseModel):
    resume_id: str
    filename: str
    content_type: str
    size: int
    uploaded_at: str
    status: str
    parsed_data: Dict[str, Any]
    extracted_text: str

class ResumeLink(BaseModel):
    id: str
    filename: str

class UploadError(BaseModel):
    error: str

class JobBase(BaseModel):
    title: str = Field(..., min_length=5, max_length=100)
    company: str = Field(..., min_length=2, max_length=100)
    description: str = Field(..., min_length=50, max_length=10000)
    requirements: str = Field(..., min_length=50, max_length=5000)
    location: str = Field(..., min_length=2, max_length=100)
    salary_range: Optional[str] = Field(None, max_length=50, pattern=r"^(\$\d{1,3}(,\d{3})*(\.\d{2})?\s*-\s*\$\d{1,3}(,\d{3})*(\.\d{2})?)$|^(\$\d{1,3}(,\d{3})*(\.\d{2})?\s*\+)$")
    job_type: str = Field(..., pattern="^(full-time|part-time|contract|internship|remote)$")
    deadline: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")  # YYYY-MM-DD
    
    @field_validator('deadline')
    @classmethod
    def deadline_must_be_future(cls, v):
        """Validate deadline is in the future"""
        if v:
            deadline_date = datetime.strptime(v, '%Y-%m-%d').date()
            if deadline_date < date.today():
                raise ValueError('Deadline must be a future date')
        return v

class JobCreate(JobBase):
    """Create a new job listing"""
    pass

class JobUpdate(JobBase):
    """Update an existing job listing"""
    title: Optional[str] = Field(None, min_length=5, max_length=100)
    company: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = Field(None, min_length=50, max_length=10000)
    requirements: Optional[str] = Field(None, min_length=50, max_length=5000)
    location: Optional[str] = Field(None, min_length=2, max_length=100)
    is_active: Optional[bool] = None

class JobResponse(JobBase):
    id: str
    posted_at: str
    recruiter_id: str
    is_active: bool
    moderation_status: Optional[str] = None
    moderation_feedback: Optional[str] = None

class JobDescription(BaseModel):
    text: str

class JobSearch(BaseModel):
    search: Optional[str] = None
    location: Optional[str] = None
    category: Optional[str] = None
    experience: Optional[int] = None

class ApplicationCreate(BaseModel):
    resume_id: str = Field(..., pattern=r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
    cover_letter: Optional[str] = Field(None, min_length=50, max_length=5000)
    
    @field_validator('cover_letter')
    @classmethod
    def sanitize_cover_letter(cls, v):
        """Sanitize cover letter text to prevent HTML injection"""
        if v:
            # Remove any HTML tags
            v = re.sub(r'<[^>]*>', '', v)
            # Remove any script tags and content
            v = re.sub(r'<script.*?>.*?</script>', '', v, flags=re.DOTALL)
            # Remove any iframe tags and content
            v = re.sub(r'<iframe.*?>.*?</iframe>', '', v, flags=re.DOTALL)
        return v

class ApplicationStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(submitted|screening|interview|offer|rejected|withdrawn)$")
    feedback: Optional[str] = Field(None, max_length=2000)

class ApplicationResponse(BaseModel):
    id: str
    job_id: str
    user_id: str
    resume_id: str
    cover_letter: Optional[str] = None
    status: str
    feedback: Optional[str] = None
    created_at: str
    updated_at: str

class CandidateResponse(BaseModel):
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    location: Optional[str] = None
    skills: List[str]
    experience: List[Dict[str, Any]]
    education: List[Dict[str, Any]]
    resumes: List[ResumeLink]

class InterviewCreate(BaseModel):
    application_id: str
    date_time: str
    duration_minutes: int
    location: str
    interview_type: str
    notes: Optional[str] = None

class InterviewUpdate(BaseModel):
    date_time: Optional[str] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    interview_type: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None

class InterviewResponse(BaseModel):
    id: str
    application_id: str
    date_time: str
    duration_minutes: int
    location: str
    interview_type: str
    notes: Optional[str] = None
    status: str
    feedback: Optional[Dict[str, Any]] = None
    created_at: str
    updated_at: str

class SystemSettings(BaseModel):
    general: Dict[str, Any]
    security: Dict[str, Any]
    email: Dict[str, Any]
    integrations: Dict[str, Any]

class LogEntry(BaseModel):
    id: str
    timestamp: str
    level: str
    service: str
    message: str
    details: Dict[str, Any]

class NotificationCreate(BaseModel):
    user_id: str
    type: str
    title: str
    message: str
    link: Optional[str] = None

class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool
    created_at: str

class JobStats(BaseModel):
    job_id: str
    title: str
    applications_count: int = 0
    view_count: int = 0
    average_match_score: float = 0.0

class ResumeMatchResponse(BaseModel):
    resume_id: str
    job_id: str
    job_title: str
    match_score: float
    skills_analysis: Dict[str, Any]
    experience_match: Dict[str, Any]
    highlights: Dict[str, Any]
    recommendations: List[str]
