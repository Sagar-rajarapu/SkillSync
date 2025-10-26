# Routes package initialization 
from fastapi import APIRouter

from . import resume_routes, job_routes, application_routes, auth_routes, message_routes, notification_routes, public_routes

__all__ = ['resume_routes', 'job_routes', 'application_routes', 'auth_routes', 'message_routes', 'notification_routes', 'public_routes'] 