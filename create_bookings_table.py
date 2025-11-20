import sqlite3

# Connect to the same flights.db file
conn = sqlite3.connect("flights.db")
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    flight_id INTEGER NOT NULL,
    seats_booked INTEGER NOT NULL,
    booking_time TEXT NOT NULL,
    FOREIGN KEY (flight_id) REFERENCES flights (id)
)
""")

conn.commit()
conn.close()

print("✅ Bookings table created successfully!")
