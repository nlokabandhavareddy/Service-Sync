import csv
import sys
from sqlalchemy.orm import Session
from app.database import engine
from app.models import User, Vehicle, Booking, ServiceCenter
from app.auth import hash_password

def import_data_from_csv(csv_file_path):
    print(f"Reading data from {csv_file_path}...")
    
    try:
        with open(csv_file_path, mode='r', encoding='utf-8') as file:
            # DictReader automatically uses the first row of the CSV as column names (keys)
            reader = csv.DictReader(file)
            
            with Session(engine) as db:
                count = 0
                for row in reader:
                    # ==============================================================
                    # TEMPLATE: Adjust these keys to match your exact CSV headers!
                    # Example: if your CSV has a column "Email Address", use row.get('Email Address')
                    # ==============================================================
                    
                    email = row.get('email')
                    
                    if email:
                        # Check if user already exists to avoid duplicates
                        existing_user = db.query(User).filter(User.email == email).first()
                        
                        if not existing_user:
                            # Create a new User record
                            new_user = User(
                                name=row.get('name', 'Unknown User'),
                                email=email,
                                phone=row.get('phone', ''),
                                password=hash_password(row.get('password', 'defaultpassword123')),
                                role=row.get('role', 'customer')
                            )
                            db.add(new_user)
                            count += 1
                            
                            # Example of adding a related record (like a Vehicle) if it's in the same CSV
                            vehicle_make = row.get('vehicle_make')
                            if vehicle_make:
                                new_vehicle = Vehicle(
                                    owner=new_user,
                                    make=vehicle_make,
                                    model=row.get('vehicle_model', 'Unknown'),
                                    year=int(row.get('vehicle_year', 2020)),
                                    license_plate=row.get('license_plate', f"UNK-{count}")
                                )
                                db.add(new_vehicle)
                                
                    service_center_id_raw = row.get('service_center_id')
                    if service_center_id_raw:
                        sc_name = row.get('service_center_name', 'Unknown')
                        existing_sc = db.query(ServiceCenter).filter(ServiceCenter.name == sc_name).first()
                        if not existing_sc:
                            sc = ServiceCenter(
                                name=sc_name,
                                address=row.get('service_center_city', 'Unknown City'),
                                rating=4.5,
                                rating_count=120,
                                image_url="https://images.unsplash.com/photo-1613214149922-f1809c99b414?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
                            )
                            db.add(sc)
                                    
                # Save all changes to the database
                db.commit()
                print(f"Successfully checked for {count} new user records and imported any missing service centers into the database!")
                
    except FileNotFoundError:
        print(f"Error: Could not find the file '{csv_file_path}'")
    except Exception as e:
        print(f"An error occurred during import: {e}")

if __name__ == "__main__":
    # If a filename is provided in the terminal, use it. Otherwise, default to dataset.csv
    csv_file = sys.argv[1] if len(sys.argv) > 1 else "dataset.csv"
    import_data_from_csv(csv_file)
