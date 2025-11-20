import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUser] = useState("");
  const [password, setPass] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);

    try {
      const res = await fetch("http://127.0.0.1:8000/login", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.detail);
        return;
      }

      localStorage.setItem("token", data.access_token);  
      navigate("/flights");

    } catch {
      alert("Login failed");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-blue-700 to-indigo-900 flex items-center justify-center px-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">✈️</div>
          <h1 className="text-3xl font-bold text-gray-800">Welcome Back</h1>
          <p className="text-gray-500">Login to continue your journey</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">

          <div>
            <label className="text-gray-700 font-medium">Username</label>
            <input
              type="text"
              className="w-full mt-1 p-3 border rounded-xl focus:ring-2 focus:ring-blue-500"
              value={username}
              onChange={(e) => setUser(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="text-gray-700 font-medium">Password</label>
            <input
              type="password"
              className="w-full mt-1 p-3 border rounded-xl focus:ring-2 focus:ring-blue-500"
              value={password}
              onChange={(e) => setPass(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-semibold"
          >
            Login
          </button>
        </form>

        <p className="text-center mt-4 text-gray-600">
          Don’t have an account?{" "}
          <Link to="/signup" className="text-blue-600 font-semibold">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
