from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models.models import Job
from app.services.search import SearchService
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class JobService:
    def __init__(self, db: Session):
        self.db = db
        self.search_service = SearchService()

    async def create_job(self, job_data: Dict) -> Job:
        """Create a new job posting"""
        try:
            job = Job(
                title=job_data["title"],
                description=job_data["description"],
                required_skills=job_data["required_skills"],
                required_experience=job_data["required_experience"],
                location=job_data.get("location"),
                job_type=job_data["job_type"],
                created_at=datetime.utcnow()
            )
            
            self.db.add(job)
            self.db.commit()
            self.db.refresh(job)
            
            # Index job in search
            await self.search_service.index_job({
                "id": job.id,
                **job_data,
                "created_at": job.created_at.isoformat()
            })
            
            return job
        except Exception as e:
            self.db.rollback()
            logger.error(f"Failed to create job: {str(e)}")
            raise

    async def get_job(self, job_id: int) -> Optional[Job]:
        """Get job by ID"""
        return self.db.query(Job).filter(Job.id == job_id).first()

    async def list_jobs(
        self, 
        skip: int = 0, 
        limit: int = 10,
        filters: Dict = None
    ) -> List[Job]:
        """List jobs with pagination and filters"""
        query = self.db.query(Job)
        
        if filters:
            if "location" in filters:
                query = query.filter(Job.location == filters["location"])
            if "job_type" in filters:
                query = query.filter(Job.job_type == filters["job_type"])
            if "experience" in filters:
                query = query.filter(Job.required_experience <= filters["experience"])
        
        return query.offset(skip).limit(limit).all()

    async def update_job(self, job_id: int, job_data: Dict) -> Optional[Job]:
        """Update existing job"""
        job = await self.get_job(job_id)
        if not job:
            return None
            
        try:
            for key, value in job_data.items():
                setattr(job, key, value)
            
            self.db.commit()
            self.db.refresh(job)
            
            # Update search index
            await self.search_service.index_job({
                "id": job.id,
                **job_data,
                "created_at": job.created_at.isoformat()
            })
            
            return job
        except Exception as e:
            self.db.rollback()
            logger.error(f"Failed to update job: {str(e)}")
            raise

    async def delete_job(self, job_id: int) -> bool:
        """Delete job by ID"""
        job = await self.get_job(job_id)
        if not job:
            return False
            
        try:
            self.db.delete(job)
            self.db.commit()
            return True
        except Exception as e:
            self.db.rollback()
            logger.error(f"Failed to delete job: {str(e)}")
            raise

jobs_service = JobService(None)  # Will be initialized with DB session
