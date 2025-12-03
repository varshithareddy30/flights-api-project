import { useEffect, useState } from "react";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const token = localStorage.getItem("token");

  // ------------------ Load All Bookings ------------------
  useEffect(() => {
    fetch("http://127.0.0.1:8000/mybookings", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setBookings(data.bookings || []))
      .catch(() => alert("Failed to load bookings"));
  }, []);

  // ------------------ Secure Cancel ------------------
  const cancelBooking = async (id) => {
    const username = prompt("Enter your username:");
    const password = prompt("Enter your password:");

    if (!username || !password) return alert("Cancellation aborted");

    const form = new FormData();
    form.append("username_input", username);
    form.append("password", password);

    const res = await fetch(`http://127.0.0.1:8000/securecancel/${id}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });

    if (!res.ok) {
      alert("Cancellation failed");
      return;
    }

    alert("Booking cancelled successfully");

    // Update UI instantly
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: "CANCELLED" } : b))
    );
  };

  // ------------------ View Ticket PDF ------------------
  const viewTicket = async (b) => {
  try {
    const res = await fetch(`http://127.0.0.1:8000/ticket/${b.id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/pdf",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      alert("Ticket could not be loaded: " + text);
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  } catch (error) {
    alert("Error fetching ticket: " + error);
  }
};



  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">My Bookings</h1>

      {bookings.length === 0 && (
        <p className="text-gray-600 text-lg">You have no bookings yet.</p>
      )}

      {bookings.map((b) => (
        <div
          key={b.id}
          className="border p-5 rounded-lg shadow bg-white mb-5"
        >
          <h2 className="text-xl font-bold text-blue-700 mb-1">
            {b.origin} → {b.destination}
          </h2>

          <p>PNR: <strong>{b.pnr}</strong></p>
          <p>Departure: {b.departure_time}</p>
          <p>Arrival: {b.arrival_time}</p>
          <p>Seats Booked: {b.seats_booked}</p>

          <p className="font-semibold text-green-700">
            Price Paid: ₹{b.price * b.seats_booked}
          </p>

          <p className="mt-2">
            Status:{" "}
            <strong
              className={
                b.status === "CANCELLED" ? "text-red-600" : "text-green-600"
              }
            >
              {b.status}
            </strong>
          </p>

          <div className="flex gap-3 mt-4 flex-wrap">
            {/* View Ticket Button */}
            <button
              onClick={() => viewTicket(b)}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              View Ticket
            </button>

            {/* Cancel Button (only if not cancelled) */}
            {b.status !== "CANCELLED" && (
              <button
                onClick={() => cancelBooking(b.id)}
                className="bg-red-600 text-white px-4 py-2 rounded"
              >
                Cancel Booking
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
