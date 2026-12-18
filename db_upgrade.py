import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), "backend"))

from sqlalchemy import create_engine, text
from app.database import DATABASE_URL

engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as conn:
        conn.execute(text("ALTER TABLE bookings ADD COLUMN current_stage VARCHAR(50) DEFAULT 'Received';"))
        conn.commit()
    print("Database altered successfully.")
except Exception as e:
    print(f"Error altering database: {e}")
