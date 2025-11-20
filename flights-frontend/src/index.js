import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";  // <--- VERY IMPORTANT: must be imported before App
import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
