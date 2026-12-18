from sqlalchemy.orm import Session
from app.database import engine
from app.models import Base, User
from app.auth import hash_password

def seed_db():
    Base.metadata.create_all(bind=engine)
    with Session(engine) as db:
        # Check if user exists
        existing_admin = db.query(User).filter(User.email == "admin@servicesync.com").first()
        if not existing_admin:
            admin = User(
                name="Admin User",
                email="admin@servicesync.com",
                phone="1234567890",
                password=hash_password("admin123"),
                role="admin"
            )
            db.add(admin)
            
        existing_cust = db.query(User).filter(User.email == "test@servicesync.com").first()
        if not existing_cust:
            cust = User(
                name="Test Customer",
                email="test@servicesync.com",
                phone="0987654321",
                password=hash_password("password123"),
                role="customer"
            )
            db.add(cust)

        existing_mechanic = db.query(User).filter(User.email == "emp-1042").first()
        if not existing_mechanic:
            mechanic = User(
                name="John Mechanic",
                email="emp-1042",
                phone="1122334455",
                password=hash_password("password123"),
                role="mechanic"
            )
            db.add(mechanic)
            
        db.commit()
        print("Database seeded with test users!")

if __name__ == "__main__":
    seed_db()
