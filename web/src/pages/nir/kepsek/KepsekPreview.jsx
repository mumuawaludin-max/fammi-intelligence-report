// Pratinjau dev dashboard kepala sekolah: ?preview=nir-kepsek (&data=telkom|variasi-a|variasi-b|bundle).
// Menanam satu akun kepala sekolah tiruan (peran WaliKelas, cakupan nir:kepsek) di Supabase tiruan
// yang sama dengan pratinjau lain, lalu masuk sebagai akun itu. Hanya didaftarkan main.jsx di dev server.

import { useEffect, useMemo, useState } from "react";
import BilahPreview from "../bersama/BilahPreview.jsx";
import { SUMBER_PRATINJAU, siapkanPratinjau } from "../bersama/SemaiPreview.js";
import DashboardKepsek from "./DashboardKepsek.jsx";
import css from "../bersama/preview.module.css";

const ID_KEPSEK = "00000000-0000-4000-8000-00000000b0b1";

export default function KepsekPreview() {
  const param = useMemo(() => new URLSearchParams(window.location.search), []);
  const data = param.get("data") ?? "telkom";
  const [keadaan, setKeadaan] = useState({ siap: null, session: null });
  const [galat, setGalat] = useState(null);

  useEffect(() => {
    let batal = false;
    siapkanPratinjau(data).then(
      (h) => {
        if (batal) return;
        const t = h.klien.tiruan;
        if (!t.baca("profiles").some((p) => p.id === ID_KEPSEK)) {
          t.tanam("profiles", { id: ID_KEPSEK, username: "contoh.kepsek", nama: "Kepala Sekolah Contoh", peran: "WaliKelas", school_id: h.school_id, cakupan: ["nir:kepsek"] });
          t.tanam("nir_kepsek", { school_id: h.school_id, profile_id: ID_KEPSEK, username: "contoh.kepsek" });
        }
        t.sebagai({ id: ID_KEPSEK });
        setKeadaan({ siap: h, session: { user_id: ID_KEPSEK, nama: "Kepala Sekolah Contoh", school_id: h.school_id, peran: "WaliKelas", cakupan: ["nir:kepsek"] } });
      },
      (e) => !batal && setGalat(String(e?.message ?? e)),
    );
    return () => {
      batal = true;
    };
  }, [data]);

  return (
    <>
      <BilahPreview
        judul="Pratinjau Dashboard Kepala Sekolah"
        catatan={galat ? `Gagal menyiapkan data: ${galat}` : keadaan.siap?.catatan}
        pilihan={[{ nama: "data", label: "Data", nilai: data, opsi: SUMBER_PRATINJAU.map((s) => ({ nilai: s, label: s })) }]}
      />
      {keadaan.session ? (
        <DashboardKepsek key={data} klien={keadaan.siap.klien} session={keadaan.session} onKeluar={() => window.alert("Keluar (pratinjau)")} />
      ) : (
        !galat && <p className={css.memuat}>Menyiapkan data pratinjau…</p>
      )}
    </>
  );
}
