import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Scoreboard from "./Scoreboard.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode><Scoreboard /></StrictMode>
);

// Offline support for the web version (not needed inside the Android app)
if ("serviceWorker" in navigator && !window.Capacitor?.isNativePlatform?.() && window.isSecureContext) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
