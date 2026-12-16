// Rincian tautan rapor satu siswa: salin, buka, dan ganti tautan dengan konfirmasi
// (nir_ganti_token, arsitektur 4.2). Token lama langsung tidak berlaku, begitu pula PDF dan QR lama.

import { useState } from "react";
import Ikon from "../bersama/Ikon.jsx";
import { Tombol } from "../bersama/Ui.jsx";
import uiCss from "../bersama/ui.module.css";
import { ATRIBUT_TAUTAN_KELUAR, tautanRapor } from "../bersama/tautan.js";
import Dialog from "./Dialog.jsx";
import { pesanGalat } from "./walasAlat.js";
import css from "./walas.module.css";

/**
 * @param {{ siswa: object, onSalin: (s: object) => void, onGanti: (muridId: string) => Promise<any>,
 *   onTutup: () => void, onToast: (teks: string) => void }} props
 */
export default function DialogTautan({ siswa, onSalin, onGanti, onTutup, onToast }) {
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [proses, setProses] = useState(false);
  const tautan = tautanRapor(siswa.token);

  const ganti = async () => {
    setProses(true);
    try {
      const r = await onGanti(siswa.murid_id);
      if (r?.error) onToast(pesanGalat(r.error, "Tautan belum terganti. Coba lagi."));
      else onToast("Tautan baru siap. Bagikan ulang ke orang tua.");
      setKonfirmasi(false);
    } catch {
      onToast("Tautan belum terganti. Coba lagi.");
    } finally {
      setProses(false);
    }
  };

  return (
    <Dialog idJudul="nir-judul-tautan" judul="Tautan Rapor" ikon="link" onTutup={onTutup}>
      <p className={css.catatan}>Tautan khusus orang tua atau wali {siswa.nama}.</p>
      <div className={css.tautanBaris}>
        <label htmlFor="nir-tautan" className={uiCss.srOnly}>Tautan rapor</label>
        <input id="nir-tautan" readOnly value={tautan} onFocus={(e) => e.target.select()} />
        <Tombol gaya="garis" ikon="link" onClick={() => onSalin(siswa)}>Salin</Tombol>
      </div>
      <a className={uiCss.tombol} data-gaya="garis" href={tautan} {...ATRIBUT_TAUTAN_KELUAR}>
        <Ikon nama="description" ukuran={18} />
        Buka Rapor
      </a>
      <div className={css.bagianBahaya}>
        <h3 className={css.bagianJudul}>Ganti Tautan</h3>
        <p className={css.catatan}>
          Pakai bila tautan tersebar ke orang yang tidak berhak. Tautan lama, PDF, dan QR yang sudah dibagikan langsung tidak berlaku.
        </p>
        {konfirmasi ? (
          <div className={css.konfirmasi} role="alert">
            <span>Ganti tautan rapor {siswa.nama}? Anda perlu membagikan ulang tautan baru ke orang tua.</span>
            <div className={css.dialogKaki}>
              <Tombol onClick={() => setKonfirmasi(false)} disabled={proses}>Batal</Tombol>
              <Tombol gaya="bahaya" onClick={ganti} disabled={proses}>{proses ? "Mengganti…" : "Ya, Ganti Tautan"}</Tombol>
            </div>
          </div>
        ) : (
          <div>
            <Tombol gaya="garis" ikon="block" onClick={() => setKonfirmasi(true)}>Ganti Tautan</Tombol>
          </div>
        )}
      </div>
    </Dialog>
  );
}
