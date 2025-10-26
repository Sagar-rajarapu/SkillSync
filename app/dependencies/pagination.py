from fastapi import Query
from pydantic import BaseModel
from typing import Generic, TypeVar, List, Optional, Dict, Any

# Type variable for paginated items
T = TypeVar('T')

class PaginationParams:
    """
    Standard pagination parameters for all list endpoints.
    
    Use as a FastAPI dependency to provide consistent pagination across the API.
    """
    def __init__(
        self,
        page: int = Query(1, ge=1, description="Page number, starting from 1"),
        limit: int = Query(20, ge=1, le=100, description="Number of items per page"),
        sort_by: Optional[str] = Query(None, description="Field to sort by"),
        sort_order: Optional[str] = Query("asc", description="Sort order (asc or desc)")
    ):
        self.page = page
        self.limit = limit
        self.sort_by = sort_by
        self.sort_order = sort_order
        
    @property
    def offset(self) -> int:
        """Calculate SQL offset based on page and limit"""
        return (self.page - 1) * self.limit
        
    def to_dict(self) -> Dict[str, Any]:
        """Convert parameters to dictionary for queries"""
        return {
            "offset": self.offset,
            "limit": self.limit,
            "sort_by": self.sort_by,
            "sort_order": self.sort_order
        }

class PaginatedResponse(BaseModel, Generic[T]):
    """
    Standard response model for paginated data.
    
    Use as a response_model for endpoints that return paginated lists.
    """
    items: List[T]
    total: int
    page: int
    limit: int
    pages: int
    
    @classmethod
    def create(cls, items: List[T], total: int, params: PaginationParams):
        """Create a paginated response from items, total count, and pagination parameters"""
        pages = (total + params.limit - 1) // params.limit if params.limit > 0 else 0
        return cls(
            items=items,
            total=total,
            page=params.page,
            limit=params.limit,
            pages=pages
        ) 