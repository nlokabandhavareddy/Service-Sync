import stripe
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from typing import List
import os

from app.database import get_db
from app.models import Payment, Booking, User, Invoice
from app.schemas import PaymentCreate, PaymentResponse
from app.auth import get_current_user

router = APIRouter(
    prefix="/payments",
    tags=["Payments"]
)

# You can set your real Stripe Secret Key here or in .env
stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "sk_test_placeholder_key_will_fail")

@router.post("/create-checkout-session")
def create_checkout_session(payment: PaymentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == payment.booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
        
    if booking.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to pay for this booking")
    
    existing_payment = db.query(Payment).filter(Payment.booking_id == payment.booking_id).first()
    if existing_payment:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment already exists for this booking")
    
    # Check if a real key is provided
    if stripe.api_key and stripe.api_key != "sk_test_placeholder_key_will_fail":
        try:
            session = stripe.checkout.Session.create(
                payment_method_types=['card'],
                line_items=[{
                    'price_data': {
                        'currency': 'usd',
                        'product_data': {
                            'name': f'Service Invoice #{payment.booking_id}',
                        },
                        'unit_amount': int(payment.amount * 100),
                    },
                    'quantity': 1,
                }],
                mode='payment',
                success_url=f"http://localhost:8000/payments/success?session_id={{CHECKOUT_SESSION_ID}}&booking_id={payment.booking_id}",
                cancel_url=f"http://localhost:8081/payment",
            )
            return {"checkout_url": session.url}
        except Exception as e:
            # Fallback to mock redirect if Stripe error
            print("Stripe Error:", e)
            return {"checkout_url": f"http://localhost:8000/payments/success?booking_id={payment.booking_id}&mock=true"}
    else:
        # Mock behavior because we don't have a real key yet
        return {"checkout_url": f"http://localhost:8000/payments/success?booking_id={payment.booking_id}&mock=true"}

@router.get("/success")
def payment_success(booking_id: int, session_id: str = None, mock: str = None, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if booking:
        booking.status = "Completed"
        
        # Create payment record
        existing_payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
        if not existing_payment:
            new_payment = Payment(
                booking_id=booking_id,
                amount=0.0, # Would get from session or invoice
                status="Completed",
                payment_method="Stripe",
                transaction_id=session_id or "TXN_MOCK"
            )
            db.add(new_payment)
            
            invoice = db.query(Invoice).filter(Invoice.booking_id == booking_id).first()
            if invoice:
                invoice.status = "Paid"
                new_payment.amount = invoice.grand_total
            
        db.commit()
        
    # Redirect back to the frontend tracking page
    return RedirectResponse(url=f"http://localhost:8081/tracking?booking_id={booking_id}")


@router.get("/{booking_id}", response_model=PaymentResponse)
def get_payment(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
        
    if booking.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view payment for this booking")

    payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")
        
    return payment
