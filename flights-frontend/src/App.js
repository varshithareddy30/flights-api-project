import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Flights from "./pages/Flights";
import Bookings from "./pages/Bookings";
import BookFlight from "./pages/BookFlight";
import Navbar from "./components/Navbar";   // ✅ VERY IMPORTANT
import Payment from "./pages/Payment";


function App() {
  return (
    <BrowserRouter>
      <Navbar />   {/* ✅ Show Navbar on every page */}
      
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/flights" element={<Flights />} />
        <Route path="/book/:id" element={<BookFlight />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/payment" element={<Payment />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
