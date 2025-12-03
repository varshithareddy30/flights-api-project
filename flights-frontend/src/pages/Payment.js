import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();

  const { flightId, seats, totalPrice } = location.state || {};

  const [payment, setPayment] = useState({
    cardNumber: "",
    cardHolder: "",
    expiry: "",
    cvv: "",
    method: "Credit Card",
  });

  const [showPlane, setShowPlane] = useState(false);
  const [error, setError] = useState("");

  const updateField = (key, value) => {
    setPayment({ ...payment, [key]: value });
  };

  const submitPayment = async () => {
    if (!flightId || !seats) {
      alert("Invalid session. Please select a flight again.");
      navigate("/flights");
      return;
    }

    if (
      payment.cardNumber.length !== 16 ||
      payment.cvv.length !== 3 ||
      payment.cardHolder.trim() === "" ||
      payment.expiry.trim() === ""
    ) {
      setError("Please enter valid payment details.");
      return;
    }

    setShowPlane(true);

    setTimeout(async () => {
  try {
    const token = localStorage.getItem("token");

    const fd = new FormData();
    fd.append("flight_id", flightId);
    fd.append("seats_requested", seats);

    // ADD THIS — IMPORTANT
    fd.append("seat_numbers", seats.toString());

    const res = await fetch("http://127.0.0.1:8000/book", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });

    const data = await res.json();


        if (!res.ok) {
          alert(data.detail || "Booking failed");
          setShowPlane(false);
          return;
        }
        

        alert("Booking successful!");
        navigate("/bookings");

      } catch (err) {
        console.error("BOOK ERROR:", err);
        alert("Unexpected error while booking.");
      }

    }, 2000);
  };

  return (
    <div className="p-6 max-w-lg mx-auto text-center">
      {showPlane && (
        <div className="fixed inset-0 bg-white flex items-center justify-center z-50">
          <p className="text-lg font-bold animate-pulse">Processing payment...</p>
        </div>
      )}

      <h1 className="text-2xl font-bold mb-4">Secure Payment</h1>

      <p className="mb-3 font-semibold text-lg">Total Amount: ₹{totalPrice}</p>

      {error && <p className="text-red-600">{error}</p>}

      <input
        className="border p-2 w-full mb-3"
        placeholder="Card Holder Name"
        onChange={(e) => updateField("cardHolder", e.target.value)}
      />

      <input
        className="border p-2 w-full mb-3"
        placeholder="Card Number"
        maxLength={16}
        onChange={(e) => updateField("cardNumber", e.target.value)}
      />

      <input
        className="border p-2 w-full mb-3"
        placeholder="Expiry (MM/YY)"
        onChange={(e) => updateField("expiry", e.target.value)}
      />

      <input
        className="border p-2 w-full mb-3"
        placeholder="CVV"
        maxLength={3}
        onChange={(e) => updateField("cvv", e.target.value)}
      />

      <button
        className="bg-green-600 text-white p-2 w-full rounded"
        onClick={submitPayment}
      >
        Pay & Confirm Booking
      </button>
    </div>
  );
}
