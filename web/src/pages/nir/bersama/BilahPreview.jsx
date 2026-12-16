// Bilah kecil di atas pratinjau dev nir: pilih sumber data dan parameter lain lewat URL.
// Hanya dipakai berkas *Preview (dev server). Penanda sumber selalu tampil: fixture dan bundle
// yang jatuh ke fixture bertanda "Data contoh", hanya bundle yang termuat bertanda "Data asli lokal",
// supaya tangkapan layar pratinjau tidak terbaca sebagai temuan nyata.

import tokens from "../nirTokens.module.css";
import css from "./preview.module.css";
import { penandaSumber } from "./SemaiPreview.js";

/** Ganti satu parameter URL lalu muat ulang pratinjau. Nilai kosong menghapus parameter. */
function gantiParam(nama, nilai, hapus = []) {
  const p = new URLSearchParams(window.location.search);
  if (nilai) p.set(nama, nilai);
  else p.delete(nama);
  for (const h of hapus) p.delete(h);
  window.location.search = p.toString();
}

/**
 * @param {{ judul: string, pilihan: Array<{ nama: string, label: string, nilai: string,
 *   opsi: Array<{ nilai: string, label: string }>, hapus?: string[] }>, catatan?: string|null }} props
 */
export default function BilahPreview({ judul, pilihan, catatan }) {
  const sumber = pilihan.find((p) => p.nama === "data")?.nilai ?? "";
  const penanda = penandaSumber(sumber);
  return (
    <div className={`${tokens.scope} ${css.bilah}`} role="region" aria-label="Kontrol pratinjau">
      <strong className={css.judul}>{judul}</strong>
      <span className={`${css.penanda} ${penanda.asli ? css.penandaAsli : ""}`}>{penanda.label}</span>
      {pilihan.map((p) => (
        <label key={p.nama} className={css.pilih}>
          <span>{p.label}</span>
          <select value={p.nilai} onChange={(e) => gantiParam(p.nama, e.target.value, p.hapus)}>
            {p.opsi.map((o) => (
              <option key={o.nilai} value={o.nilai}>{o.label}</option>
            ))}
          </select>
        </label>
      ))}
      {catatan && <span className={css.catatan}>{catatan}</span>}
    </div>
  );
}
