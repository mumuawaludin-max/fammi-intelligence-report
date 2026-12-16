// Hasil uji teks terpanjang (C6): galat validasi, luberan PDF, dan PDF ekstrem yang bisa dibuka.

import { bentukRaporPublik } from "../../../nir/lib/pratinjau.js";
import { DaftarIsu, Pesan } from "./ui.jsx";
import { PenampilPdf, PratinjauRapor } from "./PratinjauRapor.jsx";
import c from "./nirCms.module.css";

export function HasilUjiEkstrem({ hasil, izinkanTanpaPdf = false }) {
  if (!hasil) return null;
  const { galat, luber, pdfTersedia, ekstrem, galatEkstrem } = hasil;
  return (
    <div className={c.tumpuk}>
      {galat.length > 0 && <Pesan nada="bahaya" judul="Template belum lolos validasi"><DaftarIsu isu={galat} /></Pesan>}
      {galatEkstrem && <Pesan nada="bahaya" judul="Dataset ekstrem gagal dibuat">{galatEkstrem}</Pesan>}
      {pdfTersedia === false && (
        <Pesan nada={izinkanTanpaPdf ? "peringatan" : "bahaya"} judul="Modul PDF belum tersedia">
          {izinkanTanpaPdf
            ? "Pratinjau dev mengizinkan lanjut tanpa uji PDF. Di produksi, versi ini tidak bisa disimpan atau diaktifkan sebelum uji PDF lolos."
            : "Uji teks terpanjang butuh modul PDF. Versi ini tidak bisa disimpan atau diaktifkan sampai modul PDF terpasang."}
        </Pesan>
      )}
      {pdfTersedia && luber?.length > 0 && (
        <Pesan nada="bahaya" judul={`${luber.length} bagian PDF tidak muat`}>
          <ul>{luber.map((x) => <li key={x}>{x}</li>)}</ul>
          <p>Pendekkan label atau teks indikator, atau kurangi batas jumlah butir, lalu uji ulang.</p>
        </Pesan>
      )}
      {hasil.lolos && <Pesan nada="aman">Teks terpanjang muat di PDF dan rapor web.</Pesan>}
      {hasil.pdf && <PenampilPdf pdf={hasil.pdf} judul="PDF uji teks terpanjang" />}
      {ekstrem && (
        <details>
          <summary className={c.tebal} style={{ cursor: "pointer" }}>Rapor web dengan teks terpanjang</summary>
          <div style={{ marginTop: 12 }}>
            <PratinjauRapor rapor={bentukRaporPublik(ekstrem.dataset, ekstrem.dataset.siswa[0].kunci_sumber, ekstrem.tindakLanjut, { token: ekstrem.token, kelengkapan: ekstrem.kelengkapan })} />
          </div>
        </details>
      )}
    </div>
  );
}
