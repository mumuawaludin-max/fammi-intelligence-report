import "./tanpaServer.js";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../src/index.css";
import BundelModul from "./BundelModul.jsx";

// Bundel satu modul demo jadi satu berkas HTML. Modulnya dipilih saat build lewat
// __BUNDEL_MODUL__ (lihat bundel/bangun.mjs).
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BundelModul sistemId={__BUNDEL_MODUL__} />
  </StrictMode>,
);
