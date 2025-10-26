from fastapi import APIRouter, Depends, HTTPException, status, Query, Body, Path
from typing import List, Optional
from app.middleware.supabase_auth import get_authenticated_user, SupabaseUser
from app.models.models import Message as MessageModel, UserModel
from sqlalchemy.orm import Session
from app.models.database import get_db
from uuid import UUID
from datetime import datetime

router = APIRouter(prefix="/messages", tags=["Messages"])

@router.post("/")
async def send_message(
    recipient_id: UUID = Body(...),
    content: str = Body(...),
    related_job_id: Optional[UUID] = Body(None),
    related_application_id: Optional[UUID] = Body(None),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Send a message to another user.
    Available to all user roles.
    """
    # Verify recipient exists
    recipient = db.query(UserModel).filter(UserModel.id == recipient_id).first()
    
    if not recipient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipient not found"
        )
    
    # Create new message
    new_message = MessageModel(
        sender_id=user.id,
        recipient_id=recipient_id,
        content=content,
        related_job_id=related_job_id,
        related_application_id=related_application_id
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    # TODO: Send notification to recipient
    
    return {
        "message_id": str(new_message.id),
        "sent_at": new_message.created_at,
        "content": content,
        "recipient_id": str(recipient_id)
    }

@router.get("/inbox")
async def get_received_messages(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    sender_id: Optional[UUID] = None,
    unread_only: bool = False,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get messages received by the current user.
    Available to all user roles.
    """
    query = db.query(MessageModel).filter(MessageModel.recipient_id == user.id)
    
    # Apply filters
    if sender_id:
        query = query.filter(MessageModel.sender_id == sender_id)
    if unread_only:
        query = query.filter(MessageModel.is_read == False)
    
    # Get total count
    total = query.count()
    
    # Get messages with pagination
    messages = query.order_by(MessageModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    result = []
    for message in messages:
        # Get sender details
        sender = db.query(UserModel).filter(UserModel.id == message.sender_id).first()
        
        result.append({
            "id": str(message.id),
            "sender": {
                "id": str(message.sender_id),
                "name": sender.name if sender else "Unknown",
                "avatar": sender.avatar if sender else None
            },
            "content": message.content,
            "is_read": message.is_read,
            "sent_at": message.created_at,
            "related_job_id": str(message.related_job_id) if message.related_job_id else None,
            "related_application_id": str(message.related_application_id) if message.related_application_id else None
        })
    
    return {
        "messages": result,
        "total": total,
        "page": page,
        "limit": limit,
        "unread_count": db.query(MessageModel).filter(
            MessageModel.recipient_id == user.id,
            MessageModel.is_read == False
        ).count()
    }

@router.get("/sent")
async def get_sent_messages(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    recipient_id: Optional[UUID] = None,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get messages sent by the current user.
    Available to all user roles.
    """
    query = db.query(MessageModel).filter(MessageModel.sender_id == user.id)
    
    # Apply filters
    if recipient_id:
        query = query.filter(MessageModel.recipient_id == recipient_id)
    
    # Get total count
    total = query.count()
    
    # Get messages with pagination
    messages = query.order_by(MessageModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    result = []
    for message in messages:
        # Get recipient details
        recipient = db.query(UserModel).filter(UserModel.id == message.recipient_id).first()
        
        result.append({
            "id": str(message.id),
            "recipient": {
                "id": str(message.recipient_id),
                "name": recipient.name if recipient else "Unknown",
                "avatar": recipient.avatar if recipient else None
            },
            "content": message.content,
            "is_read": message.is_read,
            "sent_at": message.created_at,
            "related_job_id": str(message.related_job_id) if message.related_job_id else None,
            "related_application_id": str(message.related_application_id) if message.related_application_id else None
        })
    
    return {
        "messages": result,
        "total": total,
        "page": page,
        "limit": limit
    }

@router.get("/conversations")
async def get_conversations(
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get a list of all conversations for the current user.
    Available to all user roles.
    """
    # Get all users the current user has exchanged messages with
    sent_to = db.query(MessageModel.recipient_id).filter(MessageModel.sender_id == user.id).distinct().all()
    received_from = db.query(MessageModel.sender_id).filter(MessageModel.recipient_id == user.id).distinct().all()
    
    # Combine and deduplicate
    conversation_user_ids = set([str(user_id[0]) for user_id in sent_to + received_from])
    
    conversations = []
    for other_user_id in conversation_user_ids:
        # Get other user details
        other_user = db.query(UserModel).filter(UserModel.id == other_user_id).first()
        if not other_user:
            continue
        
        # Get last message
        last_message = db.query(MessageModel).filter(
            ((MessageModel.sender_id == user.id) & (MessageModel.recipient_id == other_user_id)) |
            ((MessageModel.sender_id == other_user_id) & (MessageModel.recipient_id == user.id))
        ).order_by(MessageModel.created_at.desc()).first()
        
        # Count unread messages
        unread_count = db.query(MessageModel).filter(
            MessageModel.sender_id == other_user_id,
            MessageModel.recipient_id == user.id,
            MessageModel.is_read == False
        ).count()
        
        conversations.append({
            "user": {
                "id": str(other_user.id),
                "name": other_user.name,
                "avatar": other_user.avatar,
                "role": other_user.role
            },
            "last_message": {
                "content": last_message.content if last_message else "",
                "sent_at": last_message.created_at if last_message else None,
                "is_from_me": str(last_message.sender_id) == user.id if last_message else False
            },
            "unread_count": unread_count
        })
    
    # Sort by last message time
    conversations.sort(key=lambda x: x["last_message"]["sent_at"] or datetime.min, reverse=True)
    
    return {"conversations": conversations}

@router.get("/conversation/{other_user_id}")
async def get_conversation_messages(
    other_user_id: UUID,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Get messages exchanged with a specific user.
    Available to all user roles.
    """
    # Verify other user exists
    other_user = db.query(UserModel).filter(UserModel.id == other_user_id).first()
    
    if not other_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Get messages exchanged between the two users
    query = db.query(MessageModel).filter(
        ((MessageModel.sender_id == user.id) & (MessageModel.recipient_id == other_user_id)) |
        ((MessageModel.sender_id == other_user_id) & (MessageModel.recipient_id == user.id))
    )
    
    # Get total count
    total = query.count()
    
    # Get messages with pagination
    messages = query.order_by(MessageModel.created_at.desc()).offset((page-1)*limit).limit(limit).all()
    
    # Mark received messages as read
    unread_messages = [
        message for message in messages 
        if str(message.recipient_id) == user.id and not message.is_read
    ]
    
    for message in unread_messages:
        message.is_read = True
    
    if unread_messages:
        db.commit()
    
    result = []
    for message in messages:
        result.append({
            "id": str(message.id),
            "is_from_me": str(message.sender_id) == user.id,
            "content": message.content,
            "sent_at": message.created_at,
            "is_read": message.is_read,
            "related_job_id": str(message.related_job_id) if message.related_job_id else None,
            "related_application_id": str(message.related_application_id) if message.related_application_id else None
        })
    
    # Return in ascending order for display
    result.reverse()
    
    return {
        "messages": result,
        "total": total,
        "page": page,
        "limit": limit,
        "other_user": {
            "id": str(other_user.id),
            "name": other_user.name,
            "avatar": other_user.avatar,
            "role": other_user.role
        }
    }

@router.put("/{message_id}/read")
async def mark_message_as_read(
    message_id: UUID,
    user: SupabaseUser = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    """
    Mark a message as read.
    Available to all user roles, but only for messages received by the current user.
    """
    message = db.query(MessageModel).filter(
        MessageModel.id == message_id,
        MessageModel.recipient_id == user.id
    ).first()
    
    if not message:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found or you are not the recipient"
        )
    
    message.is_read = True
    db.commit()
    
    return {"message": "Message marked as read"} 