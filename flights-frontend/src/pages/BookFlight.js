// src/pages/BookFlight.js
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

export default function BookFlight() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [flight, setFlight] = useState(null);
  const [seats, setSeats] = useState(1);

  const [form, setForm] = useState({
    name: "",
    age: "",
    email: "",
    gender: "",
    phone: "",
    idType: "",
    idNumber: "",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    // Fetch single flight endpoint (returns an object)
    fetch(`http://127.0.0.1:8000/flights/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load flight");
        return res.json();
      })
      .then((data) => {
        setFlight(data);
      })
      .catch(() => {
        alert("Failed to load flight details");
      });
  }, [id]);

  const updateField = (key, value) => {
    setForm((s) => ({ ...s, [key]: value }));
  };

  const validateForm = () => {
    setError("");
    if (!flight) {
      setError("Flight not loaded");
      return false;
    }
    if (seats < 1 || seats > flight.seats_available) {
      setError("Please select a valid number of seats");
      return false;
    }
    for (let k of Object.keys(form)) {
      if (String(form[k]).trim() === "") {
        setError("Please fill all passenger details");
        return false;
      }
    }
    return true;
  };

  const goToPayment = () => {
    if (!validateForm()) return;

    const pricePerSeat = Number(flight.dynamic_price || flight.price || 0);
    const totalPrice = seats * pricePerSeat;

    navigate("/payment", {
      state: {
        flightId: Number(id),
        seats: Number(seats),
        totalPrice,
        passenger: form,
      },
    });
  };

  if (!flight) return <div className="p-6">Loading flight...</div>;

  const pricePerSeat = Number(flight.dynamic_price || flight.price || 0);

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">
        Booking: {flight.origin} → {flight.destination}
      </h1>

      <p className="text-lg font-semibold text-green-700">
        Price Per Seat: ₹{pricePerSeat}
      </p>

      <p className="text-gray-800 mb-2">
        Seats Available: <strong>{flight.seats_available}</strong>
      </p>

      <label className="block mt-2 font-semibold">Select Seats:</label>
      <input
        type="number"
        min="1"
        max={flight.seats_available}
        value={seats}
        onChange={(e) => setSeats(Number(e.target.value))}
        className="border px-3 py-2 w-32 rounded"
      />

      <p className="mt-2 font-bold text-blue-800">
        Total Price: ₹{(pricePerSeat * seats).toLocaleString()}
      </p>

      <hr className="my-4" />

      {error && <p className="text-red-600">{error}</p>}

      <div className="space-y-3">
        <input
          className="border p-2 w-full"
          placeholder="Full Name"
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Age"
          type="number"
          value={form.age}
          onChange={(e) => updateField("age", e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Email"
          type="email"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Phone Number"
          value={form.phone}
          onChange={(e) => updateField("phone", e.target.value)}
        />

        <select
          className="border p-2 w-full"
          value={form.gender}
          onChange={(e) => updateField("gender", e.target.value)}
        >
          <option value="">Gender</option>
          <option>Male</option>
          <option>Female</option>
          <option>Other</option>
        </select>

        <select
          className="border p-2 w-full"
          value={form.idType}
          onChange={(e) => updateField("idType", e.target.value)}
        >
          <option value="">ID Proof Type</option>
          <option>Aadhar</option>
          <option>PAN</option>
          <option>Passport</option>
        </select>

        <input
          className="border p-2 w-full"
          placeholder="ID Number"
          value={form.idNumber}
          onChange={(e) => updateField("idNumber", e.target.value)}
        />

        <button
          className="bg-blue-600 text-white p-2 w-full rounded hover:bg-blue-700"
          onClick={goToPayment}
        >
          Proceed to Payment
        </button>
      </div>
    </div>
  );
}
