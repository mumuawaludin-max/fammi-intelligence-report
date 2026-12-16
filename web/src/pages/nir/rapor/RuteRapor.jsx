// Titik masuk rute publik /r/<token> (arsitektur 8.1), dimuat lazy oleh main.jsx. Token diambil
// dari path; bentuk yang salah langsung menampilkan "Tautan Tidak Berlaku" tanpa memanggil RPC.
// Klien Supabase anon yang sudah ada dipakai; halaman ini tidak memuat pustaka PDF, QR, atau ZIP.

import "../bersama/font.js";
import { supabase } from "../../../lib/supabase.js";
import { tokenDariPath } from "../bersama/tautan.js";
import RaporWeb from "./RaporWeb.jsx";

export default function RuteRapor() {
  const token = tokenDariPath(typeof window !== "undefined" ? window.location.pathname : "");
  return <RaporWeb token={token} klien={supabase} />;
}
