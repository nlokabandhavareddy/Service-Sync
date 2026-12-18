import sqlalchemy
from sqlalchemy import create_engine, text

engine = create_engine("postgresql://postgres:admin123@localhost:5432/servicesync")
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS expo_push_token VARCHAR(255)"))
        conn.commit()
        print("Column added successfully!")
    except Exception as e:
        print(f"Error: {e}")
