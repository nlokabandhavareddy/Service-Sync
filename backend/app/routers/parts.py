from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import PartUsed, Booking, User
from app.schemas import PartUsedCreate, PartUsedResponse
from app.auth import get_current_user

router = APIRouter(
    prefix="/parts",
    tags=["Parts"]
)

@router.post("/", response_model=PartUsedResponse)
def add_part(part: PartUsedCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "mechanic" and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    booking = db.query(Booking).filter(Booking.id == part.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    total_price = part.quantity * part.price_per_unit
    new_part = PartUsed(
        booking_id=part.booking_id,
        name=part.name,
        quantity=part.quantity,
        price_per_unit=part.price_per_unit,
        total_price=total_price
    )
    
    db.add(new_part)
    db.commit()
    db.refresh(new_part)
    
    return new_part

@router.get("/booking/{booking_id}", response_model=List[PartUsedResponse])
def get_booking_parts(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    parts = db.query(PartUsed).filter(PartUsed.booking_id == booking_id).order_by(PartUsed.added_at.asc()).all()
    return parts
