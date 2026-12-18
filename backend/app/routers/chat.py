from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import ChatMessage, User, Booking
from app.schemas import ChatMessageCreate, ChatMessageResponse, UserResponse
from app.auth import get_current_user
from app.websockets import manager

router = APIRouter(
    prefix="/chat",
    tags=["Chat"]
)


# -------------------------------------------------
# SEND MESSAGE
# -------------------------------------------------

@router.post("/", response_model=ChatMessageResponse)
async def send_message(
    chat: ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check booking
    booking = (
        db.query(Booking)
        .filter(Booking.id == chat.booking_id)
        .first()
    )

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    # Only customer and assigned mechanic can chat
    if current_user.id not in [booking.user_id, booking.mechanic_id]:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to use this chat"
        )

    # Auto-resolve receiver if not provided
    if not chat.receiver_id:
        if current_user.id == booking.user_id:
            chat.receiver_id = booking.mechanic_id
        elif current_user.id == booking.mechanic_id:
            chat.receiver_id = booking.user_id
        elif current_user.role == "admin":
            chat.receiver_id = booking.user_id
            
    if not chat.receiver_id:
        raise HTTPException(
            status_code=400,
            detail="Mechanic has not been assigned to this booking yet"
        )

    # Check receiver
    if chat.receiver_id not in [booking.user_id, booking.mechanic_id]:
        raise HTTPException(
            status_code=403,
            detail="Invalid receiver for this booking"
        )

    # Create message
    new_message = ChatMessage(
        sender_id=current_user.id,
        receiver_id=chat.receiver_id,
        booking_id=chat.booking_id,
        message=chat.message
    )

    db.add(new_message)
    db.commit()
    db.refresh(new_message)

    # Send real-time message
    event_payload = {
        "event": "chat_message",
        "payload": {
            "id": new_message.id,
            "sender_id": new_message.sender_id,
            "receiver_id": new_message.receiver_id,
            "booking_id": new_message.booking_id,
            "message": new_message.message,
            "timestamp": (
                new_message.timestamp.isoformat()
                if new_message.timestamp
                else ""
            )
        }
    }

    await manager.broadcast(
        event_payload,
        chat.booking_id
    )

    return new_message


# -------------------------------------------------
# CHAT HISTORY
# -------------------------------------------------

@router.get(
    "/{booking_id}",
    response_model=List[ChatMessageResponse]
)
def get_chat_history(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id)
        .first()
    )

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    # Only customer or assigned mechanic
    if current_user.id not in [
        booking.user_id,
        booking.mechanic_id
    ]:
        raise HTTPException(
            status_code=403,
            detail="Not authorized to view this chat"
        )

    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.booking_id == booking_id)
        .order_by(ChatMessage.timestamp.asc())
        .all()
    )

    return messages


# -------------------------------------------------
# GET CHAT CONTACT
# -------------------------------------------------

@router.get(
    "/{booking_id}/contact",
    response_model=UserResponse
)
def get_chat_contact(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id)
        .first()
    )

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    contact_id = None

    # Customer → Mechanic
    if current_user.id == booking.user_id:
        contact_id = booking.mechanic_id

    # Mechanic → Customer
    elif current_user.id == booking.mechanic_id:
        contact_id = booking.user_id

    # Admin → Customer
    elif current_user.role == "admin":
        contact_id = booking.user_id

    else:
        raise HTTPException(
            status_code=403,
            detail="Not authorized to view this chat"
        )

    if not contact_id:
        raise HTTPException(
            status_code=404,
            detail="Mechanic has not been assigned yet"
        )

    contact = (
        db.query(User)
        .filter(User.id == contact_id)
        .first()
    )

    if not contact:
        raise HTTPException(
            status_code=404,
            detail="Contact not found"
        )

    return contact


# -------------------------------------------------
# WEBSOCKET
# -------------------------------------------------

@router.websocket("/ws/{booking_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    booking_id: int
):
    await manager.connect(
        websocket,
        booking_id
    )

    try:
        while True:
            # Keep WebSocket connection alive.
            # Messages are sent through POST /chat/
            await websocket.receive_text()

    except WebSocketDisconnect:
        manager.disconnect(
            websocket,
            booking_id
        )