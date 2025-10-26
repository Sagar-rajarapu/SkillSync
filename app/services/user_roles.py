from enum import Enum
from typing import Dict, List, Set

class UserRole(str, Enum):
    """Enumeration of user roles in the ATS system"""
    CANDIDATE = "candidate"
    RECRUITER = "recruiter"
    ADMIN = "admin"

class RolePermissions:
    """Defines permissions and capabilities for different user roles"""
    
    # Define permission categories
    PERMISSIONS = {
        # Candidate permissions
        UserRole.CANDIDATE: {
            "dashboard": {"view_own_applications", "view_saved_jobs", "view_job_recommendations"},
            "profile": {"edit_profile", "upload_resume", "manage_skills", "manage_experience"},
            "jobs": {"search_jobs", "view_jobs", "apply_jobs", "save_jobs"},
            "applications": {"view_own_applications", "withdraw_application"},
            "interviews": {"view_own_interviews", "schedule_interview", "reschedule_interview"},
            "messaging": {"send_message", "receive_message", "view_own_conversations"},
            "notifications": {"receive_notifications", "manage_notification_settings"}
        },
        
        # Recruiter permissions
        UserRole.RECRUITER: {
            "dashboard": {"view_job_listings", "view_applications", "view_scheduled_interviews"},
            "jobs": {"create_job", "edit_job", "close_job", "view_job_analytics"},
            "candidates": {"search_candidates", "view_candidate_profiles", "shortlist_candidates"},
            "applications": {"view_job_applications", "update_application_status", "reject_application"},
            "interviews": {"schedule_interview", "manage_interviews", "provide_feedback"},
            "messaging": {"send_message", "receive_message", "view_own_conversations"},
            "analytics": {"view_job_analytics", "view_hiring_metrics", "export_reports"},
            "notifications": {"receive_notifications", "manage_notification_settings"}
        },
        
        # Admin permissions
        UserRole.ADMIN: {
            "dashboard": {"view_system_stats", "view_all_users", "view_all_jobs"},
            "users": {"create_user", "edit_user", "deactivate_user", "manage_permissions"},
            "jobs": {"moderate_jobs", "view_all_jobs", "delete_job"},
            "system": {"configure_settings", "manage_integrations", "view_logs"},
            "analytics": {"view_all_analytics", "generate_system_reports", "audit_activity"},
            "messaging": {"view_all_conversations", "send_system_messages"},
            "notifications": {"manage_notification_templates", "send_system_notifications"}
        }
    }
    
    @classmethod
    def has_permission(cls, role: UserRole, permission: str) -> bool:
        """Check if a role has a specific permission"""
        if role not in cls.PERMISSIONS:
            return False
            
        # Check all permission categories for the specified permission
        for category, perms in cls.PERMISSIONS[role].items():
            if permission in perms:
                return True
                
        return False
    
    @classmethod
    def get_role_permissions(cls, role: UserRole) -> Set[str]:
        """Get all permissions for a specific role"""
        if role not in cls.PERMISSIONS:
            return set()
            
        # Flatten all permissions for the role
        all_permissions = set()
        for category, perms in cls.PERMISSIONS[role].items():
            all_permissions.update(perms)
            
        return all_permissions
        
    @classmethod
    def get_role_capabilities(cls, role: UserRole) -> Dict[str, List[str]]:
        """Get human-readable capabilities for a role, organized by category"""
        capabilities = {}
        
        # Define mapping of permissions to human-readable capabilities
        capability_map = {
            # Candidate capabilities
            "view_own_applications": "View your job applications",
            "view_saved_jobs": "Access saved job listings",
            "view_job_recommendations": "See personalized job recommendations",
            "edit_profile": "Edit your profile information",
            "upload_resume": "Upload and manage resumes",
            "manage_skills": "Add and update skills",
            "manage_experience": "Add and update work experience",
            "search_jobs": "Search for job opportunities",
            "view_jobs": "View job details",
            "apply_jobs": "Apply to jobs",
            "save_jobs": "Save jobs for later",
            "withdraw_application": "Withdraw submitted applications",
            "view_own_interviews": "View your scheduled interviews",
            "schedule_interview": "Schedule interview slots",
            "reschedule_interview": "Reschedule your interviews",
            
            # Recruiter capabilities
            "view_job_listings": "View your posted job listings",
            "view_applications": "View applications for your jobs",
            "view_scheduled_interviews": "View scheduled interviews",
            "create_job": "Create new job listings",
            "edit_job": "Edit job listings",
            "close_job": "Close job listings",
            "view_job_analytics": "View analytics for your job postings",
            "search_candidates": "Search for candidates",
            "view_candidate_profiles": "View candidate profiles and resumes",
            "shortlist_candidates": "Shortlist candidates for positions",
            "view_job_applications": "View all applications for your jobs",
            "update_application_status": "Update application statuses",
            "reject_application": "Reject applications",
            "manage_interviews": "Manage interview schedules",
            "provide_feedback": "Provide interview feedback",
            "view_hiring_metrics": "View hiring metrics and analytics",
            "export_reports": "Export reports and data",
            
            # Admin capabilities
            "view_system_stats": "View system-wide statistics",
            "view_all_users": "View all system users",
            "view_all_jobs": "View all job listings",
            "create_user": "Create new user accounts",
            "edit_user": "Edit user information",
            "deactivate_user": "Deactivate user accounts",
            "manage_permissions": "Manage user permissions",
            "moderate_jobs": "Moderate job listings",
            "delete_job": "Delete job listings",
            "configure_settings": "Configure system settings",
            "manage_integrations": "Manage third-party integrations",
            "view_logs": "View system logs",
            "view_all_analytics": "View all system analytics",
            "generate_system_reports": "Generate system reports",
            "audit_activity": "Audit user activity",
            "view_all_conversations": "View all message conversations",
            "send_system_messages": "Send system-wide messages",
            "manage_notification_templates": "Manage notification templates",
            "send_system_notifications": "Send system-wide notifications",
            
            # Common capabilities
            "send_message": "Send messages to other users",
            "receive_message": "Receive messages from other users",
            "view_own_conversations": "View your message conversations",
            "receive_notifications": "Receive system notifications",
            "manage_notification_settings": "Manage notification preferences"
        }
        
        if role not in cls.PERMISSIONS:
            return capabilities
            
        # Create capability list organized by category
        for category, perms in cls.PERMISSIONS[role].items():
            capabilities[category] = [
                capability_map.get(perm, perm) for perm in perms
            ]
            
        return capabilities 