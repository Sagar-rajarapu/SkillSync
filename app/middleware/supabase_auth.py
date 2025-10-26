import os
import time
from datetime import datetime
import redis
import jwt
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import serialization, hashes
from fastapi import Depends, HTTPException, status, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, Dict, Any
import httpx
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

# Security scheme for JWT
security = HTTPBearer()

class SupabaseUser(BaseModel):
    """User model based on Supabase JWT claims"""
    id: str
    email: str
    role: Optional[str] = "candidate"
    name: Optional[str] = None
    avatar: Optional[str] = None
    created_at: Optional[str] = None
    last_login: Optional[str] = None
    is_active: bool = True
    
    @classmethod
    def from_jwt_claims(cls, claims: dict):
        """Create a user from JWT claims"""
        user_metadata = claims.get("user_metadata", {})
        app_metadata = claims.get("app_metadata", {})
        
        return cls(
            id=claims.get("sub", ""),
            email=claims.get("email", ""),
            role=app_metadata.get("role", "candidate"),
            name=user_metadata.get("name", ""),
            avatar=user_metadata.get("avatar_url"),
            created_at=claims.get("created_at"),
            last_login=claims.get("last_sign_in_at"),
            is_active=not claims.get("banned", False)
        )

class JWKSCache:
    def __init__(self):
        self.cache_key = "supabase_jwks"
        self.cache_ttl = 3600  # 1 hour
        self.in_memory_cache = {}  # Fallback cache
        self.redis_client = None
        
        # Try to initialize Redis, fallback to in-memory cache
        try:
            if settings.REDIS_ENABLED:
                self.redis_client = redis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True,
                    socket_timeout=2
                )
                # Test connection
                self.redis_client.ping()
                logger.info("Redis connection successful for JWKS caching")
            else:
                logger.info("Redis disabled, using in-memory cache")
        except Exception as e:
            logger.warning(f"Redis connection failed, using in-memory cache: {str(e)}")
            self.redis_client = None

    async def get_jwks(self, supabase_url: str) -> dict:
        """Get JWKS from cache or fetch from Supabase"""
        try:
            # Try Redis cache first
            if self.redis_client:
                try:
                    cached_jwks = self.redis_client.get(self.cache_key)
                    if cached_jwks:
                        return eval(cached_jwks)
                except Exception as redis_err:
                    logger.warning(f"Redis read failed, using in-memory cache: {str(redis_err)}")
            
            # Try in-memory cache
            if self.cache_key in self.in_memory_cache:
                cache_entry = self.in_memory_cache[self.cache_key]
                if time.time() < cache_entry['expires_at']:
                    return cache_entry['data']
                else:
                    # Cache expired, remove it
                    del self.in_memory_cache[self.cache_key]

            # Fetch from Supabase
            jwks_url = f"{supabase_url}/auth/v1/jwks"
            async with httpx.AsyncClient() as client:
                response = await client.get(jwks_url)
                response.raise_for_status()
                jwks = response.json()

            # Cache the result
            if self.redis_client:
                try:
                    self.redis_client.setex(self.cache_key, self.cache_ttl, str(jwks))
                except Exception as redis_err:
                    logger.warning(f"Redis write failed: {str(redis_err)}")
            
            # Also cache in memory
            self.in_memory_cache[self.cache_key] = {
                'data': jwks,
                'expires_at': time.time() + self.cache_ttl
            }
            
            return jwks

        except Exception as e:
            logger.error(f"Error fetching JWKS: {str(e)}")
            raise

class TokenBlacklist:
    def __init__(self):
        self.prefix = "token_blacklist:"
        self.in_memory_blacklist = {}  # Fallback blacklist
        self.redis_client = None
        
        # Try to initialize Redis, fallback to in-memory
        try:
            if settings.REDIS_ENABLED:
                self.redis_client = redis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True
                )
                # Test connection
                self.redis_client.ping()
                logger.info("Redis connection successful for token blacklist")
            else:
                logger.info("Redis disabled, using in-memory blacklist")
        except Exception as e:
            logger.warning(f"Redis connection failed, using in-memory blacklist: {str(e)}")
            self.redis_client = None

    def is_blacklisted(self, token: str) -> bool:
        """Check if token is blacklisted"""
        key = f"{self.prefix}{token}"
        
        # Try Redis first
        if self.redis_client:
            try:
                result = self.redis_client.get(key)
                if result:
                    return True
            except Exception:
                pass
        
        # Check in-memory blacklist
        if token in self.in_memory_blacklist:
            expires_at = self.in_memory_blacklist[token]
            if time.time() < expires_at:
                return True
            else:
                # Expired, remove it
                del self.in_memory_blacklist[token]
        
        return False

    def blacklist_token(self, token: str, expires_in: int):
        """Add token to blacklist"""
        key = f"{self.prefix}{token}"
        expires_at = time.time() + expires_in
        
        # Try Redis first
        if self.redis_client:
            try:
                self.redis_client.setex(key, expires_in, "1")
            except Exception:
                pass
        
        # Also blacklist in memory
        self.in_memory_blacklist[token] = expires_at

# Global instances
jwks_cache = JWKSCache()
token_blacklist = TokenBlacklist()

async def verify_token(token: str, public_key: Dict[str, Any]) -> dict:
    """Verify JWT token signature and claims"""
    try:
        # Verify token is not blacklisted
        if token_blacklist.is_blacklisted(token):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been revoked"
            )

        # Decode and verify token
        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            audience="authenticated"
        )

        # Verify token expiration
        if payload.get("exp", 0) < time.time():
            raise jwt.ExpiredSignatureError()

        return payload

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {str(e)}"
        )

async def get_authenticated_user(
    request: Request,
    response: Response,
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> SupabaseUser:
    """Validate JWT token from Supabase and extract user information"""
    token = credentials.credentials
    
    supabase_url = os.environ.get("SUPABASE_URL", "")
    if not supabase_url:
        # Supabase is required for authentication
        logger.error("Supabase not configured - authentication requires SUPABASE_URL")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication service not configured. Please set SUPABASE_URL environment variable."
        )
    
    try:
        # Get JWKS from cache or Supabase
        jwks = await jwks_cache.get_jwks(supabase_url)
        
        # Find matching key
        token_headers = jwt.get_unverified_header(token)
        key_id = token_headers.get("kid")
        
        public_key = None
        for key in jwks.get("keys", []):
            if key.get("kid") == key_id:
                public_key = key
                break
                
        if not public_key:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="No matching key found"
            )

        # Verify token and get payload
        payload = await verify_token(token, public_key)
        
        # Create user from verified payload
        user = SupabaseUser.from_jwt_claims(payload)
        
        # Check if user is active
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive"
            )
        
        # Add token expiry to response headers
        exp = payload.get("exp")
        if exp:
            max_age = max(0, int(exp - time.time()))
            response.headers["X-Token-Expires-In"] = str(max_age)
        
        return user
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Authentication error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred during authentication"
        )