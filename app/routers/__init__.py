from .auth import router as auth
from .jobs import router as jobs
from .resumes import router as resumes
from .analytics import router as analytics
from .chat import router as chat
from .applications import router as applications
from .notifications import router as notifications

__all__ = ['auth', 'jobs', 'resumes', 'analytics', 'chat', 'applications', 'notifications']
