import { Link, useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  
  const token = localStorage.getItem("token");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    navigate("/");
  };

  return (
    <nav className="bg-blue-600 text-white px-6 py-3 shadow-md flex justify-between items-center">
      <Link to="/" className="text-2xl font-bold">✈️ Flight Booker</Link>

      <div className="flex gap-6">
        {!token && (
          <>
            <Link to="/">Login</Link>
            <Link to="/signup">Create Account</Link>
          </>
        )}

        {token && (
          <>
            <Link to="/flights">Flights</Link>
            <Link to="/bookings">My Bookings</Link>
            <button onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}
