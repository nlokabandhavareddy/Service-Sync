import sqlite3
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.auth import hash_password

conn = sqlite3.connect('servicesync.db')
c = conn.cursor()

# Admin user
admin_pwd = hash_password('admin123')
c.execute("INSERT OR REPLACE INTO users (id, name, email, phone, password, role) VALUES (1, 'Admin User', 'admin@servicesync.com', '0000000000', ?, 'admin')", (admin_pwd,))

# Test user
test_pwd = hash_password('password123')
c.execute("INSERT OR REPLACE INTO users (id, name, email, phone, password, role) VALUES (2, 'Test User', 'test@servicesync.com', '1234567890', ?, 'customer')", (test_pwd,))

conn.commit()
print('Users created successfully')
