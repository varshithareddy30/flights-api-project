import sqlite3

conn = sqlite3.connect("flights.db")
cur = conn.cursor()

# Add PNR column if not exists
try:
    cur.execute("ALTER TABLE bookings ADD COLUMN pnr TEXT")
    print("✅ Added 'pnr' column to bookings")
except sqlite3.OperationalError:
    print("ℹ️ 'pnr' column already exists")

# Add status column if not exists
try:
    cur.execute("ALTER TABLE bookings ADD COLUMN status TEXT DEFAULT 'CONFIRMED'")
    print("✅ Added 'status' column to bookings")
except sqlite3.OperationalError:
    print("ℹ️ 'status' column already exists")

conn.commit()
conn.close()
print("✅ Bookings table updated successfully")
