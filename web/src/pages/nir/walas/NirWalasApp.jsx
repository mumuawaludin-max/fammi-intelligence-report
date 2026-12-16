// Shell dashboard wali kelas modul nir untuk App.jsx (arsitektur 8.3). Memakai klien Supabase
// produksi; kelas yang tampil ditentukan RLS (walas_profile_id), bukan session.cakupan (A3).

import "../bersama/font.js";
import { supabase } from "../../../lib/supabase.js";
import DashboardWalas from "./DashboardWalas.jsx";

/**
 * @param {{ session: { user_id: string, nama?: string, school_id?: string }, onLogout?: () => void }} props
 */
export default function NirWalasApp({ session, onLogout }) {
  return <DashboardWalas klien={supabase} session={session} onKeluar={onLogout} />;
}
