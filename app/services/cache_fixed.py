import json
import redis
import logging
import asyncio
from typing import Any, Dict, List, Optional, TypeVar, Type, Callable, Generic, Union
from functools import wraps
from pydantic import BaseModel
from datetime import datetime, timedelta
import inspect

from app.core.config import settings

logger = logging.getLogger(__name__)

T = TypeVar('T')

class CacheService:
    """Redis caching service for application data"""
    
    def __init__(self):
        """Initialize Redis connection"""
        try:
            self.redis = redis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_timeout=2
            )
            self.enabled = True
            logger.info("Redis cache initialized")
        except Exception as e:
            self.enabled = False
            logger.warning(f"Redis cache disabled: {str(e)}")
    
    async def get(self, key: str) -> Optional[str]:
        """Get value from cache"""
        if not self.enabled:
            return None
            
        try:
            return self.redis.get(key)
        except Exception as e:
            logger.error(f"Redis get error: {str(e)}")
            return None
    
    async def set(self, key: str, value: str, ttl: int = 3600) -> bool:
        """Set value in cache with TTL"""
        if not self.enabled:
            return False
            
        try:
            return self.redis.setex(key, ttl, value)
        except Exception as e:
            logger.error(f"Redis set error: {str(e)}")
            return False
    
    async def delete(self, key: str) -> bool:
        """Delete key from cache"""
        if not self.enabled:
            return False
            
        try:
            return bool(self.redis.delete(key))
        except Exception as e:
            logger.error(f"Redis delete error: {str(e)}")
            return False
    
    async def delete_pattern(self, pattern: str) -> bool:
        """Delete keys matching pattern"""
        if not self.enabled:
            return False
            
        try:
            keys = self.redis.keys(pattern)
            if keys:
                return bool(self.redis.delete(*keys))
            return True
        except Exception as e:
            logger.error(f"Redis delete pattern error: {str(e)}")
            return False

    async def get_json(self, key: str) -> Optional[Dict[str, Any]]:
        """Get and parse JSON from cache"""
        value = await self.get(key)
        if value:
            try:
                return json.loads(value)
            except json.JSONDecodeError:
                logger.error(f"Failed to parse cached JSON for key {key}")
                return None
        return None
    
    async def set_json(self, key: str, value: Dict[str, Any], ttl: int = 3600) -> bool:
        """Serialize and cache JSON data"""
        try:
            json_str = json.dumps(value)
            return await self.set(key, json_str, ttl)
        except Exception as e:
            logger.error(f"Failed to cache JSON data: {str(e)}")
            return False
            
    async def get_model(self, key: str, model_class: Type[T]) -> Optional[T]:
        """Get and deserialize model from cache"""
        data = await self.get_json(key)
        if data:
            try:
                return model_class(**data)
            except Exception as e:
                logger.error(f"Failed to deserialize model from cache: {str(e)}")
                return None
        return None
        
    async def set_model(self, key: str, model: BaseModel, ttl: int = 3600) -> bool:
        """Serialize and cache model"""
        try:
            return await self.set_json(key, model.dict(), ttl)
        except Exception as e:
            logger.error(f"Failed to cache model: {str(e)}")
            return False
            
    async def get_model_list(self, key: str, model_class: Type[T]) -> Optional[List[T]]:
        """Get and deserialize list of models from cache"""
        data = await self.get_json(key)
        if data and isinstance(data, list):
            try:
                return [model_class(**item) for item in data]
            except Exception as e:
                logger.error(f"Failed to deserialize model list from cache: {str(e)}")
                return None
        return None
        
    async def set_model_list(self, key: str, models: List[BaseModel], ttl: int = 3600) -> bool:
        """Serialize and cache list of models"""
        try:
            model_dicts = [model.dict() for model in models]
            return await self.set_json(key, model_dicts, ttl)
        except Exception as e:
            logger.error(f"Failed to cache model list: {str(e)}")
            return False

# Simple function to check if a function is a FastAPI dependency
def is_fastapi_dependency(func):
    """Check if a function is a FastAPI dependency that yields values"""
    if inspect.isasyncgenfunction(func):
        return True
    
    # Also check for regular generator functions with yield
    if inspect.isgeneratorfunction(func):
        return True
        
    return False

def cached(key_prefix: str, ttl: int = 3600):
    """
    Decorator for caching function results.
    Will not apply caching to FastAPI dependencies that use yield.
    
    Usage:
        @cached("jobs:list", ttl=60)
        async def list_jobs(limit: int = 20, offset: int = 0):
            # Fetch jobs from database
            return jobs
    """
    def decorator(func):
        # Check if this is a FastAPI dependency with yield
        if is_fastapi_dependency(func):
            # For dependencies, just return the original function
            logger.debug(f"Cache decorator applied to dependency {func.__name__}, skipping caching")
            return func
        
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Initialize cache service
            cache_service = CacheService()
            if not cache_service.enabled:
                return await func(*args, **kwargs)
                
            # Generate cache key from function name, args and kwargs
            key_parts = [key_prefix]
            
            # Add args to key
            for arg in args:
                if isinstance(arg, BaseModel):
                    # Skip self or cls for methods
                    continue
                key_parts.append(str(arg))
                
            # Add kwargs to key
            for k, v in kwargs.items():
                if v is not None:
                    key_parts.append(f"{k}:{v}")
                    
            cache_key = ":".join(key_parts)
            
            # Try to get from cache
            cached_data = await cache_service.get_json(cache_key)
            if cached_data:
                logger.debug(f"Cache hit for {cache_key}")
                return cached_data
                
            # Call the original function
            result = await func(*args, **kwargs)
            
            # Cache the result if not None
            if result is not None:
                if isinstance(result, BaseModel):
                    await cache_service.set_model(cache_key, result, ttl)
                elif isinstance(result, list) and result and isinstance(result[0], BaseModel):
                    await cache_service.set_model_list(cache_key, result, ttl)
                else:
                    await cache_service.set_json(cache_key, result, ttl)
                    
            return result
                
        return wrapper
    return decorator

# Initialize singleton instance
cache = CacheService() 