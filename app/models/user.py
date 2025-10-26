from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Enum, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.models.database import Base, GUID
import enum
import uuid

class RoleEnum(str, enum.Enum):
    admin = "admin"
    recruiter = "recruiter"
    candidate = "candidate"

class UserModel(Base):
    """User model for authentication and authorization"""
    __tablename__ = "users"
    __table_args__ = {'extend_existing': True}  # Allow table redefinition
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False, default=RoleEnum.candidate)
    avatar = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    location = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    company_name = Column(String, nullable=True)
    website = Column(String, nullable=True)
    skills = Column(JSON, nullable=True)  # For candidate skills
    experience_years = Column(Integer, nullable=True)  # For candidate experience
    job_preferences = Column(JSON, nullable=True)  # For candidate job preferences
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships - Fixed to match models.py definitions
    # Resume relationships
    resumes = relationship("Resume", back_populates="user", foreign_keys="Resume.user_id")
    candidate_resumes = relationship("Resume", back_populates="candidate", foreign_keys="Resume.candidate_id")
    
    # Application relationship
    applications = relationship("JobApplication", back_populates="user")
    
    # Job relationships
    posted_jobs = relationship("Job", back_populates="recruiter")
    
    # Messages and notifications
    sent_messages = relationship("Message", back_populates="sender", foreign_keys="Message.sender_id")
    received_messages = relationship("Message", back_populates="recipient", foreign_keys="Message.recipient_id")
    notifications = relationship("Notification", back_populates="user")
    
    # Interview relationships
    recruiter_interviews = relationship("Interview", back_populates="recruiter", foreign_keys="Interview.recruiter_id")
    candidate_interviews = relationship("Interview", back_populates="candidate", foreign_keys="Interview.candidate_id")
    
    def __repr__(self):
        return f"<User {self.email}>"
