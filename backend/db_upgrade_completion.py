import sqlite3
from datetime import datetime, timedelta

db_path = "servicesync.db"

try:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        cursor.execute("ALTER TABLE bookings ADD COLUMN estimated_completion DATETIME;")
        conn.commit()
        print("Added estimated_completion column.")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower():
            print("Column already exists.")
        else:
            print(f"Error adding column: {e}")

    # Update existing records
    default_date = (datetime.utcnow() + timedelta(days=2)).strftime('%Y-%m-%d %H:%M:%S.000000')
    cursor.execute(f"UPDATE bookings SET estimated_completion = '{default_date}' WHERE estimated_completion IS NULL;")
    conn.commit()
    print("Updated existing bookings with default estimated completion.")
    
    conn.close()
except Exception as e:
    print(f"Error updating database: {e}")
