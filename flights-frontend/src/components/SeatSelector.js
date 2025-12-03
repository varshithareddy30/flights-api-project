export default function SeatSelector({ seats, selectedSeats, setSelectedSeats }) {
  const totalRows = 10;
  const seatsPerRow = 6;
  const seatLetters = ["A", "B", "C", "D", "E", "F"];

  const toggleSeat = (seat) => {
    if (selectedSeats.includes(seat)) {
      setSelectedSeats(selectedSeats.filter((s) => s !== seat));
    } else if (selectedSeats.length < seats) {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  return (
    <div>
      <h3 className="font-bold mb-2">Select Your Seats:</h3>

      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: totalRows }).map((_, rowIndex) =>
          seatLetters.map((letter) => {
            const seat = `${letter}${rowIndex + 1}`;
            const selected = selectedSeats.includes(seat);

            return (
              <button
                key={seat}
                onClick={() => toggleSeat(seat)}
                className={`p-2 rounded text-sm border 
                  ${selected ? "bg-green-600 text-white" : "bg-gray-200"}
                `}
              >
                {seat}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
