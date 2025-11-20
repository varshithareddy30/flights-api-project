import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

export default function BookFlight() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [flight, setFlight] = useState(null);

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

  // Load flight data
  useEffect(() => {
    fetch(`http://127.0.0.1:8000/flights/${id}`)
      .then((res) => res.json())
      .then((data) => setFlight(data));
  }, [id]);

  const updateField = (key, value) => {
    setForm({ ...form, [key]: value });
  };

  // Validate all text fields
  const validateForm = () => {
    for (let key in form) {
      if (form[key].trim() === "") {
        setError("Please fill all fields before proceeding.");
        return false;
      }
    }
    return true;
  };

  const goToPayment = () => {
    if (!validateForm()) return;

    // Send form + flight details to payment page
    navigate("/payment", {
      state: { flightId: id, passenger: form }
    });
  };

  if (!flight) return <h2 className="p-6">Loading...</h2>;

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">
        Booking: {flight.origin} → {flight.destination}
      </h1>

      <p className="mb-3 text-gray-700 text-lg font-semibold">
        ₹{flight.price}
      </p>

      <div className="space-y-3">
        {error && <p className="text-red-600">{error}</p>}

        <input
          className="border p-2 w-full"
          placeholder="Full Name"
          onChange={(e) => updateField("name", e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Age"
          type="number"
          onChange={(e) => updateField("age", e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Email"
          type="email"
          onChange={(e) => updateField("email", e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Phone Number"
          onChange={(e) => updateField("phone", e.target.value)}
        />

        <select
          className="border p-2 w-full"
          onChange={(e) => updateField("gender", e.target.value)}
        >
          <option value="">Gender</option>
          <option>Male</option>
          <option>Female</option>
        </select>

        <select
          className="border p-2 w-full"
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
