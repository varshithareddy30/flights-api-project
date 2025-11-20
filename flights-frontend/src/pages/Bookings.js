import { useEffect, useState } from "react";
import jsPDF from "jspdf";

export default function Bookings() {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem("token");

    fetch("http://127.0.0.1:8000/mybookings", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setBookings(data.bookings || []));
  }, []);

  // ----------------------------
  // DOWNLOAD TICKET
  // ----------------------------
  const downloadTicket = (b) => {
    const doc = new jsPDF();

    doc.setFontSize(22);
    doc.text("✈ SkyWings Flight Ticket", 20, 20);

    doc.setFontSize(14);
    doc.text(`Passenger Name: ${localStorage.getItem("username")}`, 20, 40);
    doc.text(`Flight: ${b.origin} → ${b.destination}`, 20, 55);
    doc.text(`Departure Time: ${b.departure_time}`, 20, 70);
    doc.text(`Arrival Time: ${b.arrival_time}`, 20, 85);
    doc.text(`Seats Booked: ${b.seats_booked}`, 20, 100);
    doc.text(`Price: ₹${b.price}`, 20, 115);
    doc.text(`Booking Time: ${b.booking_time}`, 20, 130);

    doc.setFontSize(16);
    doc.text("Thank you for booking with SkyWings! 💙", 20, 160);

    doc.save(`Ticket_${b.id}.pdf`);
  };

  // ----------------------------
  // VIEW TICKET (OPEN IN NEW TAB)
  // ----------------------------
const viewTicket = (b) => {
  const doc = new jsPDF();

  doc.setFontSize(22);
  doc.text("✈ SkyWings Flight Ticket", 20, 20);

  doc.setFontSize(14);
  doc.text(`Passenger: ${localStorage.getItem("username")}`, 20, 40);
  doc.text(`Flight: ${b.origin} → ${b.destination}`, 20, 55);
  doc.text(`Departure: ${b.departure_time}`, 20, 70);
  doc.text(`Arrival: ${b.arrival_time}`, 20, 85);
  doc.text(`Seats: ${b.seats_booked}`, 20, 100);
  doc.text(`Price: ₹${b.price}`, 20, 115);
  doc.text(`Booking Time: ${b.booking_time}`, 20, 130);

  // FIX 🔥 - create blob manually
  const pdfBlob = doc.output("blob");
  const url = URL.createObjectURL(pdfBlob);

  // Open clean PDF in new tab
  const newWindow = window.open(url, "_blank");
  if (newWindow) newWindow.focus();
};


  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">My Bookings</h1>

      {bookings.length === 0 ? (
        <p className="text-gray-500 text-lg">You have no bookings yet.</p>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="border p-5 rounded-lg shadow-md bg-white hover:shadow-xl transition"
            >
              <h2 className="text-xl font-semibold text-blue-700">
                {b.origin} → {b.destination}
              </h2>

              <p className="text-gray-700 mt-1">
                <strong>Departure:</strong> {b.departure_time}
              </p>

              <p className="text-gray-700">
                <strong>Arrival:</strong> {b.arrival_time}
              </p>

              <p className="text-gray-700 mt-1">
                <strong>Seats Booked:</strong> {b.seats_booked}
              </p>

              <p className="text-green-700 font-bold text-lg mt-3">
                ₹{b.price}
              </p>

              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => downloadTicket(b)}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Download Ticket
                </button>

                <button
                  onClick={() => viewTicket(b)}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  View Ticket
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
