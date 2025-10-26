from pydantic import BaseSettings

class MLConfig(BaseSettings):
    # Model Paths
    BERT_MODEL_PATH: str = "all-MiniLM-L6-v2"
    SPACY_MODEL: str = "en_core_web_sm"
    
    # ML Parameters
    EMBEDDING_DIMENSION: int = 384
    MAX_SEQUENCE_LENGTH: int = 512
    BATCH_SIZE: int = 32
    
    # Similarity Settings
    MIN_SIMILARITY_SCORE: float = 0.6
    TOP_K_CANDIDATES: int = 10
    
    # Feature Weights
    WEIGHTS = {
        "skills_match": 0.4,
        "experience_match": 0.3,
        "education_match": 0.2,
        "overall_similarity": 0.1
    }

    class Config:
        env_file = ".env"
