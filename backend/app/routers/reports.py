from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
import os
from fpdf import FPDF

from app.database import get_db
from app.models import Booking, Payment, User
from app.auth import get_current_user

router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)

@router.get("/summary")
def get_summary_report(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Simple role check for admin
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    
    total_bookings = db.query(func.count(Booking.id)).scalar()
    total_users = db.query(func.count(User.id)).scalar()
    
    # Calculate total revenue
    total_revenue = db.query(func.sum(Payment.amount)).filter(Payment.status == "Completed").scalar() or 0.0
    
    # Bookings by status
    status_counts = db.query(Booking.status, func.count(Booking.id)).group_by(Booking.status).all()
    status_summary = {status: count for status, count in status_counts}
    
    return {
        "total_bookings": total_bookings,
        "total_users": total_users,
        "total_revenue": total_revenue,
        "bookings_by_status": status_summary
    }

REPORTS_DIR = "app/reports_output"
os.makedirs(REPORTS_DIR, exist_ok=True)

@router.get("/invoice/{booking_id}")
def generate_invoice(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
        
    payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
    
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", size=15)
    pdf.cell(200, 10, text=f"Invoice for Booking #{booking_id}", ln=True, align='C')
    pdf.ln(10)
    
    pdf.set_font("Helvetica", size=12)
    customer_name = booking.user.name if booking.user else "Unknown"
    pdf.cell(200, 10, text=f"Customer: {customer_name}", ln=True)
    if booking.vehicle:
        pdf.cell(200, 10, text=f"Vehicle: {booking.vehicle.make} {booking.vehicle.model} ({booking.vehicle.license_plate})", ln=True)
    pdf.cell(200, 10, text=f"Service Type: {booking.service_type}", ln=True)
    pdf.cell(200, 10, text=f"Date: {booking.date.strftime('%Y-%m-%d') if booking.date else 'Unknown'}", ln=True)
    pdf.ln(5)
    
    if payment:
        gst = payment.amount * 0.18
        total = payment.amount + gst
        pdf.cell(200, 10, text=f"Subtotal: ${payment.amount:.2f}", ln=True)
        pdf.cell(200, 10, text=f"GST (18%): ${gst:.2f}", ln=True)
        pdf.cell(200, 10, text=f"Total: ${total:.2f}", ln=True)
        pdf.cell(200, 10, text=f"Status: {payment.status}", ln=True)
    else:
        pdf.cell(200, 10, text="Payment: Pending", ln=True)
        
    file_path = os.path.join(REPORTS_DIR, f"invoice_{booking_id}.pdf")
    pdf.output(file_path)
    
    return FileResponse(file_path, media_type='application/pdf', filename=f"invoice_{booking_id}.pdf")
