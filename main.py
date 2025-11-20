from fastapi import FastAPI, Query, HTTPException, Form, Depends, Header
import sqlite3
import hashlib
from jose import jwt, JWTError
from datetime import datetime, timedelta
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

app = FastAPI(title="Flight Booking API", version="6.0")

# -----------------------------
# CORS
# -----------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# Database
# -----------------------------
def get_db_connection():
    conn = sqlite3.connect("flights.db")
    conn.row_factory = sqlite3.Row
    return conn

# -----------------------------
# Password Hashing
# -----------------------------
def hash_password(password: str):
    return hashlib.sha256(password.encode()).hexdigest()

# -----------------------------
# JWT Config
# -----------------------------
SECRET_KEY = "mysecretkey123"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# -----------------------------
# Verify Token
# -----------------------------
def verify_token(authorization: str = Header(...)):
    try:
        scheme, token = authorization.split()

        if scheme.lower() != "bearer":
            raise HTTPException(status_code=401, detail="Invalid token scheme")

        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")

        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token payload")

        return username

    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

# -----------------------------
# Home Route
# -----------------------------
@app.get("/")
def home():
    return {"message": "Welcome to Flight Booking API ✈️"}

# -----------------------------
# Signup
# -----------------------------
@app.post("/signup")
def signup(username: str = Form(...), password: str = Form(...)):
    conn = get_db_connection()
    cursor = conn.cursor()

    hashed_pw = hash_password(password)

    try:
        cursor.execute("INSERT INTO users (username, password) VALUES (?, ?)", (username, hashed_pw))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=400, detail="Username already exists")

    conn.close()
    return {"message": f"Account created successfully for '{username}'"}

# -----------------------------
# Login
# -----------------------------
@app.post("/login")
def login(username: str = Form(...), password: str = Form(...)):
    conn = get_db_connection()
    cursor = conn.cursor()

    hashed_pw = hash_password(password)

    cursor.execute("SELECT * FROM users WHERE username = ? AND password = ?", (username, hashed_pw))
    user = cursor.fetchone()
    conn.close()

    if user is None:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": username, "exp": expire}
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

    return {"access_token": token, "token_type": "bearer"}

# -----------------------------
# Get Flights
# -----------------------------
@app.get("/flights")
def get_flights(
    origin: str | None = Query(None),
    destination: str | None = Query(None),
    sort_by: str | None = Query(None),
):
    conn = get_db_connection()
    cursor = conn.cursor()

    query = "SELECT * FROM flights WHERE 1=1"
    params = []

    if origin:
        query += " AND LOWER(origin) = LOWER(?)"
        params.append(origin)
    if destination:
        query += " AND LOWER(destination) = LOWER(?)"
        params.append(destination)

    if sort_by == "price":
        query += " ORDER BY price ASC"
    elif sort_by == "time":
        query += " ORDER BY departure_time ASC"

    cursor.execute(query, params)
    flights = cursor.fetchall()
    conn.close()

    if not flights:
        raise HTTPException(status_code=404, detail="No flights found")

    return {"flights": [dict(f) for f in flights]}

# -----------------------------
# Get Flight By ID
# -----------------------------
@app.get("/flights/{flight_id}")
def get_flight(flight_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM flights WHERE id = ?", (flight_id,))
    row = cursor.fetchone()
    conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Flight not found")

    return dict(row)

# -----------------------------
# Book Flight
# -----------------------------
@app.post("/book")
def book_flight(
    flight_id: int = Form(...),
    seats_requested: int = Form(...),
    username: str = Depends(verify_token),
):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM flights WHERE id = ?", (flight_id,))
    flight = cursor.fetchone()

    if not flight:
        conn.close()
        raise HTTPException(status_code=404, detail="Flight not found")

    available = flight["seats_available"]

    if available < seats_requested:
        conn.close()
        raise HTTPException(status_code=400, detail="Not enough seats available")

    new_count = available - seats_requested

    cursor.execute(
        "UPDATE flights SET seats_available = ? WHERE id = ?",
        (new_count, flight_id),
    )

    booking_time = datetime.utcnow().isoformat()

    cursor.execute(
        """
        INSERT INTO bookings (username, flight_id, seats_booked, booking_time)
        VALUES (?, ?, ?, ?)
        """,
        (username, flight_id, seats_requested, booking_time),
    )

    conn.commit()
    conn.close()

    return {"message": "Booking successful"}

# -----------------------------
# User Bookings
# -----------------------------
@app.get("/mybookings")
def my_bookings(username: str = Depends(verify_token)):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        SELECT b.id, b.flight_id, f.origin, f.destination,
               f.departure_time, f.arrival_time,
               b.seats_booked, b.booking_time, f.price
        FROM bookings b
        JOIN flights f ON b.flight_id = f.id
        WHERE b.username = ?
        ORDER BY b.id DESC
        """,
        (username,),
    )

    rows = cursor.fetchall()
    conn.close()

    return {"bookings": [dict(r) for r in rows]}

# -----------------------------
# Generate PDF Ticket
# -----------------------------
@app.get("/ticket/{booking_id}")
def download_ticket(booking_id: int, username: str = Depends(verify_token)):
    from reportlab.pdfgen import canvas
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.units import inch
    import io

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT b.id, b.flight_id, f.origin, f.destination,
               f.departure_time, f.arrival_time,
               b.seats_booked, b.booking_time, f.price
        FROM bookings b
        JOIN flights f ON b.flight_id = f.id
        WHERE b.id = ? AND b.username = ?
    """, (booking_id, username))

    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Booking not found")

    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=letter)

    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(100, 750, "✈ Flight Ticket")

    pdf.setFont("Helvetica", 12)
    y = 720

    pdf.drawString(100, y, f"Passenger: {username}"); y -= 20
    pdf.drawString(100, y, f"From: {row['origin']}"); y -= 20
    pdf.drawString(100, y, f"To: {row['destination']}"); y -= 20
    pdf.drawString(100, y, f"Departure: {row['departure_time']}"); y -= 20
    pdf.drawString(100, y, f"Arrival: {row['arrival_time']}"); y -= 20
    pdf.drawString(100, y, f"Seats: {row['seats_booked']}"); y -= 20
    pdf.drawString(100, y, f"Price: ₹{row['price']}"); y -= 20
    pdf.drawString(100, y, f"Booking Time: {row['booking_time']}")

    pdf.showPage()
    pdf.save()

    buffer.seek(0)

    return StreamingResponse(buffer, media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=ticket_{booking_id}.pdf"})
