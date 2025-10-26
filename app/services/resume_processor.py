import PyPDF2
import docx
import json
import logging
from io import BytesIO
from typing import Dict, Any, List, Optional
from fastapi import UploadFile, HTTPException
import os
import re
import io
from datetime import datetime
from app.core.config import settings
import numpy as np

logger = logging.getLogger(__name__)

# Try to import ML model, but make it optional
try:
    from app.services.ml_models import MLModel
    HAS_ML_LIBRARIES = True
except ImportError:
    HAS_ML_LIBRARIES = False
    MLModel = None

class ResumeProcessor:
    """Simple resume processing service without ML capabilities"""

    def __init__(self):
        """Initialize basic resume processor"""
        # Load skills dictionary (doesn't require ML)
        self.skills = self._load_skills_dictionary()
        logger.info(f"Loaded {len(self.skills)} skills for basic matching")
        
        # Common education keywords
        self.education_keywords = [
            "bachelor", "master", "phd", "doctorate", "bsc", "msc", 
            "b.e.", "m.e.", "b.tech", "m.tech", "diploma", "certificate",
            "degree", "graduate", "undergraduate", "postgraduate"
        ]
        
    def _load_skills_dictionary(self) -> List[str]:
        """Load skills dictionary from file or return default skills"""
        try:
            skills_path = os.path.join(os.path.dirname(__file__), "../data/skills.txt")
            if os.path.exists(skills_path):
                with open(skills_path, 'r', encoding='utf-8') as f:
                    return [line.strip().lower() for line in f if line.strip()]
            else:
                # Default skills list if file not found
                return [
                    "python", "java", "javascript", "react", "angular", "vue", 
                    "node.js", "django", "flask", "fastapi", "spring", "express", 
                    "sql", "nosql", "mongodb", "postgresql", "mysql", "aws", 
                    "docker", "kubernetes", "git"
                ]
        except Exception as e:
            logger.error(f"Error loading skills dictionary: {str(e)}")
            return []

    async def extract_text(self, file: UploadFile) -> str:
        """Extract text from resume file (PDF, DOCX)"""
        try:
            # Reset file position to the beginning
            await file.seek(0)
            
            content = await file.read()
            file_extension = os.path.splitext(file.filename)[1].lower()
            
            if file_extension == '.pdf':
                return self._extract_from_pdf(content)
            elif file_extension in ['.docx', '.doc']:
                return self._extract_from_docx(content)
            else:
                return f"Unsupported file type: {file_extension}"
        except Exception as e:
            logger.error(f"Error extracting text: {str(e)}")
            return f"Error processing file: {str(e)}"
        finally:
            try:
                await file.seek(0)  # Reset file pointer
            except Exception:
                pass

    def _extract_from_pdf(self, content: bytes) -> str:
        """Extract text from PDF file"""
        try:
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(content))
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text() or ""
            return text
        except Exception as e:
            logger.error(f"Error extracting from PDF: {str(e)}")
            return "Error extracting text from PDF file"

    def _extract_from_docx(self, content: bytes) -> str:
        """Extract text from DOCX file"""
        try:
            doc = docx.Document(io.BytesIO(content))
            return " ".join([para.text for para in doc.paragraphs])
        except Exception as e:
            logger.error(f"Error extracting from DOCX: {str(e)}")
            return "Error extracting text from DOCX file"
    
    async def process_resume(self, file: UploadFile) -> Dict[str, Any]:
        """Basic resume processing without ML features"""
        # Extract text
        text = await self.extract_text(file)
        
        # Extract basic information using regex
        parsed_data = {
            "contact_info": self._extract_contact_info(text),
            "skills": self._extract_skills(text),
            "education": self._extract_education(text),
            "summary": self._generate_summary(text)
        }
        
        return {
            "extracted_text": text[:1000] + "..." if len(text) > 1000 else text,
            "parsed_data": parsed_data,
            "file_type": file.content_type,
            "note": "Processed without ML capabilities - limited analysis available"
        }
    
    def _extract_contact_info(self, text: str) -> Dict[str, Any]:
        """Extract contact information using regex"""
        contact_info = {
            "name": None,
            "email": None,
            "phone": None,
            "linkedin": None,
            "github": None
        }
        
        # Extract email
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        emails = re.findall(email_pattern, text)
        if emails:
            contact_info["email"] = emails[0]
        
        # Extract phone
        phone_pattern = r'(\+\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})'
        phones = re.findall(phone_pattern, text)
        if phones:
            contact_info["phone"] = ''.join(phones[0]).strip()
        
        # Extract LinkedIn
        linkedin_pattern = r'linkedin\.com/in/[A-Za-z0-9_-]+'
        linkedin = re.findall(linkedin_pattern, text)
        if linkedin:
            contact_info["linkedin"] = linkedin[0]
        
        # Extract GitHub
        github_pattern = r'github\.com/[A-Za-z0-9_-]+'
        github = re.findall(github_pattern, text)
        if github:
            contact_info["github"] = github[0]
        
        return contact_info
        
    def _extract_skills(self, text: str) -> List[str]:
        """Extract skills using basic pattern matching"""
        text_lower = text.lower()
        matched_skills = []
        
        # Match against our skills list
        for skill in self.skills:
            # Use word boundary to avoid partial matches
            if re.search(r'\b' + re.escape(skill) + r'\b', text_lower):
                matched_skills.append(skill)
                
        return matched_skills
        
    def _extract_education(self, text: str) -> List[Dict[str, Any]]:
        """Extract education information using regex patterns"""
        education_entries = []
        text_lower = text.lower()
        
        # Check for common education keywords
        for keyword in self.education_keywords:
            if keyword in text_lower:
                # Find sentences containing education keywords
                sentences = re.split(r'[.!?]', text)
                for sentence in sentences:
                    if keyword in sentence.lower():
                        education_entries.append({
                            "degree": sentence.strip(),
                            "institution": None,
                            "year": None
                        })
                        
        # Look for years (typically graduation years)
        year_pattern = r'\b(19|20)\d{2}\b'
        years = re.findall(year_pattern, text)
        
        # If we found education entries and years, try to associate them
        if education_entries and years:
            for i, entry in enumerate(education_entries):
                if i < len(years):
                    education_entries[i]["year"] = years[i]
                    
        return education_entries
        
    def _generate_summary(self, text: str) -> str:
        """Generate a simple summary of the resume text"""
        # Just return the first 200 characters as a summary
        summary = text[:200].replace('\n', ' ').strip()
        if len(text) > 200:
            summary += "..."
        return summary
    
    def parse_resume(self, text: str) -> Dict[str, Any]:
        """Parse resume text and extract structured information"""
        parsed_data = {
            "contact_info": self._extract_contact_info(text),
            "skills": self._extract_skills(text),
            "education": self._extract_education(text),
            "experience": self._extract_experience(text),
            "summary": self._generate_summary(text)
        }
        
        return parsed_data
    
    def _extract_experience(self, text: str) -> List[Dict[str, Any]]:
        """Extract work experience information using regex patterns"""
        experience_entries = []
        
        # Look for experience sections using common headers
        experience_headers = ["experience", "work experience", "employment", "work history"]
        
        # Try to find experience section
        experience_section = ""
        lines = text.split('\n')
        in_experience_section = False
        
        for line in lines:
            line_lower = line.lower().strip()
            
            # Check if this is an experience header
            if any(header in line_lower for header in experience_headers):
                in_experience_section = True
                continue
                
            # Check if we've reached another section
            if in_experience_section and line_lower and len(line_lower) < 30 and line_lower.endswith(':'):
                in_experience_section = False
                
            if in_experience_section:
                experience_section += line + "\n"
        
        # If we found an experience section, try to extract job entries
        if experience_section:
            # Look for company names and job titles
            job_pattern = r'(?i)(.*?)\s*(?:at|@|,)\s*(.*?)(?:\s*\((\d{4}(?:\s*-\s*(?:\d{4}|present|current))?)\))?$'
            
            for line in experience_section.split('\n'):
                if len(line.strip()) > 10:  # Ignore short lines
                    match = re.search(job_pattern, line.strip())
                    if match:
                        title, company, duration = match.groups()
                        experience_entries.append({
                            "title": title.strip() if title else "Unknown Position",
                            "company": company.strip() if company else "Unknown Company",
                            "duration": duration.strip() if duration else None
                        })
        
        # If no structured entries found, return a simple experience object with estimated years
        if not experience_entries:
            # Try to estimate years of experience from the text
            year_pattern = r'\b(19|20)\d{2}\b'
            years = re.findall(year_pattern, text)
            
            if years and len(years) >= 2:
                years = [int(y) for y in years]
                current_year = datetime.now().year
                earliest_year = min(years)
                
                # Calculate experience (cap at current year)
                if earliest_year < current_year - 50:  # Ignore very old years (likely not work-related)
                    earliest_year = min([y for y in years if y > current_year - 50])
                    
                exp_years = current_year - earliest_year
                return [{"years": min(exp_years, 40)}]  # Cap at 40 years
            
            return [{"years": 0}]
            
        return experience_entries
    
    async def match_resume_to_job(self, resume_text: str, job_description: str) -> Dict[str, Any]:
        """Basic resume-to-job matching without ML"""
        # Basic result structure
        result = {
            "match_score": 0.5,  # Default middle score
            "skills_match": {"matched": [], "missing": []},
            "recommendations": ["ML features disabled. Providing basic results only."]
        }
        
        # Extract skills from both texts
        resume_skills = self._extract_skills(resume_text)
        job_skills = self._extract_skills(job_description)
        
        # Find matching and missing skills
        matched_skills = [skill for skill in resume_skills if skill in job_skills]
        missing_skills = [skill for skill in job_skills if skill not in resume_skills]
        
        result["skills_match"]["matched"] = matched_skills
        result["skills_match"]["missing"] = missing_skills
        
        # Calculate basic match score based on skills overlap
        if job_skills:
            match_ratio = len(matched_skills) / len(job_skills)
            result["match_score"] = min(max(match_ratio, 0.0), 1.0)
        
        # Generate simple recommendations
        if missing_skills:
            if len(missing_skills) > 3:
                result["recommendations"].append(f"Consider adding these skills: {', '.join(missing_skills[:3])} and others")
            else:
                result["recommendations"].append(f"Consider adding these skills: {', '.join(missing_skills)}")
        
        return result

def process_resume():
    return {"message": "Resume processed"}
