import logging
import time
import json
from fastapi import Request, Response
from typing import Callable, Optional, Dict, Any
from datetime import datetime
import uuid
import traceback
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from app.core.config import settings

# Configure logger
logger = logging.getLogger(__name__)

class SecurityAwareJSONEncoder(json.JSONEncoder):
    """Custom JSON encoder that handles sensitive data redaction"""
    SENSITIVE_FIELDS = {
        'password', 'token', 'secret', 'key', 'auth',
        'credential', 'credit_card', 'ssn', 'social_security',
        'authorization', 'api_key', 'apikey', 'access_token',
        'refresh_token'
    }

    def default(self, obj: Any) -> Any:
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)

    def encode(self, obj: Any) -> str:
        if isinstance(obj, dict):
            obj = self._redact_sensitive_data(obj)
        return super().encode(obj)

    def _redact_sensitive_data(self, data: Dict) -> Dict:
        """Redact sensitive information from dictionary"""
        cleaned = {}
        for key, value in data.items():
            key_lower = key.lower()
            if any(sensitive in key_lower for sensitive in self.SENSITIVE_FIELDS):
                cleaned[key] = "[REDACTED]"
            elif isinstance(value, dict):
                cleaned[key] = self._redact_sensitive_data(value)
            elif isinstance(value, list):
                cleaned[key] = [
                    self._redact_sensitive_data(item) if isinstance(item, dict) else item
                    for item in value
                ]
            else:
                cleaned[key] = value
        return cleaned

class RequestMetrics:
    """Track request metrics for monitoring"""
    def __init__(self):
        self.start_time: float = time.time()
        self.request_id: str = str(uuid.uuid4())
        self.method: Optional[str] = None
        self.path: Optional[str] = None
        self.status_code: Optional[int] = None
        self.client_ip: Optional[str] = None
        self.user_agent: Optional[str] = None
        self.process_time: Optional[float] = None
        self.error: Optional[Exception] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert metrics to dictionary for logging"""
        return {
            "request_id": self.request_id,
            "timestamp": datetime.utcnow().isoformat(),
            "method": self.method,
            "path": self.path,
            "status_code": self.status_code,
            "client_ip": self.client_ip,
            "user_agent": self.user_agent,
            "process_time_ms": round(self.process_time * 1000, 2) if self.process_time else None,
            "error": str(self.error) if self.error else None
        }

class LoggingMiddleware(BaseHTTPMiddleware):
    """Enhanced middleware for detailed request logging with security and metrics"""
    
    def __init__(self, app: ASGIApp) -> None:
        super().__init__(app)
        self.app = app
        self.json_encoder = SecurityAwareJSONEncoder()
        self.skip_paths = {"/health", "/metrics", "/favicon.ico"}
        self.max_body_size = 10000  # Maximum body size to log

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip logging for certain paths
        if request.url.path in self.skip_paths:
            return await call_next(request)

        metrics = RequestMetrics()
        metrics.method = request.method
        metrics.path = request.url.path
        metrics.client_ip = request.client.host if request.client else "unknown"
        metrics.user_agent = request.headers.get("user-agent")

        # Store request ID in state for access in route handlers
        request.state.request_id = metrics.request_id
        
        # Log request details
        await self._log_request(request, metrics)
        
        try:
            # Process request
            response = await call_next(request)
            
            # Update metrics
            metrics.status_code = response.status_code
            metrics.process_time = time.time() - metrics.start_time
            
            # Add response headers
            response.headers["X-Request-ID"] = metrics.request_id
            response.headers["X-Process-Time"] = f"{metrics.process_time:.4f}"
            
            # Log response
            await self._log_response(response, metrics)
            
            return response
            
        except Exception as e:
            # Handle and log errors
            metrics.error = e
            metrics.process_time = time.time() - metrics.start_time
            
            logger.error(
                "Request failed",
                extra={
                    **metrics.to_dict(),
                    "error_type": e.__class__.__name__,
                    "traceback": traceback.format_exc()
                }
            )
            raise

    async def _log_request(self, request: Request, metrics: RequestMetrics) -> None:
        """Log request details with security considerations"""
        log_data = {
            **metrics.to_dict(),
            "headers": self._clean_headers(dict(request.headers))
        }

        if request.method in {"POST", "PUT", "PATCH"}:
            try:
                body = await self._get_request_body(request)
                if body:
                    log_data["body"] = body
            except Exception as e:
                logger.warning(f"Failed to log request body: {str(e)}")

        logger.info("Request received", extra=log_data)

    async def _log_response(self, response: Response, metrics: RequestMetrics) -> None:
        """Log response details"""
        log_data = {
            **metrics.to_dict(),
            "headers": self._clean_headers(dict(response.headers))
        }

        log_level = logging.WARNING if metrics.status_code >= 400 else logging.INFO
        logger.log(log_level, "Response sent", extra=log_data)

    def _clean_headers(self, headers: Dict[str, str]) -> Dict[str, str]:
        """Clean sensitive information from headers"""
        sensitive_headers = {'authorization', 'cookie', 'x-api-key'}
        return {
            k: '[REDACTED]' if k.lower() in sensitive_headers else v
            for k, v in headers.items()
        }

    async def _get_request_body(self, request: Request) -> Optional[Dict[str, Any]]:
        """Get and clean request body for logging"""
        try:
            body_bytes = await request.body()
            if len(body_bytes) > self.max_body_size:
                return {"message": f"Body too large to log ({len(body_bytes)} bytes)"}

            body = body_bytes.decode()
            try:
                # Parse and clean JSON
                json_body = json.loads(body)
                return json.loads(self.json_encoder.encode(json_body))
            except json.JSONDecodeError:
                # If not JSON, return truncated string
                return {"raw": body[:self.max_body_size] + "..." if len(body) > self.max_body_size else body}
        except Exception:
            return None
