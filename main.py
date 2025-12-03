from fastapi import FastAPI, Query, HTTPException, Form, Depends, Header
import sqlite3
import hashlib
from jose import jwt
from datetime import datetime, timedelta
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import io
import random
import string

app = FastAPI(title="Flight Booking API", version="8.1")

# ------------------ CORS ------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ------------------ DB ------------------
def get_db_connection():
    conn = sqlite3.connect("flights.db", timeout=10, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


# ------------------ Password Hash ------------------
def hash_password(password: str):
    return hashlib.sha256(password.encode()).hexdigest()

# ------------------ JWT ------------------
SECRET_KEY = "mysecretkey123"
ALGORITHM = "HS256"

def verify_token(authorization: str = Header(...)):
    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise HTTPException(status_code=401, detail="Invalid token format")
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def safe_parse_time(t: str):
    """
    Accepts datetime strings like '2025-11-30 4:20' or '2025-11-30 04:20'
    Returns a datetime object.
    """
    try:
        return datetime.fromisoformat(t)
    except Exception:
        # Try to fix missing leading zero in hour (e.g. '4:20' -> '04:20')
        try:
            date, time = t.split(" ")
            parts = time.split(":")
            if len(parts[0]) == 1:
                parts[0] = "0" + parts[0]
            fixed_time = date + " " + ":".join(parts)
            return datetime.fromisoformat(fixed_time)
        except Exception:
            # if still fails, raise ValueError
            raise ValueError("Invalid datetime format")


# ------------------ Dynamic Pricing Engine ------------------
def calculate_dynamic_price(base_price, seats_left, total_seats, departure_time):
    if total_seats <= 0:
        total_seats = max(1, seats_left + 50)
    seats_ratio = seats_left / total_seats

    # ---- Seats Pressure Rules ----
    if seats_ratio < 0.2:
        seat_markup = base_price * 0.40   # +40%
    elif seats_ratio < 0.5:
        seat_markup = base_price * 0.20   # +20%
    else:
        seat_markup = 0

    # ---- Time Pressure Rules ----
    dep_time = safe_parse_time(departure_time)
    hours_left = (dep_time - datetime.utcnow()).total_seconds() / 3600

    if hours_left < 6:
        time_markup = base_price * 0.50   # +50%
    elif hours_left < 24:
        time_markup = base_price * 0.25   # +25%
    else:
        time_markup = 0

    # ---- Random simulated demand ----
    demand_level = random.randint(1, 10)
    demand_markup = base_price * (demand_level / 20)  # +5% to +50%

    final_price = int(base_price + seat_markup + time_markup + demand_markup)
    return final_price


# ------------------ Routes ------------------
@app.get("/")
def home():
    return {"message": "Welcome to Flight Booking API ✈️"}


# ------------------ Signup ------------------
@app.post("/signup")
def signup(username: str = Form(...), password: str = Form(...)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("INSERT INTO users (username, password) VALUES (?,?)",
                    (username, hash_password(password)))
        conn.commit()
        return {"message": "Account created"}
    except Exception:
        raise HTTPException(status_code=400, detail="User already exists")
    finally:
        conn.close()


# ------------------ Login ------------------
@app.post("/login")
def login(username: str = Form(...), password: str = Form(...)):
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT * FROM users WHERE username=? AND password=?",
                (username, hash_password(password)))
    user = cur.fetchone()
    conn.close()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    payload = {"sub": username, "exp": datetime.utcnow() + timedelta(hours=1)}
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

    return {"access_token": token, "username": username}


# ------------------ Get All Flights (with Dynamic Price) ------------------
@app.get("/flights")
def flights():
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM flights").fetchall()
    conn.close()

    flights_list = []

    for f in rows:
        total_seats_estimated = f["seats_available"] + 50  # assume original seats
        dynamic_price = calculate_dynamic_price(
            f["price"],
            f["seats_available"],
            total_seats_estimated,
            f["departure_time"]
        )

        flight_data = dict(f)
        flight_data["dynamic_price"] = dynamic_price
        flights_list.append(flight_data)

    return {"flights": flights_list}


# ------------------ Get single flight (NEW) ------------------
@app.get("/flights/{flight_id}")
def get_single_flight(flight_id: int):
    conn = get_db_connection()
    flight = conn.execute("SELECT * FROM flights WHERE id = ?", (flight_id,)).fetchone()
    conn.close()

    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    total_seats_estimated = flight["seats_available"] + 50
    dynamic_price = calculate_dynamic_price(
        flight["price"],
        flight["seats_available"],
        total_seats_estimated,
        flight["departure_time"]
    )

    result = dict(flight)
    result["dynamic_price"] = dynamic_price
    return result


# ------------------ Book Flight ------------------
@app.post("/book")
def book(
    flight_id: int = Form(...),
    seats_requested: int = Form(...),
    seat_numbers: str = Form(None),
    username: str = Depends(verify_token)
):
    try:
        conn = get_db_connection()
        c = conn.cursor()

        c.execute("BEGIN IMMEDIATE")

        f = c.execute("SELECT * FROM flights WHERE id=?", (flight_id,)).fetchone()

        if not f:
            conn.close()
            raise HTTPException(404, "Flight not found")

        if f["seats_available"] < seats_requested:
            conn.close()
            raise HTTPException(400, "Not enough seats")

        # If no seat_numbers sent → auto assign
        if seat_numbers is None:
            seat_numbers = ",".join([f"S{i}" for i in range(1, seats_requested + 1)])

        new_seats = f["seats_available"] - seats_requested

        c.execute(
            "UPDATE flights SET seats_available=? WHERE id=?",
            (new_seats, flight_id)
        )

        pnr = "PNR-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
        booking_time = datetime.utcnow().isoformat()

        c.execute("""
            INSERT INTO bookings 
            (username, flight_id, seats_booked, seat_numbers, booking_time, pnr, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (username, flight_id, seats_requested, seat_numbers, booking_time, pnr, "CONFIRMED"))

        conn.commit()
        conn.close()

        return {"message": "Booked successfully", "pnr": pnr}

    except Exception as e:
        raise HTTPException(500, f"Database error: {e}")




# ------------------ My Bookings ------------------
@app.get("/mybookings")
def mybookings(username: str = Depends(verify_token)):
    conn = get_db_connection()
    rows = conn.execute("""
        SELECT 
            b.id,
            b.pnr,
            b.status,
            f.origin,
            f.destination,
            f.departure_time,
            f.arrival_time,
            b.seats_booked,
            f.price,
            b.booking_time
        FROM bookings b
        JOIN flights f ON b.flight_id = f.id
        WHERE b.username = ?
        ORDER BY b.id DESC
    """, (username,)).fetchall()

    conn.close()
    return {"bookings": [dict(r) for r in rows]}


# ------------------ Secure Cancel (Username + Password) ------------------
@app.post("/securecancel/{booking_id}")
def secure_cancel(
    booking_id: int,
    username_input: str = Form(...),
    password: str = Form(...),
    username: str = Depends(verify_token)
):
    # Username validation
    if username_input != username:
        raise HTTPException(status_code=401, detail="Incorrect username")

    conn = get_db_connection()
    c = conn.cursor()

    # Password validation
    c.execute("SELECT * FROM users WHERE username=? AND password=?",
              (username, hash_password(password)))
    user = c.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=401, detail="Incorrect password")

    # Booking check
    c.execute("SELECT * FROM bookings WHERE id=? AND username=?", (booking_id, username))
    booking = c.fetchone()

    if not booking:
        conn.close()
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking["status"] == "CANCELLED":
        conn.close()
        raise HTTPException(status_code=400, detail="Booking already cancelled")

    # Restore seats
    c.execute("SELECT * FROM flights WHERE id=?", (booking["flight_id"],))
    flight = c.fetchone()

    c.execute("UPDATE flights SET seats_available=? WHERE id=?",
              (flight["seats_available"] + booking["seats_booked"], flight["id"]))

    # Mark cancelled
    c.execute("UPDATE bookings SET status='CANCELLED' WHERE id=?", (booking_id,))

    conn.commit()
    conn.close()

    return {"message": "Booking cancelled securely"}


# ------------------ Ticket PDF ------------------
@app.get("/ticket/{bid}")
def ticket(bid: int, username: str = Depends(verify_token)):

    conn = get_db_connection()
    r = conn.execute("""
        SELECT f.*, b.* FROM bookings b
        JOIN flights f ON b.flight_id = f.id
        WHERE b.id=? AND b.username=?
    """, (bid, username)).fetchone()
    conn.close()

    if not r:
        raise HTTPException(404, detail="Ticket not found")

    try:
        buffer = io.BytesIO()
        pdf = canvas.Canvas(buffer, pagesize=letter)

        pdf.setFont("Helvetica-Bold", 24)
        pdf.drawCentredString(300, 780, "SkyWings Airlines ✈️")

        pdf.setFont("Helvetica-Bold", 16)
        pdf.drawCentredString(300, 750, "Flight Ticket")

        pdf.setFont("Helvetica", 12)
        y = 700

        pdf.drawString(60, y, f"Passenger: {username}"); y -= 25
        pdf.drawString(60, y, f"PNR: {r['pnr']}"); y -= 25
        pdf.drawString(60, y, f"From: {r['origin']}"); y -= 25
        pdf.drawString(60, y, f"To: {r['destination']}"); y -= 25
        pdf.drawString(60, y, f"Departure: {r['departure_time']}"); y -= 25
        pdf.drawString(60, y, f"Arrival: {r['arrival_time']}"); y -= 25
        pdf.drawString(60, y, f"Seats: {r['seats_booked']}"); y -= 25

        pdf.setFont("Helvetica-Bold", 14)
        pdf.drawCentredString(300, y, "Thank you for choosing SkyWings 💙")

        pdf.save()
        buffer.seek(0)

        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"inline; filename=ticket_{bid}.pdf",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Authorization",
            }
        )
    except Exception as e:
        raise HTTPException(500, detail=f"PDF generation failed: {str(e)}")

