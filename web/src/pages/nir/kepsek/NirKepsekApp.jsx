// Shell dashboard kepala sekolah modul nir untuk App.jsx. Memakai klien Supabase produksi;
// sekolah yang tampil ditentukan ikatan di tabel nir_kepsek, bukan session.cakupan.

import { supabase } from "../../../lib/supabase.js";
import DashboardKepsek from "./DashboardKepsek.jsx";

/**
 * @param {{ session: { user_id: string, nama?: string }, onLogout?: () => void }} props
 */
export default function NirKepsekApp({ session, onLogout }) {
  return <DashboardKepsek klien={supabase} session={session} onKeluar={onLogout} />;
}
