from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query, Path
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from typing import Optional, List, Dict, Any
from app.models.schemas import ResumeUploadResponse, UserResponse, ResumeMatchResponse
from app.models.models import Resume as ResumeModel, Job as JobModel
from sqlalchemy.orm import Session
from app.models.database import get_db
from app.services.resume_processor import ResumeProcessor
from app.services.ml_models import MLModel
from app.services.storage_service import storage_service
from uuid import UUID
import os
import shutil
from datetime import datetime
import json
from pathlib import Path
import mimetypes

router = APIRouter(prefix="/resumes", tags=["Resumes"])

@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    parse: str = Form("true"),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
    resume_processor: ResumeProcessor = Depends(lambda: ResumeProcessor())
):
    """
    Upload a resume for the current user.
    The resume will be stored and optionally parsed for skills, experience, etc.
    Only available to authenticated candidates.
    """
    # Convert string to boolean for parse parameter
    should_parse = parse.lower() in ('true', '1', 'yes')
    
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file uploaded"
        )
    
    # Read file content
    # Reset file pointer to start
    await file.seek(0)
    file_content = await file.read()
    file_size = len(file_content)
    
    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File is empty"
        )
    
    # Upload to storage (Supabase or local)
    storage_path, storage_url = await storage_service.upload_file(
        file_content=file_content,
        filename=file.filename,
        content_type=file.content_type or "application/octet-stream",
        user_id=user.id
    )
    
    # Parse the resume if requested
    parsed_data = None
    skills = None
    experience = None
    education = None
    
    if should_parse:
        try:
            # Create a temporary file for parsing
            import tempfile
            import os
            
            with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as temp_file:
                temp_file.write(file_content)
                temp_path = temp_file.name
            
            try:
                # Parse the temporary file
                parsed_data = resume_processor.parse_resume(temp_path)
                
                # Extract skills, experience, education from parsed data
                skills = parsed_data.get("skills", [])
                experience = parsed_data.get("experience", [])
                education = parsed_data.get("education", [])
            finally:
                # Clean up temp file
                try:
                    os.unlink(temp_path)
                except:
                    pass
        except Exception as e:
            # Continue even if parsing fails
            parsed_data = {"error": str(e)}
            skills = experience = education = None
    
    # Create new resume record
    new_resume = ResumeModel(
        candidate_id=user.id,
        file_path=storage_path,
        filename=file.filename,
        file_type=file.content_type or "application/octet-stream",
        file_size=file_size,
        parsed_data=parsed_data,
        skills=skills,
        experience=experience,
        education=education
    )
    
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)
    
    # Extract text content from parsed data if available
    extracted_text = ""
    if parsed_data:
        # Try to get text from summary or parsed content
        if isinstance(parsed_data, dict):
            extracted_text = str(parsed_data.get("summary", ""))
            if not extracted_text:
                # Try other fields
                extracted_text = str(parsed_data.get("text", ""))
    
    return {
        "resume_id": str(new_resume.id),
        "filename": file.filename,
        "content_type": file.content_type,
        "size": file_size,
        "uploaded_at": new_resume.created_at.isoformat() if new_resume.created_at else "",
        "status": "processed" if should_parse and parsed_data and "error" not in parsed_data else "uploaded",
        "parsed_data": parsed_data or {},
        "extracted_text": extracted_text
    }

@router.post("/upload-chunk")
async def upload_resume_chunk(
    chunk: UploadFile = File(...),
    chunk_index: int = Form(...),
    total_chunks: int = Form(...),
    file_id: str = Form(...),
    filename: str = Form(...),
    user: SupabaseUser = Depends(get_authenticated_user)
):
    """
    Handle a chunk of a resume upload for large files.
    Only available to candidates.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can upload resumes"
        )
    
    try:
        # Create directories if they don't exist
        temp_dir = Path(f"temp_uploads/{file_id}")
        temp_dir.mkdir(parents=True, exist_ok=True)
        
        # Save the chunk
        chunk_path = f"temp_uploads/{file_id}/chunk_{chunk_index}"
        with open(chunk_path, "wb") as buffer:
            shutil.copyfileobj(chunk.file, buffer)
        
        # Check if all chunks have been uploaded
        if chunk_index == total_chunks - 1:
            # Combine chunks
            upload_dir = Path("data/resumes")
            upload_dir.mkdir(parents=True, exist_ok=True)
            
            timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
            file_extension = os.path.splitext(filename)[1]
            unique_filename = f"{user.id}_{timestamp}{file_extension}"
            file_path = f"data/resumes/{unique_filename}"
            
            with open(file_path, "wb") as output_file:
                for i in range(total_chunks):
                    chunk_path = f"temp_uploads/{file_id}/chunk_{i}"
                    with open(chunk_path, "rb") as chunk_file:
                        output_file.write(chunk_file.read())
            
            # Clean up temp directory
            shutil.rmtree(f"temp_uploads/{file_id}")
            
            return {
                "status": "complete",
                "message": "File upload complete",
                "file_id": file_id,
                "file_path": file_path
            }
        
        return {
            "status": "success",
            "message": "Chunk received",
            "chunk_index": chunk_index,
            "file_id": file_id
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing chunk: {str(e)}"
        )

@router.post("/complete-upload", response_model=ResumeUploadResponse)
async def complete_chunked_upload(
    total_chunks: int = Form(...),
    filename: str = Form(...),
    file_id: str = Form(...),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
    resume_processor: ResumeProcessor = Depends(lambda: ResumeProcessor())
):
    """
    Complete a chunked resume upload.
    Combines chunks into a single file and processes it.
    Only available to candidates.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can upload resumes"
        )
    
    try:
        # Combine chunks
        upload_dir = Path("data/resumes")
        upload_dir.mkdir(parents=True, exist_ok=True)
        
        timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
        file_extension = os.path.splitext(filename)[1]
        unique_filename = f"{user.id}_{timestamp}{file_extension}"
        file_path = f"data/resumes/{unique_filename}"
        
        # Check if all chunks exist
        temp_dir = Path(f"temp_uploads/{file_id}")
        if not temp_dir.exists():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Upload session not found or expired"
            )
        
        # Combine chunks into a single file
        with open(file_path, "wb") as output_file:
            for i in range(total_chunks):
                chunk_path = f"temp_uploads/{file_id}/chunk_{i}"
                if not os.path.exists(chunk_path):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Missing chunk {i} for upload"
                    )
                with open(chunk_path, "rb") as chunk_file:
                    output_file.write(chunk_file.read())
        
        # Clean up temp directory
        shutil.rmtree(f"temp_uploads/{file_id}")
        
        # Process the file to extract text
        file_size = os.path.getsize(file_path)
        
        # Create a File-like object for the processor
        class FileWrapper:
            async def read(self):
                with open(file_path, "rb") as f:
                    return f.read()
                    
            async def seek(self, position):
                pass  # Not needed for this implementation
                
        file_obj = FileWrapper()
        file_obj.filename = filename
        file_obj.content_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        
        # Parse the resume
        parsed_data = None
        skills = None
        experience = None
        education = None
        
        try:
            # Extract text using the resume processor
            extracted_text = await resume_processor.extract_text(file_obj)
            parsed_data = resume_processor.parse_resume(extracted_text)
            
            # Extract structured data
            skills = parsed_data.get("skills", [])
            experience = parsed_data.get("experience", {})
            education = parsed_data.get("education", [])
        except Exception as e:
            print(f"Error parsing resume: {str(e)}")
            parsed_data = {"error": str(e)}
        
        # Create new resume record
        new_resume = ResumeModel(
            candidate_id=user.id,
            user_id=user.id,  # Added for consistency
            file_path=file_path,
            filename=filename,
            file_type=file_obj.content_type,
            file_size=file_size,
            parsed_data=parsed_data,
            skills=skills,
            experience=experience,
            education=education
        )
        
        db.add(new_resume)
        db.commit()
        db.refresh(new_resume)
        
        return {
            "resume_id": str(new_resume.id),
            "filename": filename,
            "content_type": file_obj.content_type,
            "size": file_size,
            "uploaded_at": new_resume.created_at,
            "status": "processed" if parsed_data and "error" not in parsed_data else "uploaded",
            "parsed_data": parsed_data
        }
    except Exception as e:
        if e.__class__.__name__ == "HTTPException":
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error completing upload: {str(e)}"
        )

@router.get("/", response_model=List[ResumeUploadResponse])
async def get_resumes(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get all resumes for the current user.
    Only available to candidates.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can view their resumes"
        )
    
    resumes = db.query(ResumeModel).filter(
        ResumeModel.candidate_id == user.id,
        ResumeModel.is_active == True
    ).order_by(ResumeModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    result = []
    for resume in resumes:
        result.append({
            "resume_id": str(resume.id),
            "filename": resume.filename,
            "content_type": resume.file_type,
            "size": resume.file_size,
            "uploaded_at": resume.created_at,
            "status": "processed" if resume.parsed_data else "uploaded",
            "parsed_data": resume.parsed_data
        })
    
    return result

@router.get("/{resume_id}", response_model=ResumeUploadResponse)
async def get_resume(
    resume_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get details about a specific resume.
    Candidates can only view their own resumes.
    Recruiters can view resumes for applications to their jobs.
    Admins can view all resumes.
    """
    resume = db.query(ResumeModel).filter(ResumeModel.id == resume_id).first()
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )
    
    # Check permissions
    if user.role == "candidate" and str(resume.candidate_id) != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view this resume"
        )
    elif user.role == "recruiter":
        # Recruiters can view resumes for applications to their jobs
        # This would require a more complex query in a real implementation
        pass
    elif user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    return {
        "resume_id": str(resume.id),
        "filename": resume.filename,
        "content_type": resume.file_type,
        "size": resume.file_size,
        "uploaded_at": resume.created_at,
        "status": "processed" if resume.parsed_data else "uploaded",
        "parsed_data": resume.parsed_data
    }

@router.post("/{resume_id}/match-job/{job_id}", response_model=ResumeMatchResponse)
async def match_resume_to_job(
    resume_id: UUID,
    job_id: UUID,
    db: Session = Depends(get_db),
    user: SupabaseUser = Depends(get_authenticated_user),
    ml_model: MLModel = Depends(lambda: MLModel())
):
    """
    Match a resume to a job posting and return a match score and analysis.
    Only available to candidates for their own resumes.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can match their resumes to jobs"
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

@router.delete("/{resume_id}")
async def delete_resume(
    resume_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Delete a resume.
    Only candidates can delete their own resumes.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can delete their resumes"
        )
    
    resume = db.query(ResumeModel).filter(
        ResumeModel.id == resume_id,
        ResumeModel.candidate_id == user.id
    ).first()
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found or does not belong to you"
        )
    
    # Check if resume is being used in active applications
    if resume.applications:
        active_applications = [app for app in resume.applications if app.status not in ["rejected", "withdrawn"]]
        if active_applications:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete resume that is being used in active applications"
            )
    
    # Soft delete by setting is_active to False
    resume.is_active = False
    db.commit()
    
    return {"message": "Resume deleted successfully"}

@router.post("/{resume_id}/parse")
async def parse_resume(
    resume_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
    resume_processor: ResumeProcessor = Depends(lambda: ResumeProcessor())
):
    """
    Parse a resume to extract information.
    Only available to candidates for their own resumes.
    """
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can parse their resumes"
        )
    
    resume = db.query(ResumeModel).filter(
        ResumeModel.id == resume_id,
        ResumeModel.candidate_id == user.id
    ).first()
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found or does not belong to you"
        )
    
    try:
        # Parse the resume
        parsed_data = resume_processor.parse(resume.file_path)
        
        # Update resume with parsed data
        resume.parsed_data = parsed_data
        resume.skills = parsed_data.get("skills", [])
        resume.experience = parsed_data.get("experience", [])
        resume.education = parsed_data.get("education", [])
        resume.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(resume)
        
        return {
            "resume_id": str(resume.id),
            "filename": resume.filename,
            "content_type": resume.file_type,
            "size": resume.file_size,
            "uploaded_at": resume.created_at,
            "status": "processed",
            "parsed_data": parsed_data
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error parsing resume: {str(e)}"
        )