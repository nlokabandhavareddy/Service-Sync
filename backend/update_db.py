from app.database import engine
from sqlalchemy import text
with engine.connect() as conn:
    conn.execute(text('ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS image_url VARCHAR(255)'))
    conn.commit()
