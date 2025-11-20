import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Flights() {
  const [flights, setFlights] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("http://127.0.0.1:8000/flights")
      .then(res => res.json())
      .then(data => setFlights(data.flights))
      .catch(() => alert("Failed to load flights"));
  }, []);

  async function handleBook(id) {
    const token = localStorage.getItem("token");

    const form = new FormData();
    form.append("flight_id", id);
    form.append("seats_requested", 1);

    const res = await fetch("http://127.0.0.1:8000/book", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    });

    if (!res.ok) {
      alert("Booking failed");
      return;
    }

    alert("Flight booked successfully!");
    navigate("/bookings");
  }

  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {flights.map((f) => (
        <div
          key={f.id}
          className="shadow-xl border p-6 rounded-xl bg-white hover:scale-[1.02] transition"
        >
          <h2 className="text-xl font-bold text-blue-600 mb-2">
            {f.origin} → {f.destination}
          </h2>

          <p className="text-gray-700">🕓 {f.departure_time} → {f.arrival_time}</p>
          <p className="text-gray-800 text-lg font-semibold mt-2">₹ {f.price}</p>

          <button
  onClick={() => navigate(`/book/${f.id}`)}
  className="bg-blue-600 text-white px-3 py-1 rounded"
>
  Book
</button>

        </div>
      ))}
    </div>
  );
}
