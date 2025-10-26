from fastapi import Request, Response
from fastapi.responses import JSONResponse
from typing import Dict, Tuple, Optional, Any, Callable
import time
import redis
import hashlib
from datetime import datetime, timedelta
import logging
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.types import ASGIApp
from app.middleware.error_handler import RateLimitError
from app.core.config import settings
from app.core.redis_manager import redis_manager
from threading import Lock
from collections import defaultdict
import asyncio
from fastapi import HTTPException, status
from starlette.middleware.base import RequestResponseEndpoint
from starlette.types import ASGIApp, Receive, Scope, Send, Message
from starlette.middleware.base import RequestResponseEndpoint

logger = logging.getLogger(__name__)

# Rate limit exception for cleaner error handling
class RateLimitError(HTTPException):
    def __init__(self, detail: str = "Rate limit exceeded", retry_after: int = 60):
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=detail,
            headers={"Retry-After": str(retry_after)}
        )


# Class-based rate limiter using in-memory storage (for smaller deployments)
class InMemoryRateLimiter:
    """Rate limiter implementation using in-memory storage"""
    
    def __init__(self, window_size: int = 60, max_requests: int = 100):
        self.window_size = window_size  # Window size in seconds
        self.max_requests = max_requests  # Maximum requests per window
        self.requests: Dict[str, Dict[float, int]] = {}  # {key: {timestamp: count}}
        
    async def is_rate_limited(self, key: str) -> Tuple[bool, int, int]:
        """Check if a key is rate limited
        
        Returns:
            Tuple of (is_limited, current_requests, retry_after)
        """
        now = time.time()
        window_start = now - self.window_size
        
        # Initialize if key doesn't exist
        if key not in self.requests:
            self.requests[key] = {}
        
        # Clean up old timestamps
        self.requests[key] = {ts: count for ts, count in self.requests[key].items() if ts > window_start}
        
        # Count current requests in window
        current_requests = sum(self.requests[key].values())
        
        # Check if rate limited
        if current_requests >= self.max_requests:
            # Calculate retry-after in seconds
            oldest_ts = min(self.requests[key].keys()) if self.requests[key] else now
            retry_after = max(1, int(oldest_ts + self.window_size - now))
            return True, current_requests, retry_after
        
        # Increment request count
        self.requests[key][now] = self.requests[key].get(now, 0) + 1
        
        return False, current_requests + 1, 0


# Redis-based rate limiter for production environments
class RedisRateLimiter:
    """Rate limiter implementation using Redis for distributed deployments"""
    
    def __init__(
        self,
        redis_url: str,
        window_size: int = 60,
        max_requests: int = 100,
    ):
        self.redis_client = redis.from_url(redis_url)
        self.window_size = window_size
        self.max_requests = max_requests
        
    async def is_rate_limited(self, key: str) -> Tuple[bool, int, int]:
        """Check if a key is rate limited using Redis sliding window
        
        Returns:
            Tuple of (is_limited, current_requests, retry_after)
        """
        now = time.time()
        redis_key = f"ratelimit:{key}"
        
        try:
            # Use Redis pipeline for atomic operations
            pipe = self.redis_client.pipeline()
            
            # Remove counts older than the window
            pipe.zremrangebyscore(redis_key, 0, now - self.window_size)
            
            # Count requests in current window
            pipe.zcard(redis_key)
            
            # Add current request with timestamp as score
            pipe.zadd(redis_key, {str(now): now})
            
            # Set expiration on the key to auto-cleanup
            pipe.expire(redis_key, self.window_size)
            
            # Execute all commands
            _, current_requests, _, _ = pipe.execute()
            
            # Check if over limit
            if current_requests >= self.max_requests:
                # Get oldest timestamp in window to calculate retry_after
                oldest = self.redis_client.zrange(redis_key, 0, 0, withscores=True)
                retry_after = max(1, int(oldest[0][1] + self.window_size - now)) if oldest else self.window_size
                return True, current_requests, retry_after
                
            return False, current_requests, 0
            
        except redis.RedisError as e:
            # Log error but don't block the request if Redis fails
            logger.error(f"Redis rate limiting error: {str(e)}")
            return False, 0, 0


# Choose the appropriate rate limiter based on configuration
def get_rate_limiter():
    """Factory function to get the appropriate rate limiter implementation"""
    if hasattr(settings, "REDIS_URL") and settings.REDIS_URL and settings.REDIS_ENABLED:
        try:
            logger.info("Attempting to use Redis rate limiter")
            limiter = RedisRateLimiter(
                redis_url=settings.REDIS_URL,
                window_size=settings.RATE_LIMIT_WINDOW,
                max_requests=settings.RATE_LIMIT_MAX
            )
            # Test Redis connection
            limiter.redis_client.ping()
            logger.info("Redis rate limiter initialized successfully")
            return limiter
        except Exception as e:
            logger.warning(f"Redis unavailable ({str(e)}), falling back to in-memory rate limiter")
            return InMemoryRateLimiter(
                window_size=settings.RATE_LIMIT_WINDOW,
                max_requests=settings.RATE_LIMIT_MAX
            )
    else:
        logger.info("Using in-memory rate limiter (Redis not configured)")
        return InMemoryRateLimiter(
            window_size=settings.RATE_LIMIT_WINDOW,
            max_requests=settings.RATE_LIMIT_MAX
        )


# Global rate limiter instance
rate_limiter = get_rate_limiter()


# ASGI middleware for rate limiting
class RateLimitMiddleware(BaseHTTPMiddleware):
    """Middleware for rate limiting requests"""
    
    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        # Skip rate limiting for certain paths
        if self._should_skip(request):
            return await call_next(request)
        
        # Create a rate limit key based on client IP and path
        key = self._get_rate_limit_key(request)
        
        # Check if request is rate limited
        is_limited, current_requests, retry_after = await rate_limiter.is_rate_limited(key)
        
        if is_limited:
            logger.warning(
                f"Rate limit exceeded: {current_requests} requests for key {key}"
            )
            return Response(
                content={"detail": "Rate limit exceeded. Try again later."},
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                headers={"Retry-After": str(retry_after)}
            )
            
        # Add rate limit headers to response
        response = await call_next(request)
        
        response.headers["X-RateLimit-Limit"] = str(settings.RATE_LIMIT_MAX)
        response.headers["X-RateLimit-Remaining"] = str(max(0, settings.RATE_LIMIT_MAX - current_requests))
        response.headers["X-RateLimit-Reset"] = str(int(time.time() + retry_after))
        
        return response
    
    def _should_skip(self, request: Request) -> bool:
        """Determine if rate limiting should be skipped for this request"""
        # Skip static files and health checks
        if request.url.path.startswith(("/static/", "/assets/", "/health", "/metrics")):
            return True
            
        # Skip internal admin paths if from trusted IPs
        trusted_ips = getattr(settings, "TRUSTED_IPS", [])
        if (
            request.url.path.startswith("/admin/")
            and request.client.host in trusted_ips
        ):
            return True
            
        return False
    
    def _get_rate_limit_key(self, request: Request) -> str:
        """Generate a key for rate limiting based on request attributes"""
        # For most APIs, limit by IP and path
        ip = request.client.host
        path = request.url.path
        
        # For auth endpoints, use a stricter limit per IP only
        if path.startswith(("/api/v1/auth/login", "/api/v1/auth/register")):
            return f"auth:{ip}"
        
        # Group similar API endpoints
        if path.startswith("/api/v1/"):
            # Extract the general API category (e.g., /api/v1/users/123 -> users)
            parts = path.split("/")
            if len(parts) >= 4:
                return f"api:{ip}:{parts[3]}"
        
        # Default: limit by IP and full path
        return f"{ip}:{path}"


# Function-based rate limiter for specific endpoints
async def rate_limiter_dependency(request: Request, limit_key: Optional[str] = None):
    """Dependency for rate limiting specific endpoints"""
    
    # Use custom key if provided, otherwise fallback to IP
    key = limit_key or f"endpoint:{request.client.host}:{request.url.path}"
    
    is_limited, _, retry_after = await rate_limiter.is_rate_limited(key)
    
    if is_limited:
        raise RateLimitError(retry_after=retry_after)
    
    return True


# Decorator for rate-limited routes (lower limits than global)
def rate_limited(
    window_size: int = 10, 
    max_requests: int = 5, 
    key_func: Optional[Callable[[Request], str]] = None
):
    """Decorator for endpoints with custom rate limits"""
    
    # Create a specific rate limiter for this route
    route_limiter = InMemoryRateLimiter(window_size, max_requests)
    
    async def dependency(request: Request):
        # Generate key using the provided function or default to IP + path
        key = key_func(request) if key_func else f"{request.client.host}:{request.url.path}"
        is_limited, _, retry_after = await route_limiter.is_rate_limited(key)
        
        if is_limited:
            raise RateLimitError(retry_after=retry_after)
        
        return True
    
    return dependency
