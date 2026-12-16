// Pratinjau dev dashboard wali kelas: ?preview=nir-walas (arsitektur 8.4).
// Parameter: &data=telkom|variasi-a|variasi-b|bundle, &kelas=<nomor urut akun wali kelas>.
// Masuk sebagai akun wali kelas hasil semai di Supabase tiruan; data dibaca lewat grant dan RLS
// tiruan yang sama dengan database. Hanya didaftarkan main.jsx di dev server.

import { useEffect, useMemo, useState } from "react";
import "../bersama/font.js";
import BilahPreview from "../bersama/BilahPreview.jsx";
import { SUMBER_PRATINJAU, siapkanPratinjau } from "../bersama/SemaiPreview.js";
import DashboardWalas from "./DashboardWalas.jsx";
import css from "../bersama/preview.module.css";

/** Akun wali kelas unik dari periode terbaru, urut label kelas pertama. */
function daftarAkun(siap) {
  const terbaru = siap.periode.at(-1);
  const lihat = new Map();
  for (const w of terbaru?.walas ?? []) {
    if (!lihat.has(w.profile_id)) lihat.set(w.profile_id, { profile_id: w.profile_id, kelas: [] });
    lihat.get(w.profile_id).kelas.push(w.label);
  }
  return [...lihat.values()];
}

export default function WalasPreview() {
  const param = useMemo(() => new URLSearchParams(window.location.search), []);
  const data = param.get("data") ?? "telkom";
  const [keadaan, setKeadaan] = useState({ siap: null, akun: [], urut: 1, session: null });
  const [galat, setGalat] = useState(null);
  const { siap, akun, urut, session } = keadaan;

  // Setelah data siap, masuk sebagai akun wali kelas terpilih di klien tiruan.
  useEffect(() => {
    let batal = false;
    siapkanPratinjau(data).then(
      (h) => {
        if (batal) return;
        const daftar = daftarAkun(h);
        const n = Math.min(Math.max(1, Number(param.get("kelas")) || 1), Math.max(1, daftar.length));
        const dipilih = daftar[n - 1];
        let sesi = null;
        if (dipilih) {
          const profil = h.klien.tiruan.baca("profiles").find((x) => x.id === dipilih.profile_id) ?? {};
          h.klien.tiruan.sebagai({ id: dipilih.profile_id });
          sesi = { user_id: dipilih.profile_id, nama: profil.nama ?? "", school_id: profil.school_id ?? h.school_id, peran: profil.peran, cakupan: profil.cakupan };
        }
        setKeadaan({ siap: h, akun: daftar, urut: n, session: sesi });
      },
      (e) => !batal && setGalat(String(e?.message ?? e)),
    );
    return () => {
      batal = true;
    };
  }, [data, param]);

  const bilah = (
    <BilahPreview
      judul="Pratinjau Dashboard Wali Kelas"
      catatan={galat ? `Gagal menyiapkan data: ${galat}` : siap?.catatan}
      pilihan={[
        { nama: "data", label: "Data", nilai: data, hapus: ["kelas"], opsi: SUMBER_PRATINJAU.map((s) => ({ nilai: s, label: s })) },
        {
          nama: "kelas", label: "Akun", nilai: String(urut),
          opsi: akun.map((a, i) => ({ nilai: String(i + 1), label: `${i + 1}. ${a.kelas.join(", ")}` })),
        },
      ]}
    />
  );

  return (
    <>
      {bilah}
      {session ? (
        <DashboardWalas key={`${data}|${session.user_id}`} klien={siap.klien} session={session} onKeluar={() => window.alert("Keluar (pratinjau)")} />
      ) : (
        !galat && <p className={css.memuat}>Menyiapkan data pratinjau…</p>
      )}
    </>
  );
}
