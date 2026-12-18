from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone

from app.database import get_db
from app.models import Tracking, Booking, User, Notification, LiveLocation
from app.schemas import TrackingCreate, TrackingResponse, LiveLocationCreate, LiveLocationResponse
from app.auth import get_current_user
from app.websockets import manager
from app.push import send_push_message

router = APIRouter(
    prefix="/tracking",
    tags=["Tracking"]
)

@router.post("/", response_model=TrackingResponse)
async def add_tracking_update(tracking: TrackingCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Check if booking exists
    booking = db.query(Booking).filter(Booking.id == tracking.booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    
    # Check if user is admin, mechanic, or if user owns the booking
    if booking.user_id != current_user.id and current_user.role not in ["admin", "mechanic"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update tracking for this booking")
    
    new_tracking = Tracking(
        booking_id=tracking.booking_id,
        status=tracking.status,
        description=tracking.description,
        timestamp=datetime.now(timezone.utc)
    )
    
    # Update booking status and current_stage
    booking.status = tracking.status
    booking.current_stage = tracking.status
    
    db.add(new_tracking)
    
    user = db.query(User).filter(User.id == booking.user_id).first()
    if user:
        new_notification = Notification(
            user_id=user.id,
            message=f"Your vehicle status has been updated to: {tracking.status}"
        )
        db.add(new_notification)
        
    db.commit()
    db.refresh(new_tracking)
    
    if user and user.expo_push_token:
        try:
            send_push_message(str(user.expo_push_token), f"Your vehicle status is now: {tracking.status}")
        except Exception as e:
            print(f"Push error: {e}")
    
    # Broadcast to websocket using JSON event contract
    event_payload = {
        "event": "status_updated",
        "payload": {
            "booking_id": tracking.booking_id,
            "status": tracking.status,
            "description": tracking.description,
            "timestamp": new_tracking.timestamp.isoformat() if new_tracking.timestamp else datetime.now(timezone.utc).isoformat()
        }
    }
    await manager.broadcast(event_payload, tracking.booking_id)
    
    return new_tracking

@router.websocket("/ws/{booking_id}")
async def websocket_tracking(websocket: WebSocket, booking_id: int):
    await manager.connect(websocket, booking_id)
    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, booking_id)

@router.get("/{booking_id}", response_model=List[TrackingResponse])
def get_tracking_history(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
        
    if booking.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view tracking for this booking")

    tracking_updates = db.query(Tracking).filter(Tracking.booking_id == booking_id).order_by(Tracking.timestamp.desc()).all()
    return tracking_updates

@router.post("/{booking_id}/location", response_model=LiveLocationResponse)
async def add_location_update(booking_id: int, location: LiveLocationCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
        
    new_location = LiveLocation(
        booking_id=booking_id,
        latitude=location.latitude,
        longitude=location.longitude,
        timestamp=datetime.now(timezone.utc)
    )
    
    db.add(new_location)
    db.commit()
    db.refresh(new_location)
    
    # Broadcast to websocket using JSON event contract
    event_payload = {
        "event": "location_ping",
        "payload": {
            "booking_id": booking_id,
            "lat": location.latitude,
            "lng": location.longitude,
            "timestamp": new_location.timestamp.isoformat() if new_location.timestamp else datetime.now(timezone.utc).isoformat()
        }
    }
    await manager.broadcast(event_payload, booking_id)
    
    return new_location
