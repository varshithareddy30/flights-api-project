import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();

  // All hooks MUST be at the top
  const [payment, setPayment] = useState({
    cardNumber: "",
    cardHolder: "",
    expiry: "",
    cvv: "",
    method: "Credit Card",
  });

  const [error, setError] = useState("");

  // If user reached here directly → show error UI
  const invalidAccess = !location.state;

  // Only read flightId + passenger if location.state exists
  const flightId = !invalidAccess ? location.state.flightId : null;
  const passenger = !invalidAccess ? location.state.passenger : null;

  const updateField = (key, value) => {
    setPayment({ ...payment, [key]: value });
  };

  const validatePayment = () => {
    if (
      payment.cardNumber.length !== 16 ||
      payment.cvv.length !== 3 ||
      payment.cardHolder.trim() === "" ||
      payment.expiry.trim() === ""
    ) {
      setError("⚠ Please fill all payment details correctly.");
      return false;
    }
    return true;
  };

  const submit = async () => {
    if (!validatePayment()) return;

    const token = localStorage.getItem("token");
    const fd = new FormData();
    fd.append("flight_id", flightId);
    fd.append("seats_requested", 1);

    const res = await fetch("http://127.0.0.1:8000/book", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.detail);
      return;
    }

    alert("🎉 Payment successful! Booking confirmed.");
    navigate("/bookings");
  };

  // ----------- UI --------------

  if (invalidAccess) {
    return (
      <div className="p-6">
        <h2 className="text-red-600 text-xl font-bold">
          Invalid Access — No booking details found.
        </h2>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h1 className="text-3xl font-bold mb-5 text-blue-700">Payment</h1>

      <div className="bg-gray-100 p-4 rounded-md mb-5">
        <p><strong>Passenger:</strong> {passenger.name}</p>
        <p><strong>Flight ID:</strong> {flightId}</p>
      </div>

      {error && (
        <p className="text-red-600 bg-red-100 p-2 rounded mb-3">{error}</p>
      )}

      <label className="font-medium">Payment Method</label>
      <select
        className="border p-2 w-full mb-3 rounded"
        onChange={(e) => updateField("method", e.target.value)}
      >
        <option>Credit Card</option>
        <option>Debit Card</option>
        <option>UPI</option>
      </select>

      <label className="font-medium">Card Holder Name</label>
      <input
        className="border p-2 w-full mb-3 rounded"
        placeholder="John Doe"
        onChange={(e) => updateField("cardHolder", e.target.value)}
      />

      <label className="font-medium">Card Number</label>
      <input
        className="border p-2 w-full mb-3 rounded"
        placeholder="16-digit card number"
        maxLength={16}
        onChange={(e) => updateField("cardNumber", e.target.value)}
      />

      <div className="flex gap-3">
        <div className="w-1/2">
          <label className="font-medium">Expiry</label>
          <input
            className="border p-2 w-full mb-3 rounded"
            placeholder="MM/YY"
            onChange={(e) => updateField("expiry", e.target.value)}
          />
        </div>

        <div className="w-1/2">
          <label className="font-medium">CVV</label>
          <input
            className="border p-2 w-full mb-3 rounded"
            placeholder="123"
            maxLength={3}
            onChange={(e) => updateField("cvv", e.target.value)}
          />
        </div>
      </div>

      <button
        className="bg-green-600 text-white p-3 w-full rounded-md text-lg hover:bg-green-700"
        onClick={submit}
      >
        Pay & Confirm Booking
      </button>
    </div>
  );
}
