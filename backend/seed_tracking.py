from sqlalchemy.orm import Session
from app.database import engine
from app.models import Base, User, Vehicle, Booking, Tracking
from datetime import datetime, timezone, timedelta

def seed_tracking():
    with Session(engine) as db:
        cust = db.query(User).filter(User.email == "test@servicesync.com").first()
        mech = db.query(User).filter(User.email == "emp-1042").first()
        
        if not cust:
            print("Customer not found! Did you run seed.py?")
            return
            
        vehicle = db.query(Vehicle).filter(Vehicle.user_id == cust.id).first()
        if not vehicle:
            vehicle = Vehicle(
                user_id=cust.id,
                make="Toyota",
                model="Camry",
                year=2020,
                license_plate="XYZ-1234"
            )
            db.add(vehicle)
            db.commit()
            db.refresh(vehicle)
            
        booking = db.query(Booking).filter(Booking.user_id == cust.id).first()
        if not booking:
            booking = Booking(
                user_id=cust.id,
                vehicle_id=vehicle.id,
                mechanic_id=mech.id if mech else None,
                service_type="Full Service",
                date=datetime.now(timezone.utc),
                status="In Repair",
                current_stage="In Repair",
                notes="Mock booking"
            )
            db.add(booking)
            db.commit()
            db.refresh(booking)
            
        # Check if tracking exists
        tracking = db.query(Tracking).filter(Tracking.booking_id == booking.id).first()
        if not tracking:
            t1 = Tracking(
                booking_id=booking.id,
                status="Received",
                description="Vehicle received at the service center.",
                timestamp=datetime.now(timezone.utc) - timedelta(hours=2)
            )
            t2 = Tracking(
                booking_id=booking.id,
                status="Inspection",
                description="Mechanic is inspecting the vehicle.",
                timestamp=datetime.now(timezone.utc) - timedelta(hours=1)
            )
            t3 = Tracking(
                booking_id=booking.id,
                status="In Repair",
                description="Replacing the oil filter and brake pads.",
                timestamp=datetime.now(timezone.utc)
            )
            db.add_all([t1, t2, t3])
            db.commit()
            print("Successfully added mock vehicle, booking, and tracking service data.")
        else:
            print("Tracking data already exists for this booking.")

if __name__ == "__main__":
    seed_tracking()
