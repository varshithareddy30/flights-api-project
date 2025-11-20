import sqlite3

# Connect to same flights database
conn = sqlite3.connect("flights.db")
cursor = conn.cursor()

# Create a new table for users
cursor.execute("""
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
)
""")

conn.commit()
conn.close()
print("✅ Users table created successfully!")
