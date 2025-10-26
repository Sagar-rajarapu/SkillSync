"""
Storage service for handling file uploads to local storage or Supabase Storage
"""
import os
import logging
from pathlib import Path
from typing import Optional, Tuple
from app.core.config import settings

logger = logging.getLogger(__name__)

try:
    from supabase import create_client, Client
    supabase_client: Optional[Client] = None
    
    # Initialize Supabase client if configured
    supabase_url = os.environ.get("SUPABASE_URL", "")
    supabase_service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    
    if supabase_url and supabase_service_key:
        supabase_client = create_client(supabase_url, supabase_service_key)
        logger.info("Supabase Storage client initialized")
    else:
        logger.info("Supabase not configured, using local storage")
except ImportError:
    logger.info("Supabase library not available, using local storage only")

class StorageService:
    """Handle file storage operations - Supabase Storage only"""
    
    def __init__(self):
        # Force Supabase Storage usage
        if supabase_client is None:
            logger.warning("Supabase Storage not configured - please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")
        self.use_supabase = supabase_client is not None
        self.bucket_name = "resumes"
    
    async def upload_file(
        self,
        file_content: bytes,
        filename: str,
        content_type: str,
        user_id: str
    ) -> Tuple[str, str]:
        """
        Upload a file to storage (Supabase or local)
        
        Returns:
            Tuple of (storage_path, storage_url)
        """
        if self.use_supabase:
            return await self._upload_to_supabase(file_content, filename, content_type, user_id)
        else:
            return await self._upload_to_local(file_content, filename, user_id)
    
    async def _upload_to_supabase(
        self,
        file_content: bytes,
        filename: str,
        content_type: str,
        user_id: str
    ) -> Tuple[str, str]:
        """Upload file to Supabase Storage"""
        try:
            # Generate unique storage path
            from datetime import datetime
            timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
            storage_path = f"{user_id}/{timestamp}_{filename}"
            
            # Upload to Supabase Storage
            response = supabase_client.storage.from_(self.bucket_name).upload(
                storage_path,
                file_content,
                file_options={"content-type": content_type}
            )
            
            # Get public URL
            url_response = supabase_client.storage.from_(self.bucket_name).get_public_url(storage_path)
            storage_url = url_response
            
            logger.info(f"File uploaded to Supabase Storage: {storage_path}")
            return storage_path, storage_url
            
        except Exception as e:
            logger.error(f"Error uploading to Supabase Storage: {str(e)}")
            raise
    
    async def _upload_to_local(
        self,
        file_content: bytes,
        filename: str,
        user_id: str
    ) -> Tuple[str, str]:
        """Upload file to local filesystem"""
        # Create upload directory
        upload_dir = Path("data/resumes")
        upload_dir.mkdir(parents=True, exist_ok=True)
        
        # Generate unique filename
        from datetime import datetime
        timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
        file_extension = Path(filename).suffix
        unique_filename = f"{user_id}_{timestamp}{file_extension}"
        
        # Save file
        file_path = upload_dir / unique_filename
        file_path.write_bytes(file_content)
        
        # Return relative path for storage, absolute path for URL
        relative_path = str(file_path.relative_to(upload_dir))
        absolute_path = str(file_path.absolute())
        
        logger.info(f"File uploaded to local storage: {absolute_path}")
        return relative_path, absolute_path
    
    async def delete_file(self, storage_path: str) -> bool:
        """Delete a file from storage"""
        if self.use_supabase:
            try:
                supabase_client.storage.from_(self.bucket_name).remove([storage_path])
                return True
            except Exception as e:
                logger.error(f"Error deleting from Supabase Storage: {str(e)}")
                return False
        else:
            try:
                file_path = Path(storage_path)
                if file_path.exists():
                    file_path.unlink()
                    return True
                return False
            except Exception as e:
                logger.error(f"Error deleting local file: {str(e)}")
                return False
    
    async def get_file_url(self, storage_path: str) -> str:
        """Get public URL for a file"""
        if self.use_supabase:
            try:
                response = supabase_client.storage.from_(self.bucket_name).get_public_url(storage_path)
                return response
            except Exception as e:
                logger.error(f"Error getting Supabase URL: {str(e)}")
                return ""
        else:
            # Return relative path for local storage
            return storage_path

# Global storage service instance
storage_service = StorageService()

