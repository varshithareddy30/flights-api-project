import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Flights() {
  const navigate = useNavigate();

  const [flights, setFlights] = useState([]);
  const [allFlights, setAllFlights] = useState([]); // store original list
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");

  // Load all flights initially
  useEffect(() => {
    loadFlights();
  }, []);

  const loadFlights = () => {
    fetch("http://127.0.0.1:8000/flights")
      .then((res) => res.json())
      .then((data) => {
        setFlights(data.flights || []);
        setAllFlights(data.flights || []); // keep original flights
      });
  };

  // Search locally (NO backend needed)
  const searchFlights = () => {
    const results = allFlights.filter((f) =>
      f.origin.toLowerCase().includes(origin.toLowerCase()) &&
      f.destination.toLowerCase().includes(destination.toLowerCase())
    );

    setFlights(results);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Search Flights ✈️</h1>

      {/* Search Fields */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          className="border p-2 rounded w-60"
          placeholder="Origin (e.g., Hyderabad)"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
        />

        <input
          className="border p-2 rounded w-60"
          placeholder="Destination (e.g., Delhi)"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
        />

        <button
          className="bg-blue-600 text-white px-4 py-2 rounded"
          onClick={searchFlights}
        >
          Search
        </button>

        <button
          className="bg-gray-400 text-white px-4 py-2 rounded"
          onClick={loadFlights}
        >
          Reset
        </button>
      </div>

      {flights.length === 0 && (
        <p className="text-center text-gray-600 text-lg">No flights found.</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {flights.map((f) => (
          <div key={f.id} className="border p-5 rounded-lg shadow bg-white">
            <h2 className="text-xl font-bold text-blue-700">
              {f.origin} → {f.destination}
            </h2>

            <p>🕒 {f.departure_time} → {f.arrival_time}</p>

            <p className="text-green-700 text-lg font-bold mt-2">
              ₹{f.dynamic_price}
            </p>

            <p className="text-gray-600">
              Seats Left: {f.seats_available}
            </p>

            <button
              onClick={() => navigate(`/book/${f.id}`)}
              className="bg-blue-600 text-white w-full py-2 mt-4 rounded"
            >
              Book Flight ✈️
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
