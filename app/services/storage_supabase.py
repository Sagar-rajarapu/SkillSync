import os
import logging
from typing import Optional, Tuple

try:
    from supabase import create_client, Client
except Exception:
    create_client = None
    Client = None


logger = logging.getLogger(__name__)


class SupabaseStorageService:
    """Simple wrapper around Supabase Storage for file uploads."""

    def __init__(self) -> None:
        self.url = os.environ.get("SUPABASE_URL", "")
        self.key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
        self.client: Optional[Client] = None
        if self.url and self.key and create_client is not None:
            try:
                self.client = create_client(self.url, self.key)
                logger.info("Supabase Storage client initialized")
            except Exception as e:
                logger.error(f"Failed to initialize Supabase client: {e}")
                self.client = None
        else:
            if not self.url or not self.key:
                logger.warning("Supabase URL or Service Role Key missing; storage disabled")
            if create_client is None:
                logger.warning("supabase python client not available; storage disabled")

    def is_available(self) -> bool:
        return self.client is not None

    def ensure_bucket(self, bucket: str = "resumes") -> bool:
        if not self.client:
            return False
        try:
            # Try to get bucket; if not exists, create it
            buckets = self.client.storage.list_buckets()
            if not any(b["name"] == bucket for b in buckets):
                self.client.storage.create_bucket(bucket, public=True)
            return True
        except Exception as e:
            logger.error(f"Error ensuring bucket '{bucket}': {e}")
            return False

    def upload_bytes(
        self,
        data: bytes,
        path: str,
        bucket: str = "resumes",
        content_type: Optional[str] = None,
    ) -> Tuple[bool, Optional[str]]:
        """Upload raw bytes to Supabase Storage. Returns (ok, public_url)."""
        if not self.client:
            return False, None
        try:
            if not self.ensure_bucket(bucket):
                return False, None
            self.client.storage.from_(bucket).upload(
                file=data,
                path=path,
                file_options={"contentType": content_type} if content_type else None,
                upsert=True,
            )
            # Build public URL
            public_url = self.client.storage.from_(bucket).get_public_url(path)
            return True, public_url
        except Exception as e:
            logger.error(f"Supabase upload failed: {e}")
            return False, None




