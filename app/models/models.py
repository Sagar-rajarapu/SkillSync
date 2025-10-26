from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Float, JSON, Boolean, Enum as SQLEnum, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base, GUID
import uuid
import enum

from .user import UserModel  # Import UserModel from user.py

class Resume(Base):
    __tablename__ = "resumes"
    __table_args__ = {'extend_existing': True}

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    candidate_id = Column(GUID(), ForeignKey("users.id"))
    file_path = Column(String)
    filename = Column(String)
    file_type = Column(String)
    file_size = Column(Integer)
    parsed_data = Column(JSON)
    skills = Column(JSON)
    experience = Column(JSON)
    education = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_active = Column(Boolean, default=True)
    user_id = Column(GUID(), ForeignKey("users.id"))  # Added for clarity with user relationship

    # Use string references to avoid circular imports
    candidate = relationship("UserModel", back_populates="resumes", foreign_keys=[candidate_id])
    user = relationship("UserModel", back_populates="resumes", foreign_keys=[user_id])
    applications = relationship("JobApplication", back_populates="resume")

class ApplicationStatus(str, enum.Enum):
    pending = "pending"
    submitted = "submitted"
    reviewed = "reviewed"
    interviewing = "interviewing"
    offered = "offered"
    rejected = "rejected"
    accepted = "accepted"
    withdrawn = "withdrawn"

class JobType(str, enum.Enum):
    full_time = "full_time"
    part_time = "part_time"
    contract = "contract"
    internship = "internship"
    freelance = "freelance"
    remote = "remote"

class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = {'extend_existing': True}

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    requirements = Column(Text, nullable=False)
    required_skills = Column(JSON)
    preferred_skills = Column(JSON, nullable=True)
    required_experience = Column(Integer)
    salary_range = Column(String, nullable=True)
    location = Column(String)
    job_type = Column(String, default=JobType.full_time)
    remote = Column(Boolean, default=False)
    view_count = Column(Integer, default=0)
    applications_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    recruiter_id = Column(GUID(), ForeignKey("users.id"))
    is_active = Column(Boolean, default=True)
    expiry_date = Column(DateTime, nullable=True)
    company_logo = Column(String, nullable=True)
    company_website = Column(String, nullable=True)
    is_approved = Column(Boolean, default=False)  # For admin approval workflow

    # Use string references to avoid circular imports
    applications = relationship("JobApplication", back_populates="job")
    recruiter = relationship("UserModel", back_populates="posted_jobs")

class JobApplication(Base):
    __tablename__ = "job_applications"
    __table_args__ = {'extend_existing': True}

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id"))
    resume_id = Column(GUID(), ForeignKey("resumes.id"))
    job_id = Column(GUID(), ForeignKey("jobs.id"))
    cover_letter = Column(Text, nullable=True)
    status = Column(String, default=ApplicationStatus.pending)
    match_score = Column(Float, nullable=True)
    skills_match = Column(JSON, nullable=True)
    experience_match = Column(Float, nullable=True)
    feedback = Column(Text, nullable=True)
    interview_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    available_start_date = Column(String, nullable=True)
    references = Column(Text, nullable=True)
    source = Column(String, nullable=True)  # How the candidate found this job
    relocation = Column(Boolean, default=False)  # If candidate is willing to relocate

    # Use string references to avoid circular imports
    resume = relationship("Resume", back_populates="applications")
    job = relationship("Job", back_populates="applications")
    user = relationship("UserModel", back_populates="applications")
    interviews = relationship("Interview", back_populates="application")

class Interview(Base):
    __tablename__ = "interviews"
    __table_args__ = {'extend_existing': True}

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    application_id = Column(GUID(), ForeignKey("job_applications.id"))
    recruiter_id = Column(GUID(), ForeignKey("users.id"))
    candidate_id = Column(GUID(), ForeignKey("users.id"))
    scheduled_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, default=30)
    location = Column(String, nullable=True)  # Physical location or video link
    is_virtual = Column(Boolean, default=True)
    meeting_link = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    feedback = Column(JSON, nullable=True)
    status = Column(String, default="scheduled")  # scheduled, completed, canceled, rescheduled
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    application = relationship("JobApplication", back_populates="interviews")
    recruiter = relationship("UserModel", foreign_keys=[recruiter_id])
    candidate = relationship("UserModel", foreign_keys=[candidate_id])

class Message(Base):
    __tablename__ = "messages"
    __table_args__ = {'extend_existing': True}
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    sender_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    recipient_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    related_job_id = Column(GUID(), ForeignKey("jobs.id"), nullable=True)
    related_application_id = Column(GUID(), ForeignKey("job_applications.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    sender = relationship("UserModel", foreign_keys=[sender_id])
    recipient = relationship("UserModel", foreign_keys=[recipient_id])
    related_job = relationship("Job", foreign_keys=[related_job_id])
    related_application = relationship("JobApplication", foreign_keys=[related_application_id])

class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = {'extend_existing': True}

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id"))
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String, nullable=False)  # new_application, application_status, interview, message, etc.
    meta_data = Column(JSON, nullable=True)  # Store additional data like related IDs, names, etc.
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    user = relationship("UserModel")

# Make sure to update the UserModel class to include these relationships
# In the user.py file:
"""
class UserModel(Base):
    ...
    resumes = relationship("Resume", back_populates="user", foreign_keys="Resume.user_id")
    posted_jobs = relationship("Job", back_populates="recruiter")
    applications = relationship("JobApplication", back_populates="user")
    ...
"""
