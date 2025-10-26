import logging
from typing import Dict, List, Any

logger = logging.getLogger(__name__)

class ElasticsearchService:
    """Stub implementation of ElasticsearchService"""
    
    def __init__(self, url=None, username=None, password=None):
        logger.warning("Using stub ElasticsearchService implementation")
        self.url = url
        self.username = username
        
    async def init_indices(self):
        logger.info("Stub init_indices called")
        return True
        
    async def index_resume(self, resume_data: Dict[str, Any]) -> str:
        logger.info(f"Stub index_resume called with ID {resume_data.get('candidate_id')}")
        return resume_data.get('candidate_id', 'unknown')
        
    async def search_resumes(self, query: str, filters: Dict = None) -> List[Dict]:
        logger.info(f"Stub search_resumes called with query: {query}")
        return []
        
    async def close(self):
        logger.info("Stub close called")
        return True 