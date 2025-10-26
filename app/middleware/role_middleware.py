from fastapi import Request, HTTPException, status, Depends, Security
from functools import wraps
from typing import List, Callable, Optional, Dict, Set, Union
import logging
from datetime import datetime
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

from app.services.user_roles import UserRole, RolePermissions
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.core.config import settings

logger = logging.getLogger(__name__)

class Permission:
    """Permission constants"""
    # Admin permissions
    MANAGE_USERS = "manage_users"
    VIEW_ANALYTICS = "view_analytics"
    MANAGE_SETTINGS = "manage_settings"
    
    # Recruiter permissions
    CREATE_JOB = "create_job"
    EDIT_JOB = "edit_job"
    DELETE_JOB = "delete_job"
    MANAGE_APPLICATIONS = "manage_applications"
    VIEW_CANDIDATES = "view_candidates"
    
    # Candidate permissions
    APPLY_TO_JOB = "apply_to_job"
    MANAGE_PROFILE = "manage_profile"
    VIEW_APPLICATIONS = "view_applications"
    
    # Common permissions
    VIEW_JOBS = "view_jobs"
    SEND_MESSAGES = "send_messages"

class RBACManager:
    """Role-Based Access Control Manager"""
    
    def __init__(self):
        self._role_permissions: Dict[str, Set[str]] = {
            UserRole.ADMIN: {
                Permission.MANAGE_USERS,
                Permission.VIEW_ANALYTICS,
                Permission.MANAGE_SETTINGS,
                Permission.CREATE_JOB,
                Permission.EDIT_JOB,
                Permission.DELETE_JOB,
                Permission.MANAGE_APPLICATIONS,
                Permission.VIEW_CANDIDATES,
                Permission.VIEW_JOBS,
                Permission.SEND_MESSAGES
            },
            UserRole.RECRUITER: {
                Permission.CREATE_JOB,
                Permission.EDIT_JOB,
                Permission.DELETE_JOB,
                Permission.MANAGE_APPLICATIONS,
                Permission.VIEW_CANDIDATES,
                Permission.VIEW_JOBS,
                Permission.SEND_MESSAGES
            },
            UserRole.CANDIDATE: {
                Permission.APPLY_TO_JOB,
                Permission.MANAGE_PROFILE,
                Permission.VIEW_APPLICATIONS,
                Permission.VIEW_JOBS,
                Permission.SEND_MESSAGES
            }
        }
        
        self._protected_paths: Dict[str, Dict[str, Union[List[str], List[UserRole]]]] = {
            # Admin routes
            "/api/v1/admin": {
                "roles": [UserRole.ADMIN],
                "permissions": [Permission.MANAGE_USERS, Permission.VIEW_ANALYTICS]
            },
            "/api/v1/admin/settings": {
                "roles": [UserRole.ADMIN],
                "permissions": [Permission.MANAGE_SETTINGS]
            },
            
            # Recruiter routes
            "/api/v1/jobs/create": {
                "roles": [UserRole.RECRUITER, UserRole.ADMIN],
                "permissions": [Permission.CREATE_JOB]
            },
            "/api/v1/jobs/edit": {
                "roles": [UserRole.RECRUITER, UserRole.ADMIN],
                "permissions": [Permission.EDIT_JOB]
            },
            "/api/v1/jobs/delete": {
                "roles": [UserRole.RECRUITER, UserRole.ADMIN],
                "permissions": [Permission.DELETE_JOB]
            },
            "/api/v1/candidates": {
                "roles": [UserRole.RECRUITER, UserRole.ADMIN],
                "permissions": [Permission.VIEW_CANDIDATES]
            },
            
            # Candidate routes
            "/api/v1/jobs/apply": {
                "roles": [UserRole.CANDIDATE],
                "permissions": [Permission.APPLY_TO_JOB]
            },
            "/api/v1/applications/my": {
                "roles": [UserRole.CANDIDATE],
                "permissions": [Permission.VIEW_APPLICATIONS]
            }
        }
        
        self._public_paths = {
            "/api/v1/public",
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/jobs/search",
            "/health",
            "/metrics"
        }
    
    def has_permission(self, role: str, permission: str) -> bool:
        """Check if a role has a specific permission"""
        return permission in self._role_permissions.get(role, set())
    
    def get_role_permissions(self, role: str) -> Set[str]:
        """Get all permissions for a role"""
        return self._role_permissions.get(role, set())
    
    def is_public_path(self, path: str) -> bool:
        """Check if a path is public"""
        return any(path.startswith(public_path) for public_path in self._public_paths)
    
    def get_path_requirements(self, path: str) -> Optional[Dict[str, List]]:
        """Get role and permission requirements for a path"""
        for protected_path, requirements in self._protected_paths.items():
            if path.startswith(protected_path):
                return requirements
        return None

# Global RBAC manager instance
rbac_manager = RBACManager()

class RoleBasedAccessControl:
    """Role-Based Access Control main class"""
    
    def __init__(self):
        self.manager = rbac_manager
    
    def require_roles(self, roles: List[str], auto_error: bool = True):
        """Dependency for role-based access control"""
        async def role_checker(user: SupabaseUser = Depends(get_authenticated_user)):
            if user.role not in roles:
                logger.warning(
                    "Access denied - invalid role",
                    extra={
                        "user_id": user.id,
                        "user_role": user.role,
                        "required_roles": roles,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
                if auto_error:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"Access denied. Required roles: {', '.join(roles)}"
                    )
                return False
            return True
        return Security(role_checker, scopes=roles)
    
    def require_permissions(self, permissions: List[str], auto_error: bool = True):
        """Dependency for permission-based access control"""
        async def permission_checker(user: SupabaseUser = Depends(get_authenticated_user)):
            user_permissions = self.manager.get_role_permissions(user.role)
            missing_permissions = [p for p in permissions if p not in user_permissions]
            
            if missing_permissions:
                logger.warning(
                    "Access denied - missing permissions",
                    extra={
                        "user_id": user.id,
                        "user_role": user.role,
                        "missing_permissions": missing_permissions,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
                if auto_error:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"Access denied. Missing permissions: {', '.join(missing_permissions)}"
                    )
                return False
            return True
        return Security(permission_checker, scopes=permissions)
    
    def get_middleware(self) -> type:
        """Get the Role middleware class for the application"""
        return RoleMiddleware

# Convenience functions for dependency injection
def require_roles(roles: List[str], auto_error: bool = True):
    """Dependency for role-based access control"""
    rbac = RoleBasedAccessControl()
    return rbac.require_roles(roles, auto_error)

def require_permissions(permissions: List[str], auto_error: bool = True):
    """Dependency for permission-based access control"""
    rbac = RoleBasedAccessControl()
    return rbac.require_permissions(permissions, auto_error)

class RoleMiddleware(BaseHTTPMiddleware):
    """Middleware for role-based access control"""
    
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        path = request.url.path
        
        # Skip RBAC for public paths
        if rbac_manager.is_public_path(path):
            return await call_next(request)
            
        try:
            # Get path requirements
            requirements = rbac_manager.get_path_requirements(path)
            if requirements:
                user = request.state.user
                if not user:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Authentication required"
                    )
                
                # Check role requirements
                if requirements["roles"] and user.role not in requirements["roles"]:
                    logger.warning(
                        "Access denied - invalid role",
                        extra={
                            "user_id": user.id,
                            "path": path,
                            "user_role": user.role,
                            "required_roles": requirements["roles"]
                        }
                    )
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Access denied - insufficient role"
                    )
                
                # Check permission requirements
                user_permissions = rbac_manager.get_role_permissions(user.role)
                missing_permissions = [
                    p for p in requirements["permissions"]
                    if p not in user_permissions
                ]
                
                if missing_permissions:
                    logger.warning(
                        "Access denied - missing permissions",
                        extra={
                            "user_id": user.id,
                            "path": path,
                            "user_role": user.role,
                            "missing_permissions": missing_permissions
                        }
                    )
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Access denied - insufficient permissions"
                    )
            
            response = await call_next(request)
            return response
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(
                "Role middleware error",
                extra={
                    "path": path,
                    "error": str(e)
                },
                exc_info=True
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Internal server error during authorization"
            )