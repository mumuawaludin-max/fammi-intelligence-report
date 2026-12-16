// Pratinjau CMS dari dataset di memori: rapor web (komponen RaporIsi milik nir-ui-rapor, dari
// bentukRaporPublik), ringkasan dashboard per kelas, dan penampil PDF. Tidak menghitung apa pun.

import { FilePdf } from "@phosphor-icons/react";
import { formatPersen } from "../../../nir/lib/tampil.js";
import RaporIsi from "../../../nir/rapor/RaporIsi.jsx";
import tokens from "../../../nir/nirTokens.module.css";
import "../../../nir/bersama/font.js";
import { Chip } from "./ui.jsx";
import c from "./nirCms.module.css";

/** Rapor web dari keluaran bentukRaporPublik, memakai komponen rapor orang tua yang sama. */
export function PratinjauRapor({ rapor }) {
  if (!rapor?.ok) return <p className={c.redup}>Rapor tidak tersedia ({rapor?.kode ?? "kosong"}).</p>;
  const p = rapor.periode[0];
  return (
    <div className={`${tokens.scope} ${c.rapor}`} aria-label="Pratinjau rapor web">
      <p className={c.raporJudul}>{p.template?.tampilan?.judul_web} · {p.sekolah?.nama} · {p.kelas?.label} · {p.label}</p>
      <RaporIsi key={`${p.id}-${p.siswa?.nama}`} periode={p} />
    </div>
  );
}

/** Ringkasan dashboard wali kelas per kelas dari dataset (dibaca apa adanya). */
export function PratinjauDashboard({ dataset }) {
  // Desimal rata-rata kelas sama dengan dashboard wali kelas (DashboardWalas): tetap
  // desimal_rata_kelas walau angkanya kebetulan bulat.
  const aturan = dataset?.periode?.template?.aturan?.pembulatan ?? {};
  const desimalRata = aturan.desimal_rata_kelas ?? 2;
  return (
    <div className={c.gulir}>
      <table className={c.tabel}>
        <thead>
          <tr><th>Kelas</th><th>Wali kelas</th><th>Siswa</th><th>Rata-rata</th><th>Terbaik</th><th>Perlu perhatian</th><th>Belum lengkap</th><th>PDF ditahan</th><th>Tindak lanjut</th></tr>
        </thead>
        <tbody>
          {(dataset?.kelas ?? []).map((k) => (
            <tr key={k.kelas_kunci}>
              <td className={c.tebal}>{k.kelas_label}</td>
              <td>{k.wali_kelas || <Chip nada="bahaya">kosong</Chip>}</td>
              <td className={c.angka}>{k.total_siswa}</td>
              <td className={c.angka}>{formatPersen(k.rata_rata_persen, aturan, desimalRata)}</td>
              <td className={c.angka}>{k.jumlah_terbaik}</td>
              <td className={c.angka}>{k.jumlah_perlu_perhatian}</td>
              <td className={c.angka}>{k.jumlah_belum_lengkap}</td>
              <td className={c.angka}>{k.jumlah_pdf_ditahan}</td>
              <td className={c.angka}>{k.jumlah_tindak_lanjut}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// URL blob per isi PDF. Tidak dicabut saat komponen dilepas supaya aman di StrictMode; isinya
// beberapa ratus KB dan ikut dibebaskan saat halaman ditutup.
const URL_PDF = new WeakMap();
function urlPdf(pdf) {
  if (!URL_PDF.has(pdf)) URL_PDF.set(pdf, URL.createObjectURL(new Blob([pdf], { type: "application/pdf" })));
  return URL_PDF.get(pdf);
}

/** Penampil PDF (Uint8Array) di iframe lewat blob URL. */
export function PenampilPdf({ pdf, judul = "Pratinjau PDF" }) {
  if (!pdf) return null;
  const url = urlPdf(pdf);
  return (
    <div className={c.tumpukRapat}>
      <iframe className={c.berkasPdf} src={url} title={judul} />
      <a className={`${c.tombolLembut} ${c.tautanTombol}`} href={url} download="pratinjau.pdf"><FilePdf size={16} weight="bold" aria-hidden="true" /> Buka PDF</a>
    </div>
  );
}
