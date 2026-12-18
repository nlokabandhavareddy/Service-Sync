from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Vehicle, Booking, Invoice
from app.schemas import UserResponse, VehicleResponse, BookingResponse, BookingCreate, UserCreate
from app.auth import get_current_user, hash_password
from sqlalchemy import func

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)

# Optional wrapper to strictly ensure admin role
def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Admin privileges required"
        )
    return current_user


@router.get("/users", response_model=List[UserResponse])
def get_all_users(db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    return db.query(User).all()


@router.get("/vehicles", response_model=List[VehicleResponse])
def get_all_vehicles(db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    return db.query(Vehicle).all()


# We will return custom JSON for bookings so it includes customer name and date easily for the frontend
@router.get("/bookings")
def get_all_bookings(db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    bookings = db.query(Booking).all()
    results = []
    for b in bookings:
        results.append({
            "id": b.id,
            "customer": b.user.name if b.user else "Unknown",
            "vehicle": f"{b.vehicle.make} {b.vehicle.model}" if b.vehicle else "Unknown",
            "date": b.date.strftime("%d %b %Y") if b.date else "Unknown",
            "status": b.status,
            "service_type": b.service_type
        })
    return results


@router.put("/bookings/{id}/status")
def update_booking_status(id: int, status_update: str, db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    booking = db.query(Booking).filter(Booking.id == id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    
    booking.status = status_update
    db.commit()
    db.refresh(booking)
    return {"message": "Booking status updated successfully", "status": booking.status}


@router.get("/analytics")
def get_analytics(db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    # Calculate total revenue from paid invoices
    total_revenue = db.query(func.sum(Invoice.grand_total)).filter(Invoice.status == "Paid").scalar() or 0.0
    
    # Calculate active jobs (anything not Completed)
    active_jobs = db.query(func.count(Booking.id)).filter(Booking.status != "Completed").scalar() or 0
    
    # Calculate completed jobs
    completed_jobs = db.query(func.count(Booking.id)).filter(Booking.status == "Completed").scalar() or 0
    
    # Count mechanics
    active_mechanics = db.query(func.count(User.id)).filter(User.role == "mechanic").scalar() or 0

    return {
        "revenue": total_revenue,
        "active_jobs": active_jobs,
        "completed_jobs": completed_jobs,
        "active_mechanics": active_mechanics
    }


@router.get("/reports")
def get_reports(db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    # A simple report showing all paid invoices and their booking details
    invoices = db.query(Invoice).filter(Invoice.status == "Paid").all()
    reports = []
    for inv in invoices:
        reports.append({
            "invoice_id": inv.id,
            "booking_id": inv.booking_id,
            "date": inv.created_at.strftime("%Y-%m-%d") if inv.created_at else "Unknown",
            "labor": inv.total_labor,
            "parts": inv.total_parts,
            "tax": inv.tax,
            "total": inv.grand_total
        })
    return reports


@router.post("/mechanics", response_model=UserResponse)
def create_mechanic(mechanic: UserCreate, db: Session = Depends(get_db), current_admin: User = Depends(get_admin_user)):
    existing = db.query(User).filter(User.email == mechanic.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = hash_password(mechanic.password)
    new_user = User(
        name=mechanic.name,
        email=mechanic.email,
        phone=mechanic.phone,
        password=hashed_password,
        role="mechanic"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

