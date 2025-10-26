import logging

logger = logging.getLogger(__name__)

class LocalSearchService:
    """A simple stub implementation for local search"""
    
    def __init__(self):
        logger.info("Initializing LocalSearchService")
        
    async def index_resume(self, resume_data):
        logger.info(f"Indexing resume: {resume_data.get('candidate_id', 'unknown')}")
        return resume_data.get('candidate_id', 'unknown')
        
    async def search_resumes(self, query, filters=None):
        logger.info(f"Searching resumes with query: {query}")
        return []
        
    async def close(self):
        logger.info("Closing LocalSearchService")
        return True

async def get_search_service():
    """Always return LocalSearchService as a fallback"""
    logger.info("Using local search service (stub implementation)")
    return LocalSearchService() 