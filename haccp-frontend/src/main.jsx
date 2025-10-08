import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { ToasterProvider } from "./ui/Toaster.jsx";
import { installAuthFetch } from "./services/authService.js";
installAuthFetch();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ToasterProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ToasterProvider>
  </React.StrictMode>
);
