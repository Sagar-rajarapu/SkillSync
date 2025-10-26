from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.models.models import Notification as NotificationModel
from sqlalchemy.orm import Session
from app.models.database import get_db
from uuid import UUID
from datetime import datetime

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("/")
async def get_notifications(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    unread_only: bool = False,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get notifications for the current user.
    Available to all user roles.
    """
    query = db.query(NotificationModel).filter(NotificationModel.user_id == user.id)
    
    # Apply filters
    if unread_only:
        query = query.filter(NotificationModel.is_read == False)
    
    # Get total count
    total = query.count()
    unread_count = db.query(NotificationModel).filter(
        NotificationModel.user_id == user.id,
        NotificationModel.is_read == False
    ).count()
    
    # Get notifications with pagination
    notifications = query.order_by(NotificationModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    result = []
    for notification in notifications:
        result.append({
            "id": str(notification.id),
            "message": notification.message,
            "type": notification.type,
            "related_id": notification.related_id,
            "is_read": notification.is_read,
            "created_at": notification.created_at
        })
    
    return {
        "notifications": result,
        "total": total,
        "unread_count": unread_count,
        "page": page,
        "limit": limit
    }

@router.put("/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Mark a notification as read.
    Available to all user roles, but only for their own notifications.
    """
    notification = db.query(NotificationModel).filter(
        NotificationModel.id == notification_id,
        NotificationModel.user_id == user.id
    ).first()
    
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or does not belong to you"
        )
    
    notification.is_read = True
    db.commit()
    
    return {"message": "Notification marked as read"}

@router.put("/read-all")
async def mark_all_notifications_as_read(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Mark all notifications as read.
    Available to all user roles, but only for their own notifications.
    """
    db.query(NotificationModel).filter(
        NotificationModel.user_id == user.id,
        NotificationModel.is_read == False
    ).update({"is_read": True})
    
    db.commit()
    
    return {"message": "All notifications marked as read"}

@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Delete a notification.
    Available to all user roles, but only for their own notifications.
    """
    notification = db.query(NotificationModel).filter(
        NotificationModel.id == notification_id,
        NotificationModel.user_id == user.id
    ).first()
    
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or does not belong to you"
        )
    
    db.delete(notification)
    db.commit()
    
    return {"message": "Notification deleted"}

@router.delete("/clear-all")
async def clear_all_notifications(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Delete all notifications.
    Available to all user roles, but only for their own notifications.
    """
    db.query(NotificationModel).filter(
        NotificationModel.user_id == user.id
    ).delete()
    
    db.commit()
    
    return {"message": "All notifications cleared"} 