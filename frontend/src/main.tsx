import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { SplashOrbis } from "@/components/ui/splash-orbis";
import { iniciarPreferencias } from "@/lib/preferencias";
import "./styles.css";
import "./styles-orbis.css";

iniciarPreferencias();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
    <SplashOrbis />
  </React.StrictMode>,
);
