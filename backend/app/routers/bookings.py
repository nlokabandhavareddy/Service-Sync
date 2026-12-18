from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Booking, Vehicle, User
from app.schemas import BookingCreate, BookingResponse
from app.auth import get_current_user

router = APIRouter(
    prefix="/bookings",
    tags=["Bookings"]
)

@router.post("/", response_model=BookingResponse)
def create_booking(booking: BookingCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify the vehicle belongs to the user
    vehicle = db.query(Vehicle).filter(Vehicle.id == booking.vehicle_id, Vehicle.user_id == current_user.id).first()
    if not vehicle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found or does not belong to you")
    
    from datetime import timedelta
    
    new_booking = Booking(
        user_id=current_user.id,
        vehicle_id=booking.vehicle_id,
        service_type=booking.service_type,
        date=booking.date,
        notes=booking.notes,
        estimated_completion=booking.date + timedelta(days=2)
    )
    
    db.add(new_booking)
    db.commit()
    db.refresh(new_booking)
    return new_booking

@router.get("/", response_model=List[BookingResponse])
def get_user_bookings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    bookings = db.query(Booking).filter(Booking.user_id == current_user.id).all()
    return bookings

@router.get("/mechanic", response_model=List[BookingResponse])
def get_mechanic_bookings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "mechanic" and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    # Return bookings assigned to this mechanic OR unassigned pending bookings
    bookings = db.query(Booking).filter(
        (Booking.mechanic_id == current_user.id) | 
        ((Booking.mechanic_id == None) & (Booking.status == 'Pending'))
    ).all()
    return bookings

@router.put("/{id}/accept", response_model=BookingResponse)
def accept_booking(id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "mechanic":
        raise HTTPException(status_code=403, detail="Only mechanics can accept bookings")
        
    booking = db.query(Booking).filter(Booking.id == id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
        
    if booking.mechanic_id is not None and booking.mechanic_id != current_user.id:
        raise HTTPException(status_code=400, detail="Booking is already assigned to another mechanic")
        
    booking.mechanic_id = current_user.id
    booking.status = "Received"
    booking.current_stage = "Received"
    db.commit()
    db.refresh(booking)
    
    # Normally we should also log a tracking update here, but we can rely on the frontend to call the tracking endpoint or just let this be sufficient.
    
    return booking

@router.get("/admin", response_model=List[BookingResponse])
def get_all_bookings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    bookings = db.query(Booking).all()
    return bookings

@router.get("/{id}", response_model=BookingResponse)
def get_booking(id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == id, Booking.user_id == current_user.id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    return booking

@router.put("/{id}", response_model=BookingResponse)
def update_booking(id: int, booking_update: BookingCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == id, Booking.user_id == current_user.id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    
    # Verify new vehicle if changed
    if booking.vehicle_id != booking_update.vehicle_id:
        vehicle = db.query(Vehicle).filter(Vehicle.id == booking_update.vehicle_id, Vehicle.user_id == current_user.id).first()
        if not vehicle:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found or does not belong to you")
        booking.vehicle_id = booking_update.vehicle_id

    booking.service_type = booking_update.service_type
    booking.date = booking_update.date
    booking.notes = booking_update.notes
    
    if booking_update.mechanic_id is not None:
        booking.mechanic_id = booking_update.mechanic_id
    
    db.commit()
    db.refresh(booking)
    return booking

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_booking(id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == id, Booking.user_id == current_user.id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    
    db.delete(booking)
    db.commit()
    return None
