from elasticsearch import AsyncElasticsearch, NotFoundError
from elasticsearch.helpers import async_bulk
from typing import List, Dict, Any
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

class SearchService:
    def __init__(self):
        self.client = AsyncElasticsearch(
            hosts=[settings.ELASTICSEARCH_URL],
            basic_auth=(
                settings.ELASTICSEARCH_USERNAME,
                settings.ELASTICSEARCH_PASSWORD
            ) if settings.ELASTICSEARCH_USERNAME else None
        )
        self.resume_index = "resumes"
        self.jobs_index = "jobs"

    async def index_resume(self, resume_data: Dict[str, Any]) -> str:
        """Index a processed resume"""
        try:
            response = await self.client.index(
                index=self.resume_index,
                document={
                    "candidate_id": resume_data["candidate_id"],
                    "text": resume_data["text"],
                    "skills": resume_data["skills"],
                    "experience": resume_data["experience"],
                    "education": resume_data["education"],
                    "metadata": resume_data.get("metadata", {}),
                    "created_at": resume_data["created_at"]
                }
            )
            return response["_id"]
        except Exception as e:
            logger.error(f"Failed to index resume: {str(e)}")
            raise

    async def index_job(self, job_data: Dict[str, Any]) -> str:
        """Index a job posting"""
        try:
            response = await self.client.index(
                index=self.jobs_index,
                document={
                    "title": job_data["title"],
                    "description": job_data["description"],
                    "required_skills": job_data["required_skills"],
                    "required_experience": job_data["required_experience"],
                    "metadata": job_data.get("metadata", {}),
                    "created_at": job_data["created_at"]
                }
            )
            return response["_id"]
        except Exception as e:
            logger.error(f"Failed to index job: {str(e)}")
            raise

    async def search_resumes(self, query: str, filters: Dict = None) -> List[Dict]:
        """Search resumes using full-text search and filters"""
        try:
            search_query = {
                "query": {
                    "bool": {
                        "must": [
                            {
                                "multi_match": {
                                    "query": query,
                                    "fields": ["text", "skills^2", "experience^1.5"]
                                }
                            }
                        ]
                    }
                },
                "sort": [
                    {"_score": {"order": "desc"}},
                    {"created_at": {"order": "desc"}}
                ]
            }

            if filters:
                search_query["query"]["bool"]["filter"] = []
                for field, value in filters.items():
                    search_query["query"]["bool"]["filter"].append(
                        {"term": {field: value}}
                    )

            response = await self.client.search(
                index=self.resume_index,
                body=search_query
            )
            
            return [hit["_source"] for hit in response["hits"]["hits"]]
        except Exception as e:
            logger.error(f"Resume search failed: {str(e)}")
            raise

    async def search_jobs(self, query: str, filters: Dict = None) -> List[Dict]:
        """Search job postings"""
        try:
            search_query = {
                "query": {
                    "bool": {
                        "must": [
                            {
                                "multi_match": {
                                    "query": query,
                                    "fields": ["title^2", "description", "required_skills^1.5"]
                                }
                            }
                        ]
                    }
                },
                "sort": [
                    {"_score": {"order": "desc"}},
                    {"created_at": {"order": "desc"}}
                ]
            }

            if filters:
                search_query["query"]["bool"]["filter"] = []
                for field, value in filters.items():
                    search_query["query"]["bool"]["filter"].append(
                        {"term": {field: value}}
                    )

            response = await self.client.search(
                index=self.jobs_index,
                body=search_query
            )
            
            return [hit["_source"] for hit in response["hits"]["hits"]]
        except Exception as e:
            logger.error(f"Job search failed: {str(e)}")
            raise

    async def suggest_skills(self, partial_skill: str) -> List[str]:
        """Get skill suggestions based on partial input"""
        try:
            response = await self.client.search(
                index=self.resume_index,
                body={
                    "suggest": {
                        "skill-suggest": {
                            "prefix": partial_skill,
                            "completion": {
                                "field": "skills.suggest",
                                "size": 5
                            }
                        }
                    }
                }
            )
            
            suggestions = []
            for suggestion in response["suggest"]["skill-suggest"][0]["options"]:
                suggestions.append(suggestion["text"])
            return suggestions
        except Exception as e:
            logger.error(f"Skill suggestion failed: {str(e)}")
            raise

    async def close(self):
        """Close Elasticsearch connection"""
        await self.client.close()
