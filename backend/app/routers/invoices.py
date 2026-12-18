from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Invoice, Booking, User
from app.schemas import InvoiceCreate, InvoiceResponse
from app.auth import get_current_user
from app.websockets import manager

router = APIRouter(
    prefix="/invoices",
    tags=["Invoices"]
)

@router.post("/", response_model=InvoiceResponse)
async def create_invoice(invoice: InvoiceCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin" and current_user.role != "mechanic":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    booking = db.query(Booking).filter(Booking.id == invoice.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
        
    # Check if invoice already exists
    existing = db.query(Invoice).filter(Invoice.booking_id == invoice.booking_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Invoice already exists for this booking")

    grand_total = invoice.total_labor + invoice.total_parts + invoice.tax
    new_invoice = Invoice(
        booking_id=invoice.booking_id,
        total_labor=invoice.total_labor,
        total_parts=invoice.total_parts,
        tax=invoice.tax,
        grand_total=grand_total,
        status="Unpaid"
    )
    
    db.add(new_invoice)
    db.commit()
    db.refresh(new_invoice)
    
    # Broadcast to websocket
    event_payload = {
        "event": "invoice_ready",
        "payload": {
            "id": new_invoice.id,
            "booking_id": new_invoice.booking_id,
            "grand_total": new_invoice.grand_total,
            "status": new_invoice.status,
            "created_at": new_invoice.created_at.isoformat() if new_invoice.created_at else ""
        }
    }
    await manager.broadcast(event_payload, invoice.booking_id)
    
    return new_invoice

@router.get("/booking/{booking_id}", response_model=InvoiceResponse)
def get_booking_invoice(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    invoice = db.query(Invoice).filter(Invoice.booking_id == booking_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice
