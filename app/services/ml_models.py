import os
import logging
import numpy as np
import re
from pathlib import Path
from typing import Dict, List, Any, Optional, Tuple, Union
from app.core.config import settings

# Define flag for ML libraries availability
HAS_ML_LIBRARIES = False

# Import libraries lazily to avoid loading them at startup
try:
    # Try to import key ML libraries
    # Use separate try-except blocks to isolate import failures
    try:
        import torch
        has_torch = True
    except (ImportError, ModuleNotFoundError):
        has_torch = False
    
    try:
        import spacy
        has_spacy = True
    except (ImportError, ModuleNotFoundError):
        has_spacy = False
    
    try:
        from sentence_transformers import SentenceTransformer
        has_sentence_transformers = True
    except (ImportError, ModuleNotFoundError):
        has_sentence_transformers = False
    
    try:
        from sklearn.metrics.pairwise import cosine_similarity
        from sklearn.feature_extraction.text import TfidfVectorizer
        has_sklearn = True
    except (ImportError, ModuleNotFoundError):
        has_sklearn = False
    
    # Only set flag if all critical ML libraries are available
    HAS_ML_LIBRARIES = has_torch and has_spacy and has_sentence_transformers and has_sklearn
except Exception as e:
    # Log the exception but continue execution
    logging.error(f"Error importing ML libraries: {str(e)}")
    HAS_ML_LIBRARIES = False

logger = logging.getLogger(__name__)

class MLModel:
    """Machine learning models for resume parsing, job matching, and search"""
    
    def __init__(self, lazy_load: bool = True):
        """Initialize ML models with option for lazy loading"""
        if not HAS_ML_LIBRARIES:
            logger.warning("ML libraries not available. Running with limited functionality.")
            self.is_initialized = False
            self.nlp = None
            self.encoder = None
            self.skill_extractor = None
            self.tfidf_vectorizer = None
            self.skill_vectors = None
            self.skills_list = []
            return
            
        self.is_initialized = False
        self.nlp = None
        self.encoder = None
        self.skill_extractor = None
        self.tfidf_vectorizer = None
        self.skill_vectors = None
        self.skills_list = []
        
        # Path to models
        self.models_dir = Path(os.path.dirname(os.path.abspath(__file__))) / "ml" / "models"
        
        # Check for model existence
        self.has_spacy = os.path.exists(settings.SPACY_MODEL) if hasattr(settings, 'SPACY_MODEL') else False
        self.has_encoder = os.path.exists(settings.BERT_MODEL_PATH) if hasattr(settings, 'BERT_MODEL_PATH') else False
        
        # Load immediately if not lazy loading
        if not lazy_load:
            self.initialize()
            
    def initialize(self) -> bool:
        """Initialize all ML models"""
        if self.is_initialized:
            return True
            
        if not HAS_ML_LIBRARIES:
            logger.warning("ML libraries not available. Install optional ML dependencies to enable all features.")
            return False
            
        try:
            logger.info("Initializing ML models...")
            
            # Initialize spaCy for NER and parsing
            if self.has_spacy:
                self.nlp = spacy.load(settings.SPACY_MODEL)
                logger.info(f"Loaded spaCy model from {settings.SPACY_MODEL}")
            else:
                try:
                    # Try to load a standard model
                    self.nlp = spacy.load("en_core_web_md")
                    logger.info("Loaded default spaCy model: en_core_web_md")
                except Exception as e:
                    logger.warning(f"Failed to load spaCy model: {str(e)}")
                    self.nlp = None
            
            # Initialize BERT encoder for semantic matching
            if self.has_encoder:
                self.encoder = SentenceTransformer(settings.BERT_MODEL_PATH)
                logger.info(f"Loaded BERT encoder from {settings.BERT_MODEL_PATH}")
            else:
                try:
                    # Use a small but effective model
                    self.encoder = SentenceTransformer('paraphrase-MiniLM-L6-v2')
                    logger.info("Loaded default BERT encoder: paraphrase-MiniLM-L6-v2")
                except Exception as e:
                    logger.warning(f"Failed to load BERT encoder: {str(e)}")
                    self.encoder = None
            
            # Initialize TF-IDF vectorizer for keyword-based matching
            self.tfidf_vectorizer = TfidfVectorizer(
                stop_words='english', 
                max_features=5000,
                ngram_range=(1, 2)
            )
            
            # Load skills list and create embeddings
            self._load_skills()
            
            self.is_initialized = self.nlp is not None or self.encoder is not None
            logger.info(f"ML models initialized successfully: {self.is_initialized}")
            return self.is_initialized
            
        except Exception as e:
            logger.error(f"Failed to initialize ML models: {str(e)}")
            self.is_initialized = False
            return False
    
    def _load_skills(self) -> None:
        """Load skills dictionary and create embeddings for matching"""
        try:
            skills_path = os.path.join(os.path.dirname(__file__), "../data/skills.txt")
            if os.path.exists(skills_path):
                with open(skills_path, 'r', encoding='utf-8') as f:
                    self.skills_list = [line.strip().lower() for line in f if line.strip()]
                    
                # Create embeddings for skills if encoder is available
                if self.encoder is not None and self.skills_list:
                    self.skill_vectors = self.encoder.encode(self.skills_list)
                    logger.info(f"Created embeddings for {len(self.skills_list)} skills")
                    
                logger.info(f"Loaded {len(self.skills_list)} skills")
            else:
                logger.warning(f"Skills file not found at {skills_path}")
        except Exception as e:
            logger.error(f"Error loading skills: {str(e)}")
            self.skills_list = []
    
    def match_resume_to_job(self, resume_text: str, job_description: str) -> Dict[str, Any]:
        """Match resume to job description using multiple techniques"""
        if not self.is_initialized:
            self.initialize()
            
        if not self.is_initialized:
            return {"error": "ML models not available", "score": 0.5}
            
        # Basic result structure
        result = {
            "match_score": 0.0,
            "semantic_similarity": 0.0,
            "keyword_similarity": 0.0,
            "skills_match": {"matched": [], "missing": []},
            "experience_match": 0.0,
            "recommendations": []
        }
            
        try:
            # 1. Semantic similarity using BERT
            if self.encoder:
                resume_embedding = self.encoder.encode([resume_text])[0]
                job_embedding = self.encoder.encode([job_description])[0]
                semantic_sim = float(cosine_similarity([resume_embedding], [job_embedding])[0][0])
                result["semantic_similarity"] = semantic_sim
            else:
                semantic_sim = 0.5  # Default value if no encoder
                
            # 2. Keyword-based similarity using TF-IDF
            if self.tfidf_vectorizer:
                try:
                    # Fit vectorizer on both texts
                    tfidf_matrix = self.tfidf_vectorizer.fit_transform([resume_text, job_description])
                    keyword_sim = float(cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0])
                    result["keyword_similarity"] = keyword_sim
                except Exception as e:
                    logger.warning(f"TF-IDF vectorization failed: {str(e)}")
                    keyword_sim = 0.5
            else:
                keyword_sim = 0.5
                
            # 3. Skills matching
            matched_skills, missing_skills = self._match_skills(resume_text, job_description)
            result["skills_match"]["matched"] = matched_skills
            result["skills_match"]["missing"] = missing_skills
            
            # Calculate skills match score
            skills_score = len(matched_skills) / (len(matched_skills) + len(missing_skills)) if matched_skills or missing_skills else 0.5
            
            # 4. Experience match (simplified)
            experience_score = 0.7  # Default reasonable score
            result["experience_match"] = experience_score
            
            # 5. Calculate overall match score (weighted average)
            overall_score = (
                0.35 * semantic_sim +     # Semantic understanding
                0.20 * keyword_sim +      # Keyword matching
                0.35 * skills_score +     # Skills matching
                0.10 * experience_score   # Experience matching
            )
            
            result["match_score"] = min(max(overall_score, 0.0), 1.0)  # Ensure score is between 0 and 1
            
            # 6. Generate recommendations
            if missing_skills:
                if len(missing_skills) > 3:
                    result["recommendations"].append(f"Consider learning these key skills: {', '.join(missing_skills[:3])} and others")
                else:
                    result["recommendations"].append(f"Consider learning these skills: {', '.join(missing_skills)}")
                    
            if result["match_score"] < 0.6:
                result["recommendations"].append("Your resume could be better tailored to this job description")
                
            return result
            
        except Exception as e:
            logger.error(f"Error in job matching: {str(e)}")
            return {
                "error": f"Match processing error: {str(e)}",
                "match_score": 0.5,
                "semantic_similarity": 0.5,
                "keyword_similarity": 0.5,
                "skills_match": {"matched": [], "missing": []},
                "experience_match": 0.5,
                "recommendations": ["An error occurred during matching"]
            }
    
    def _match_skills(self, resume_text: str, job_description: str) -> Tuple[List[str], List[str]]:
        """Extract skills from resume and job description and find matches"""
        resume_text_lower = resume_text.lower()
        job_description_lower = job_description.lower()
        
        # Extract skills from job description
        job_skills = []
        for skill in self.skills_list:
            if skill in job_description_lower:
                job_skills.append(skill)
                
        # Extract skills from resume
        resume_skills = []
        for skill in self.skills_list:
            if skill in resume_text_lower:
                resume_skills.append(skill)
                
        # Find matched and missing skills
        matched_skills = [skill for skill in resume_skills if skill in job_skills]
        missing_skills = [skill for skill in job_skills if skill not in resume_skills]
        
        return matched_skills, missing_skills
        
    def extract_skills(self, text: str) -> List[str]:
        """Extract skills from text using NLP techniques"""
        if not self.is_initialized:
            self.initialize()
            
        if not self.skills_list:
            return []
            
        text_lower = text.lower()
        found_skills = []
        
        # Simple keyword matching
        for skill in self.skills_list:
            # Use word boundary check to avoid partial matches
            if re.search(r'\b' + re.escape(skill) + r'\b', text_lower):
                found_skills.append(skill)
                
        # If spaCy is available, use entity recognition
        if self.nlp:
            doc = self.nlp(text)
            for ent in doc.ents:
                if ent.label_ in ["ORG", "PRODUCT"] and ent.text.lower() in self.skills_list:
                    found_skills.append(ent.text.lower())
                    
        # Remove duplicates and sort
        return sorted(list(set(found_skills)))
        
    def extract_experience(self, text: str) -> Dict[str, Any]:
        """Extract work experience details from text"""
        if not self.is_initialized:
            self.initialize()
            
        result = {
            "years": 0,
            "positions": []
        }
        
        # Simple regex patterns for years of experience
        exp_patterns = [
            r'(\d+)[\s]*(years|year|yr|yrs)[\s]*(of)?[\s]*experience',
            r'experience[\s]*:[\s]*(\d+)[\s]*(years|year|yr|yrs)',
            r'experience[\s]*of[\s]*(\d+)[\s]*(years|year|yr|yrs)',
            r'(\d+)[\s]*\+[\s]*(years|year|yr|yrs)[\s]*(of)?[\s]*experience',
        ]
        
        for pattern in exp_patterns:
            matches = re.search(pattern, text, re.IGNORECASE)
            if matches:
                try:
                    years = int(matches.group(1))
                    result["years"] = years
                    break
                except:
                    pass
                    
        # Extract job positions (more complex, simplified implementation here)
        if self.nlp:
            doc = self.nlp(text)
            
            # Look for job title keywords
            job_title_keywords = ["engineer", "developer", "manager", "director", 
                                 "analyst", "specialist", "consultant", "associate",
                                 "lead", "head", "architect"]
                                 
            # Look for organizations
            org_entities = [ent for ent in doc.ents if ent.label_ == "ORG"]
            
            # Find paragraphs with job information
            paragraphs = re.split(r'\n\s*\n', text)
            for para in paragraphs:
                if any(keyword in para.lower() for keyword in job_title_keywords) or any(org.text in para for org in org_entities):
                    position = {
                        "company": None,
                        "title": None,
                        "dates": None,
                        "description": para.strip()
                    }
                    
                    # Extract company
                    for org in org_entities:
                        if org.text in para:
                            position["company"] = org.text
                            break
                            
                    # Extract title
                    for keyword in job_title_keywords:
                        if keyword in para.lower():
                            title_pattern = r'\b[A-Z][a-z]*\s+(?:[A-Z][a-z]*\s+)*' + re.escape(keyword) + r'\b'
                            titles = re.findall(title_pattern, para)
                            if titles:
                                position["title"] = titles[0].strip()
                                break
                                
                    if position["company"] or position["title"]:
                        result["positions"].append(position)
                        
        return result
        
    def extract_education(self, text: str) -> List[Dict[str, Any]]:
        """Extract education information from text"""
        if not self.is_initialized:
            self.initialize()
            
        education_entries = []
        education_keywords = [
            "bachelor", "master", "phd", "doctorate", "bsc", "msc", 
            "b.e.", "m.e.", "b.tech", "m.tech", "diploma", "certificate",
            "degree", "graduate", "undergraduate", "postgraduate",
            "mba", "engineering", "science", "arts", "commerce"
        ]
        
        # Simple extraction
        paragraphs = re.split(r'\n\s*\n', text)
        for para in paragraphs:
            if any(keyword in para.lower() for keyword in education_keywords):
                entry = {"text": para.strip()}
                
                # Try to extract year
                year_pattern = r'(19|20)\d{2}'
                years = re.findall(year_pattern, para)
                if years:
                    entry["year"] = years[0]
                    
                # More detailed extraction if NLP is available
                if self.nlp:
                    doc = self.nlp(para)
                    
                    # Look for institution
                    for ent in doc.ents:
                        if ent.label_ == "ORG" and ent.text in para:
                            entry["institution"] = ent.text
                            break
                            
                education_entries.append(entry)
                
        return education_entries
        
    def generate_summary(self, text: str, max_length: int = 250) -> str:
        """Generate a brief summary of the text"""
        if not self.is_initialized:
            self.initialize()
            
        if not self.nlp:
            # Simple fallback - first few sentences
            sentences = text.split('. ')
            if sentences:
                summary = ""
                for sent in sentences[:3]:
                    if len(summary) + len(sent) <= max_length:
                        summary += sent + ". "
                return summary.strip()
            return ""
            
        # Use spaCy for better sentence segmentation
        doc = self.nlp(text)
        sentences = list(doc.sents)
        
        if sentences:
            summary = ""
            for sent in sentences[:3]:
                if len(summary) + len(sent.text) <= max_length:
                    summary += sent.text + " "
            return summary.strip()
            
        return "" 