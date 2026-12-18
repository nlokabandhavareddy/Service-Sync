from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Approval, Booking, User
from app.schemas import ApprovalCreate, ApprovalResponse, ApprovalUpdate
from app.auth import get_current_user
from app.websockets import manager

router = APIRouter(
    prefix="/approvals",
    tags=["Approvals"]
)

@router.post("/", response_model=ApprovalResponse)
async def create_approval(approval: ApprovalCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "mechanic" and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    booking = db.query(Booking).filter(Booking.id == approval.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    new_approval = Approval(
        booking_id=approval.booking_id,
        mechanic_id=current_user.id,
        title=approval.title,
        description=approval.description,
        cost=approval.cost,
        photo_url=approval.photo_url,
        status="Pending"
    )
    
    db.add(new_approval)
    db.commit()
    db.refresh(new_approval)
    
    # Broadcast to websocket
    event_payload = {
        "event": "approval_requested",
        "payload": {
            "id": new_approval.id,
            "booking_id": new_approval.booking_id,
            "title": new_approval.title,
            "description": new_approval.description,
            "cost": new_approval.cost,
            "photo_url": new_approval.photo_url,
            "status": new_approval.status,
            "created_at": new_approval.created_at.isoformat() if new_approval.created_at else ""
        }
    }
    await manager.broadcast(event_payload, approval.booking_id)
    
    return new_approval

@router.put("/{id}", response_model=ApprovalResponse)
async def update_approval(id: int, approval_update: ApprovalUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    approval = db.query(Approval).filter(Approval.id == id).first()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
        
    # Check if user owns the booking
    booking = db.query(Booking).filter(Booking.id == approval.booking_id).first()
    if booking.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    approval.status = approval_update.status
    db.commit()
    db.refresh(approval)
    
    # Broadcast to websocket
    event_payload = {
        "event": "approval_responded",
        "payload": {
            "id": approval.id,
            "booking_id": approval.booking_id,
            "status": approval.status,
        }
    }
    await manager.broadcast(event_payload, approval.booking_id)
    
    return approval

@router.get("/booking/{booking_id}", response_model=List[ApprovalResponse])
def get_booking_approvals(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    approvals = db.query(Approval).filter(Approval.booking_id == booking_id).order_by(Approval.created_at.desc()).all()
    return approvals
