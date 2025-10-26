"""Redis health check and utilities module."""

import redis
import logging
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

class RedisManager:
    """Redis connection and health check manager."""
    
    def __init__(self):
        self._redis_client: Optional[redis.Redis] = None
        self._connection_error: Optional[str] = None
    
    @property
    def client(self) -> Optional[redis.Redis]:
        """Get Redis client, attempting to connect if not connected."""
        if not self._redis_client and settings.REDIS_ENABLED:
            self._connect()
        return self._redis_client
    
    @property
    def is_connected(self) -> bool:
        """Check if Redis is connected and responding."""
        if not self._redis_client:
            return False
        try:
            self._redis_client.ping()
            return True
        except (redis.RedisError, Exception):
            return False
    
    def _connect(self) -> None:
        """Establish connection to Redis."""
        try:
            self._redis_client = redis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_timeout=2,
                socket_connect_timeout=2,
                retry_on_timeout=True
            )
            self._redis_client.ping()
            self._connection_error = None
            logger.info("Successfully connected to Redis")
        except redis.RedisError as e:
            self._redis_client = None
            self._connection_error = str(e)
            logger.warning(f"Failed to connect to Redis: {str(e)}")
    
    def check_health(self) -> Dict[str, Any]:
        """Check Redis health and return status information."""
        status = {
            "enabled": settings.REDIS_ENABLED,
            "connected": False,
            "url": settings.REDIS_URL.replace("redis://:", "redis://*:*@"),
            "error": self._connection_error
        }
        
        if not settings.REDIS_ENABLED:
            return status
        
        try:
            if not self._redis_client:
                self._connect()
            
            if self._redis_client:
                info = self._redis_client.info()
                status.update({
                    "connected": True,
                    "version": info.get("redis_version"),
                    "used_memory": info.get("used_memory_human"),
                    "connected_clients": info.get("connected_clients"),
                    "uptime": info.get("uptime_in_seconds")
                })
        except redis.RedisError as e:
            status["error"] = str(e)
        
        return status
    
    def clear_cache(self, pattern: str = "*") -> int:
        """Clear Redis cache matching the given pattern."""
        if not self.client:
            return 0
        
        try:
            keys = self.client.keys(pattern)
            if keys:
                return self.client.delete(*keys)
            return 0
        except redis.RedisError as e:
            logger.error(f"Error clearing Redis cache: {str(e)}")
            return 0

# Global Redis manager instance
redis_manager = RedisManager()
