from typing import List, Dict, Any
import logging
from datetime import datetime
from core.config import settings
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
import json
import os
from pathlib import Path

logger = logging.getLogger(__name__)

class LocalSearchService:
    """Local implementation of search functionality that doesn't require Elasticsearch"""
    
    def __init__(self):
        self.model = SentenceTransformer(settings.BERT_MODEL_PATH)
        self.resume_index = []
        self.jobs_index = []
        self.resume_embeddings = []
        self.job_embeddings = []
        self.storage_dir = Path("data/local_search")
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        
        # Load existing data if available
        self._load_data()
    
    def _load_data(self):
        """Load existing data from disk"""
        try:
            resume_path = self.storage_dir / "resumes.json"
            jobs_path = self.storage_dir / "jobs.json"
            
            if resume_path.exists():
                with open(resume_path, "r") as f:
                    self.resume_index = json.load(f)
                # Generate embeddings for all resumes
                if self.resume_index:
                    texts = [r.get("text", "") for r in self.resume_index]
                    self.resume_embeddings = self.model.encode(texts)
            
            if jobs_path.exists():
                with open(jobs_path, "r") as f:
                    self.jobs_index = json.load(f)
                # Generate embeddings for all jobs
                if self.jobs_index:
                    texts = [j.get("description", "") for j in self.jobs_index]
                    self.job_embeddings = self.model.encode(texts)
                    
            logger.info(f"Loaded {len(self.resume_index)} resumes and {len(self.jobs_index)} jobs from local storage")
        except Exception as e:
            logger.error(f"Error loading local search data: {str(e)}")
    
    def _save_data(self):
        """Save data to disk"""
        try:
            with open(self.storage_dir / "resumes.json", "w") as f:
                json.dump(self.resume_index, f)
            with open(self.storage_dir / "jobs.json", "w") as f:
                json.dump(self.jobs_index, f)
        except Exception as e:
            logger.error(f"Error saving local search data: {str(e)}")
    
    async def index_resume(self, resume_data: Dict[str, Any]) -> str:
        """Index a processed resume"""
        try:
            # Assign a document ID (use candidate_id if available, or generate one)
            doc_id = resume_data.get("candidate_id", f"resume_{len(self.resume_index)}")
            
            # Add document to index
            doc = {
                "_id": doc_id,
                "candidate_id": resume_data.get("candidate_id", doc_id),
                "text": resume_data.get("text", ""),
                "skills": resume_data.get("skills", []),
                "experience": resume_data.get("experience", {}),
                "education": resume_data.get("education", {}),
                "metadata": resume_data.get("metadata", {}),
                "created_at": resume_data.get("created_at", datetime.now().isoformat())
            }
            
            # Store document
            self.resume_index.append(doc)
            
            # Generate and store embedding
            embedding = self.model.encode([doc["text"]])
            if len(self.resume_embeddings) == 0:
                self.resume_embeddings = embedding
            else:
                self.resume_embeddings = np.vstack([self.resume_embeddings, embedding])
            
            # Save to disk
            self._save_data()
            
            return doc_id
        except Exception as e:
            logger.error(f"Failed to index resume: {str(e)}")
            raise
    
    async def index_job(self, job_data: Dict[str, Any]) -> str:
        """Index a job posting"""
        try:
            # Assign a document ID
            doc_id = job_data.get("job_id", f"job_{len(self.jobs_index)}")
            
            # Add document to index
            doc = {
                "_id": doc_id,
                "title": job_data.get("title", ""),
                "description": job_data.get("description", ""),
                "required_skills": job_data.get("required_skills", []),
                "required_experience": job_data.get("required_experience", {}),
                "metadata": job_data.get("metadata", {}),
                "created_at": job_data.get("created_at", datetime.now().isoformat())
            }
            
            # Store document
            self.jobs_index.append(doc)
            
            # Generate and store embedding
            embedding = self.model.encode([doc["description"]])
            if len(self.job_embeddings) == 0:
                self.job_embeddings = embedding
            else:
                self.job_embeddings = np.vstack([self.job_embeddings, embedding])
            
            # Save to disk
            self._save_data()
            
            return doc_id
        except Exception as e:
            logger.error(f"Failed to index job: {str(e)}")
            raise
    
    async def search_resumes(self, query: str, filters: Dict = None) -> List[Dict]:
        """Search resumes using vector similarity and filters"""
        try:
            if not self.resume_index:
                return []
            
            # Generate query embedding
            query_embedding = self.model.encode([query])
            
            # Calculate similarity scores
            scores = cosine_similarity(query_embedding, self.resume_embeddings)[0]
            
            # Create result set with scores
            results = []
            for i, doc in enumerate(self.resume_index):
                # Apply filters if provided
                if filters:
                    skip = False
                    for field, value in filters.items():
                        if field in doc and doc[field] != value:
                            skip = True
                            break
                    if skip:
                        continue
                
                # Add document with score
                doc_copy = doc.copy()
                doc_copy["score"] = float(scores[i])
                results.append(doc_copy)
            
            # Sort by score (descending)
            results.sort(key=lambda x: x["score"], reverse=True)
            
            return results
        except Exception as e:
            logger.error(f"Resume search failed: {str(e)}")
            raise
    
    async def search_jobs(self, query: str, filters: Dict = None) -> List[Dict]:
        """Search job postings using vector similarity and filters"""
        try:
            if not self.jobs_index:
                return []
            
            # Generate query embedding
            query_embedding = self.model.encode([query])
            
            # Calculate similarity scores
            scores = cosine_similarity(query_embedding, self.job_embeddings)[0]
            
            # Create result set with scores
            results = []
            for i, doc in enumerate(self.jobs_index):
                # Apply filters if provided
                if filters:
                    skip = False
                    for field, value in filters.items():
                        if field in doc and doc[field] != value:
                            skip = True
                            break
                    if skip:
                        continue
                
                # Add document with score
                doc_copy = doc.copy()
                doc_copy["score"] = float(scores[i])
                results.append(doc_copy)
            
            # Sort by score (descending)
            results.sort(key=lambda x: x["score"], reverse=True)
            
            return results
        except Exception as e:
            logger.error(f"Job search failed: {str(e)}")
            raise
    
    async def suggest_skills(self, partial_skill: str) -> List[str]:
        """Get skill suggestions based on partial input"""
        try:
            # Extract all skills from resume index
            all_skills = set()
            for doc in self.resume_index:
                if "skills" in doc and isinstance(doc["skills"], list):
                    all_skills.update(doc["skills"])
            
            # Filter skills that start with the partial input
            matching_skills = [skill for skill in all_skills if skill.lower().startswith(partial_skill.lower())]
            
            # Sort alphabetically and return top 5
            return sorted(matching_skills)[:5]
        except Exception as e:
            logger.error(f"Skill suggestion failed: {str(e)}")
            raise
    
    async def close(self):
        """Close resources"""
        # Save any pending changes
        self._save_data() 