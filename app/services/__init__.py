# File: app/services/__init__.py
# Empty initializer to make the directory a Python package
# Import modules explicitly where needed rather than here
# to avoid circular imports and allow graceful degradation
# from .resume_processor import ResumeProcessor
# Temporarily comment out to debug import issues
# from .analytics_service import AnalyticsService
from .chat import ChatService, chat_service
from .jobs import JobService, jobs_service

__all__ = [
    # 'ResumeProcessor',
    # 'AnalyticsService',
    'ChatService',
    'chat_service',
    'JobService',
    'jobs_service'
]
