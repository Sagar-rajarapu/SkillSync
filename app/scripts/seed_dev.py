import uuid
from datetime import datetime, timedelta
from app.models.database import SessionLocal, Base, engine
from app.models.user import UserModel, RoleEnum
from app.models.models import Job
from app.core.security import get_password_hash


def ensure_tables():
    Base.metadata.create_all(bind=engine)


def seed_users(session):
    users = [
        {
            "email": "admin@dev.local",
            "name": "Dev Admin",
            "role": RoleEnum.admin,
            "password": "admin123"
        },
        {
            "email": "recruiter@dev.local",
            "name": "Dev Recruiter",
            "role": RoleEnum.recruiter,
            "password": "recruiter123"
        },
        {
            "email": "candidate@dev.local",
            "name": "Dev Candidate",
            "role": RoleEnum.candidate,
            "password": "candidate123"
        },
    ]

    for u in users:
        existing = session.query(UserModel).filter(UserModel.email == u["email"]).first()
        if existing:
            continue
        user = UserModel(
            email=u["email"],
            name=u["name"],
            role=u["role"],
            hashed_password=get_password_hash(u["password"]),
            is_active=True,
            is_verified=True,
            created_at=datetime.utcnow(),
        )
        session.add(user)


def seed_jobs(session):
    # Pick a recruiter
    recruiter = session.query(UserModel).filter(UserModel.role == RoleEnum.recruiter).first()
    if not recruiter:
        return

    sample_jobs = [
        {
            "title": "Backend Engineer",
            "company": "DataSys",
            "description": "Build and maintain FastAPI services",
            "requirements": "Python, FastAPI, SQL, Docker",
            "required_skills": ["python", "fastapi", "sql", "docker"],
            "required_experience": 3,
            "salary_range": "80000-110000",
            "location": "Remote",
            "job_type": "full_time",
            "remote": True,
        },
        {
            "title": "Frontend Developer",
            "company": "TechCorp",
            "description": "Build modern React UIs",
            "requirements": "React, TypeScript, CSS",
            "required_skills": ["react", "typescript", "css"],
            "required_experience": 2,
            "salary_range": "70000-95000",
            "location": "Remote",
            "job_type": "full_time",
            "remote": True,
        },
    ]

    for j in sample_jobs:
        exists = (
            session.query(Job)
            .filter(Job.title == j["title"], Job.company == j["company"])
            .first()
        )
        if exists:
            continue
        job = Job(
            title=j["title"],
            company=j["company"],
            description=j["description"],
            requirements=j["requirements"],
            required_skills=j["required_skills"],
            required_experience=j.get("required_experience", 0),
            salary_range=j.get("salary_range"),
            location=j.get("location"),
            job_type=j.get("job_type", "full_time"),
            remote=j.get("remote", False),
            recruiter_id=recruiter.id,
            is_active=True,
            created_at=datetime.utcnow(),
        )
        session.add(job)


def main():
    ensure_tables()
    session = SessionLocal()
    try:
        seed_users(session)
        session.commit()
        seed_jobs(session)
        session.commit()
        print("Seed data inserted.")
    finally:
        session.close()


if __name__ == "__main__":
    main()




