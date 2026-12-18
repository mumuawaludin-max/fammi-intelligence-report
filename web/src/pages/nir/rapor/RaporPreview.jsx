// Pratinjau dev rapor web orang tua: ?preview=nir-rapor (arsitektur 8.4).
// Parameter: &data=telkom|variasi-a|variasi-b|bundle, &siswa=<kunci_sumber atau nomor urut>,
// &keadaan=tidak-berlaku|batas-laju|memuat|gagal, &tren=1 (sakelar tren perkembangan sekolah
// menyala; data telkom punya dua bulan). Hanya didaftarkan main.jsx di dev server.
// Rapor dimuat lewat nir_rapor_publik di Supabase tiruan yang diisi alur CMS yang sama dengan produksi.

import { useEffect, useMemo, useState } from "react";
import BilahPreview from "../bersama/BilahPreview.jsx";
import { SUMBER_PRATINJAU, siapkanPratinjau } from "../bersama/SemaiPreview.js";
import { buatSupabaseTiruan } from "../bersama/supabaseTiruan.js";
import RaporWeb from "./RaporWeb.jsx";
import css from "../bersama/preview.module.css";

const KEADAAN = ["", "tidak-berlaku", "batas-laju", "memuat", "gagal"];

/** Siswa bawaan: yang pertama punya tindak lanjut, supaya tahap tampil; selain itu siswa pertama. */
function siswaBawaan(dataset) {
  return dataset.siswa.find((s) => (s.tindak_lanjut ?? []).length > 0) ?? dataset.siswa[0];
}

function pilihSiswa(dataset, param) {
  if (!param) return siswaBawaan(dataset);
  if (/^\d+$/.test(param)) return dataset.siswa[Number(param) - 1] ?? siswaBawaan(dataset);
  return dataset.siswa.find((s) => s.kunci_sumber === param) ?? siswaBawaan(dataset);
}

/** Klien untuk keadaan paksaan; selain itu klien hasil semai (rapor lewat RLS dan fungsi tiruan). */
function klienKeadaan(siap, keadaan) {
  if (keadaan === "tidak-berlaku") return buatSupabaseTiruan({ paksaPublik: "tidak_berlaku" });
  if (keadaan === "batas-laju") return buatSupabaseTiruan({ paksaPublik: "batas_laju" });
  if (keadaan === "memuat") return buatSupabaseTiruan({ jeda: Infinity });
  if (keadaan === "gagal") return { rpc: () => Promise.reject(new Error("jaringan tiruan putus")) };
  return siap.klien;
}

export default function RaporPreview() {
  const param = useMemo(() => new URLSearchParams(window.location.search), []);
  const data = param.get("data") ?? "telkom";
  const keadaan = KEADAAN.includes(param.get("keadaan") ?? "") ? param.get("keadaan") ?? "" : "";
  const tren = param.get("tren") === "1";
  const [siap, setSiap] = useState(null);
  const [galat, setGalat] = useState(null);

  useEffect(() => {
    let batal = false;
    siapkanPratinjau(data).then(
      (h) => {
        // Sakelar CMS di Supabase tiruan, diset sebelum rapor dimuat (klien tiruan di-cache per sumber).
        for (const b of h.klien.tiruan.db.nir_sekolah) b.tren_perkembangan = tren;
        if (!batal) setSiap(h);
      },
      (e) => !batal && setGalat(String(e?.message ?? e)),
    );
    return () => {
      batal = true;
    };
  }, [data, tren]);

  const siswa = siap ? pilihSiswa(siap.dataset, param.get("siswa")) : null;
  const terbaru = siap?.periode.at(-1);
  const token = siswa ? terbaru?.murid[siswa.kunci_sumber]?.token ?? null : null;
  const klien = useMemo(() => (siap ? klienKeadaan(siap, keadaan) : null), [siap, keadaan]);

  const bilah = (
    <BilahPreview
      judul="Pratinjau Rapor Web"
      catatan={galat ? `Gagal menyiapkan data: ${galat}` : siap?.catatan}
      pilihan={[
        { nama: "data", label: "Data", nilai: data, hapus: ["siswa"], opsi: SUMBER_PRATINJAU.map((s) => ({ nilai: s, label: s })) },
        {
          nama: "siswa", label: "Siswa", nilai: siswa?.kunci_sumber ?? "",
          opsi: (siap?.dataset.siswa ?? []).map((s, i) => ({ nilai: s.kunci_sumber, label: `${i + 1}. ${s.nama} (${s.kelas_kunci})` })),
        },
        { nama: "keadaan", label: "Keadaan", nilai: keadaan, opsi: KEADAAN.map((k) => ({ nilai: k, label: k || "normal" })) },
        { nama: "tren", label: "Tren", nilai: tren ? "1" : "", opsi: [{ nilai: "", label: "mati" }, { nilai: "1", label: "menyala" }] },
      ]}
    />
  );

  if (!siap || !klien) {
    return (
      <>
        {bilah}
        {!galat && <p className={css.memuat}>Menyiapkan data pratinjau…</p>}
      </>
    );
  }

  return (
    <>
      {bilah}
      <RaporWeb key={`${data}|${token}|${keadaan}`} token={token} klien={klien} />
    </>
  );
}
