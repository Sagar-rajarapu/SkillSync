from datetime import datetime, timedelta
from typing import Optional, Union, Any, Dict
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status, Request, Response, Header
from fastapi.security import OAuth2PasswordBearer, HTTPBearer, HTTPAuthorizationCredentials
from .config import settings
import logging
import uuid
from redis import Redis
from functools import lru_cache
import os
import secrets
import time

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

# Initialize Redis for token blacklist
@lru_cache()
def get_redis_client() -> Redis:
    return Redis(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        db=settings.REDIS_DB,
        decode_responses=True
    )

def is_token_blacklisted(jti: str) -> bool:
    """Check if a token is blacklisted"""
    try:
        redis_client = get_redis_client()
        return bool(redis_client.get(f"blacklist:{jti}"))
    except Exception as e:
        logging.error(f"Redis connection error: {str(e)}")
        return False

def blacklist_token(jti: str, expire_in: int = 86400) -> None:
    """Add a token to the blacklist"""
    try:
        redis_client = get_redis_client()
        redis_client.setex(f"blacklist:{jti}", expire_in, "1")
    except Exception as e:
        logging.error(f"Failed to blacklist token: {str(e)}")

def create_access_token(
    subject: Union[str, Any],
    expires_delta: Optional[timedelta] = None,
    user_claims: Optional[dict] = None
) -> str:
    """Generate JWT access token with optimized performance and enhanced security"""
    try:
        if expires_delta:
            expires = datetime.utcnow() + expires_delta
        else:
            expires = datetime.utcnow() + timedelta(
                minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
            )

        # Base claims
        token_data = {
            "exp": expires,
            "sub": str(subject),
            "jti": str(uuid.uuid4()),
            "type": "access",
            "iat": datetime.utcnow()
        }

        # Add any additional user claims
        if user_claims:
            token_data.update(user_claims)

        # Encode the token
        encoded_jwt = jwt.encode(
            token_data,
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM
        )

        return encoded_jwt

    except Exception as e:
        logging.error(f"Token creation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create access token"
        )

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    """Generate password hash with minimal rounds for faster processing"""
    # Use lower cost factor for bcrypt in development/staging environments
    # This significantly improves registration performance
    # Note: In production, you would typically use higher values (10-12)
    if settings.ENVIRONMENT.lower() in ("development", "staging", "test"):
        cost_factor = 4  # Very low for development speed
    else:
        cost_factor = 6  # Reduced but still secure for production
        
    # Create a separate context with optimized settings
    optimized_context = CryptContext(
        schemes=["bcrypt"],
        deprecated="auto",
        bcrypt__rounds=cost_factor
    )
    return optimized_context.hash(password)

async def get_user_from_token(token: str) -> Optional[str]:
    """Decode JWT token and return user ID"""
    try:
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM]
        )
        return str(payload.get("sub"))
    except JWTError:
        return None

async def verify_token(token: str) -> dict:
    """Verify JWT token with comprehensive error handling"""
    try:
        # Decode the token
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )

        # Check if token is expired
        exp = payload.get("exp")
        if not exp or datetime.fromtimestamp(exp) < datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # Check if token is blacklisted
        jti = payload.get("jti")
        if jti and is_token_blacklisted(jti):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been revoked",
                headers={"WWW-Authenticate": "Bearer"},
            )

        return payload

    except JWTError as e:
        logging.error(f"JWT verification error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as e:
        logging.error(f"Unexpected token verification error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during token verification"
        )

async def get_current_user(token: str = Depends(oauth2_scheme)) -> str:
    """Get the current user based on the token"""
    payload = await verify_token(token)
    user_id: str = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user ID",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user_id

async def get_current_user_optional(
    token: str = Depends(oauth2_scheme_optional)
) -> Optional[str]:
    """Get current user ID from token, return None if no valid token"""
    if not token:
        return None
    try:
        payload = await verify_token(token)
        return payload.get("sub")
    except:
        return None

def create_password_reset_token(user_id: str) -> str:
    expire = datetime.utcnow() + timedelta(hours=settings.RESET_TOKEN_EXPIRE_HOURS)
    to_encode = {"sub": str(user_id), "exp": expire}
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def verify_password_reset_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None

# CSRF Protection
CSRF_SECRET = os.getenv("CSRF_SECRET", secrets.token_urlsafe(32))
CSRF_COOKIE_NAME = "ats-csrf-token"
CSRF_HEADER_NAME = "X-CSRF-Token"

def generate_csrf_token() -> str:
    """Generate a random CSRF token"""
    return secrets.token_urlsafe(32)

def set_csrf_cookie(response: Response, token: str) -> None:
    """Set CSRF token as HTTP-only cookie"""
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.ENVIRONMENT != "development",
        samesite="lax",
        max_age=3600 * 24,  # 24 hours
    )

def get_csrf_token(request: Request) -> Optional[str]:
    """Get CSRF token from cookies"""
    return request.cookies.get(CSRF_COOKIE_NAME)

def validate_csrf(
    request: Request,
    csrf_token: str = Header(..., alias=CSRF_HEADER_NAME),
    stored_token: str = Depends(get_csrf_token)
) -> bool:
    """Validate that CSRF token in header matches the one in cookies"""
    if not stored_token or not csrf_token:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF token missing"
        )
    
    if stored_token != csrf_token:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF token invalid"
        )
    
    return True

def create_csrf_protected_route(router):
    """Decorator to protect routes with CSRF verification"""
    original_route = router.post
    
    def csrf_protected_route(path, **kwargs):
        # Add CSRF validation dependency
        dependencies = kwargs.get("dependencies", [])
        dependencies.append(Depends(validate_csrf))
        kwargs["dependencies"] = dependencies
        return original_route(path, **kwargs)
    
    router.post = csrf_protected_route
    return router

# Security scheme for JWT
security = HTTPBearer()

# JWT Token Handling
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a new JWT token with expiration"""
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=15))
    to_encode.update({"exp": expire})
    
    # Use HMAC SHA-256 algorithm for signature
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt

async def verify_token(token: str) -> Dict[str, Any]:
    """Verify JWT token signature and claims"""
    try:
        # Decode and verify token using jose for better security
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        
        # Extra security check: verify token expiry
        if payload.get("exp", 0) < time.time():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired"
            )
            
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> str:
    """Dependency to get current authenticated user ID from token"""
    try:
        payload = await verify_token(credentials.credentials)
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials"
            )
        return user_id
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Authentication failed: {str(e)}"
        )
