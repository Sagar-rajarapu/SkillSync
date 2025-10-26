from fastapi import Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from typing import Union, Dict, Any
import logging
import traceback
from datetime import datetime

logger = logging.getLogger(__name__)

class BaseCustomException(Exception):
    def __init__(self, 
                 message: str, 
                 code: str = None, 
                 status_code: int = 400, 
                 details: Dict[str, Any] = None):
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}
        self.timestamp = datetime.utcnow().isoformat()
        super().__init__(message)

class ValidationError(BaseCustomException):
    def __init__(self, message: str, details: Dict[str, Any] = None):
        super().__init__(
            message=message,
            code="VALIDATION_ERROR",
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details=details
        )

class AuthenticationError(BaseCustomException):
    def __init__(self, message: str = "Authentication failed", details: Dict[str, Any] = None):
        super().__init__(
            message=message,
            code="AUTH_ERROR",
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details
        )

class AuthorizationError(BaseCustomException):
    def __init__(self, message: str = "Permission denied", details: Dict[str, Any] = None):
        super().__init__(
            message=message,
            code="FORBIDDEN",
            status_code=status.HTTP_403_FORBIDDEN,
            details=details
        )

class NotFoundError(BaseCustomException):
    def __init__(self, message: str = "Resource not found", details: Dict[str, Any] = None):
        super().__init__(
            message=message,
            code="NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
            details=details
        )

class RateLimitError(BaseCustomException):
    def __init__(self, message: str = "Rate limit exceeded", retry_after: int = 60):
        super().__init__(
            message=message,
            code="RATE_LIMIT",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            details={"retry_after": retry_after}
        )

class FileProcessingError(BaseCustomException):
    def __init__(self, message: str = "File processing failed", details: Dict[str, Any] = None):
        super().__init__(
            message=message,
            code="FILE_PROCESSING_ERROR",
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details=details
        )

async def error_handler(request: Request, call_next):
    try:
        return await call_next(request)
    except BaseCustomException as e:
        logger.error(
            f"Custom error: {str(e)}", 
            extra={
                "path": request.url.path,
                "method": request.method,
                "code": e.code,
                "details": e.details
            },
            exc_info=True
        )
        return JSONResponse(
            status_code=e.status_code,
            content={
                "error": {
                    "code": e.code,
                    "message": e.message,
                    "details": e.details,
                },
                "timestamp": e.timestamp,
                "path": request.url.path
            }
        )
    except SQLAlchemyError as e:
        logger.error(
            f"Database error: {str(e)}",
            extra={"path": request.url.path, "method": request.method},
            exc_info=True
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "code": "DB_ERROR",
                    "message": "Database error occurred",
                    "details": {"info": str(e)}
                },
                "timestamp": datetime.utcnow().isoformat(),
                "path": request.url.path
            }
        )
    except Exception as e:
        logger.error(
            f"Unexpected error: {str(e)}",
            extra={
                "path": request.url.path,
                "method": request.method,
                "traceback": traceback.format_exc()
            },
            exc_info=True
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected error occurred",
                    "details": {"info": str(e)}
                },
                "timestamp": datetime.utcnow().isoformat(),
                "path": request.url.path
            }
        )

async def handle_validation_error(request: Request, exc: Union[ValidationError, Exception]) -> JSONResponse:
    """Handle validation errors from pydantic and custom validation"""
    if isinstance(exc, ValidationError):
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": exc.message,
                    "details": exc.details
                }
            }
        )
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": {
                "code": "VALIDATION_ERROR",
                "message": str(exc),
                "details": {}
            }
        }
    )

async def handle_not_found(request: Request, exc: NotFoundError) -> JSONResponse:
    """Handle 404 not found errors"""
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content={
            "error": {
                "code": "NOT_FOUND",
                "message": exc.message,
                "details": exc.details
            }
        }
    )

async def handle_rate_limit(request: Request, exc: RateLimitError) -> JSONResponse:
    """Handle rate limit exceeded errors"""
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={
            "error": {
                "code": "RATE_LIMIT",
                "message": exc.message,
                "details": {"retry_after": exc.details.get("retry_after", 60)}
            }
        }
    )

async def handle_file_processing_error(request: Request, exc: FileProcessingError) -> JSONResponse:
    """Handle file processing errors"""
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": {
                "code": "FILE_PROCESSING_ERROR",
                "message": exc.message,
                "details": exc.details
            }
        }
    )