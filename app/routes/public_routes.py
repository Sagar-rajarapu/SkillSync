from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Request, Header
from typing import Optional, Dict, Any
from app.models.schemas import ResumeUploadResponse
from app.services.resume_processor import ResumeProcessor
import os
import shutil
from datetime import datetime
from pathlib import Path
import json

router = APIRouter(prefix="/public", tags=["Public"])

@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok", "message": "API is running"}

@router.post("/resume-extract", response_model=ResumeUploadResponse)
async def extract_resume_text(
    file: UploadFile = File(...),
    resume_processor: ResumeProcessor = Depends(lambda: ResumeProcessor())
):
    """
    Extract text from a resume without requiring authentication.
    The file is not stored permanently, just processed for text extraction.
    """
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file uploaded"
        )
    
    # Create temp directory if it doesn't exist
    temp_dir = Path("temp_uploads/public")
    temp_dir.mkdir(parents=True, exist_ok=True)
    
    # Generate a temporary filename
    timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    file_extension = os.path.splitext(file.filename)[1]
    temp_filename = f"temp_{timestamp}{file_extension}"
    temp_path = f"temp_uploads/public/{temp_filename}"
    
    try:
        # Save the file temporarily
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Process the resume
        try:
            result = await resume_processor.extract_text(file)
            parsed_data = resume_processor.parse_resume(result)
            
            return {
                "resume_id": None,  # No permanent ID since we're not storing it
                "filename": file.filename,
                "content_type": file.content_type,
                "size": os.path.getsize(temp_path),
                "uploaded_at": datetime.utcnow(),
                "status": "processed",
                "parsed_data": parsed_data,
                "extracted_text": result
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error processing resume: {str(e)}"
            )
    finally:
        # Clean up the temp file
        try:
            if os.path.exists(temp_path):
                os.remove(temp_path)
        except Exception:
            pass  # Ignore cleanup errors 

@router.post("/resume-extract-chunk")
async def extract_resume_text_chunk(
    chunk: UploadFile = File(...),
    chunk_index: int = Form(...),
    total_chunks: int = Form(...),
    file_id: str = Form(...),
    filename: str = Form(...),
    resume_processor: ResumeProcessor = Depends(lambda: ResumeProcessor())
):
    """
    Handle a chunk of a resume upload for large files without authentication.
    This endpoint is for public use.
    """
    try:
        # Create directories if they don't exist
        temp_dir = Path(f"temp_uploads/public/{file_id}")
        temp_dir.mkdir(parents=True, exist_ok=True)
        
        # Save the chunk
        chunk_path = f"temp_uploads/public/{file_id}/chunk_{chunk_index}"
        with open(chunk_path, "wb") as buffer:
            shutil.copyfileobj(chunk.file, buffer)
        
        # Check if all chunks have been uploaded
        if chunk_index == total_chunks - 1:
            # Combine chunks
            temp_path = f"temp_uploads/public/{file_id}/temp_{filename}"
            with open(temp_path, "wb") as output_file:
                for i in range(total_chunks):
                    chunk_path = f"temp_uploads/public/{file_id}/chunk_{i}"
                    if not os.path.exists(chunk_path):
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail=f"Missing chunk {i} for upload"
                        )
                    with open(chunk_path, "rb") as chunk_file:
                        output_file.write(chunk_file.read())
            
            return {
                "status": "complete",
                "message": "Chunks received and combined",
                "file_id": file_id,
                "temp_path": temp_path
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

@router.get("/hello")
async def hello_world():
    """Test endpoint to verify public routes are working"""
    return {"message": "Hello from public API"} 

@router.post("/verify-supabase-token")
async def verify_supabase_token(
    request: Request,
    authorization: Optional[str] = Header(None)
):
    """
    Test endpoint to verify Supabase JWT tokens.
    This endpoint helps diagnose authentication issues between frontend and backend.
    """
    try:
        # Extract token from Authorization header
        token = None
        if authorization:
            if authorization.startswith("Bearer "):
                token = authorization.replace("Bearer ", "")
        
        # Extract token from request body if not in header
        if not token:
            try:
                body = await request.json()
                token = body.get("token")
            except:
                pass
        
        # Check if we have a token
        if not token:
            return {
                "status": "error",
                "authenticated": False,
                "message": "No token provided in Authorization header or request body"
            }
        
        # Return token info (in production, you'd verify the token)
        # This is just for testing the connection between frontend and backend
        return {
            "status": "success",
            "authenticated": True,
            "token_received": True,
            "token_length": len(token),
            "token_prefix": token[:10] + "..." if len(token) > 10 else token,
            "message": "Token received. In a production environment, this would validate the JWT."
        }
    except Exception as e:
        return {
            "status": "error",
            "authenticated": False,
            "message": f"Error processing token: {str(e)}"
        } 