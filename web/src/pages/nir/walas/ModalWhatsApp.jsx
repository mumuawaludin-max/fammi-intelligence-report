// Modal Kirim via WhatsApp: pesan dari template milik wali kelas (atau pesan bawaan template
// periode), placeholder wajib dijaga lewat pesanWhatsApp (C9, K27). Pesan bisa disimpan ke
// nir_template_wa. Kirim membuka https://wa.me/?text=... di tab baru tanpa nomor tujuan.

import { useState } from "react";
import Ikon from "../bersama/Ikon.jsx";
import { Tombol } from "../bersama/Ui.jsx";
import uiCss from "../bersama/ui.module.css";
import { ATRIBUT_TAUTAN_KELUAR, tautanRapor } from "../bersama/tautan.js";
import { PLACEHOLDER_WA_TERLARANG } from "../lib/kontrak.js";
import { pesanWhatsApp } from "../lib/tampil.js";
import Dialog from "./Dialog.jsx";
import { pesanGalat } from "./walasAlat.js";
import css from "./walas.module.css";

/** Pesan peringatan di bawah kotak pesan. */
function peringatan(hasil, terlarang) {
  if (terlarang.length) return { galat: true, teks: `Hapus ${terlarang.join(" dan ")} dari pesan. Data akun tidak boleh dikirim ke orang tua.` };
  if (!hasil.ok && hasil.kode === "placeholder_hilang") {
    return { galat: true, teks: `${hasil.hilang.join(" dan ")} wajib ada di pesan. Kembalikan supaya pesan bisa dikirim.` };
  }
  if (!hasil.ok && hasil.kode === "terlalu_panjang") return { galat: true, teks: "Pesan terlalu panjang. Persingkat pesan supaya bisa dikirim." };
  return { galat: false, teks: "Dilarang mengubah kata yang ada dalam tanda kurung siku [ ]" };
}

/**
 * @param {{ siswa: object, templateWa: string, wajib: string[], onSimpan: (isi: string) => Promise<any>,
 *   onTutup: () => void, onToast: (teks: string) => void }} props
 */
export default function ModalWhatsApp({ siswa, templateWa, wajib, onSimpan, onTutup, onToast }) {
  const [teks, setTeks] = useState(templateWa);
  const [menyimpan, setMenyimpan] = useState(false);
  const terlarang = PLACEHOLDER_WA_TERLARANG.filter((p) => teks.includes(p));
  const hasil = pesanWhatsApp(teks, { nama: siswa.nama, tautan: tautanRapor(siswa.token) }, wajib);
  const info = peringatan(hasil, terlarang);
  const bolehKirim = hasil.ok && !terlarang.length;

  const simpan = async () => {
    setMenyimpan(true);
    try {
      const r = await onSimpan(teks);
      onToast(r?.error ? pesanGalat(r.error, "Pesan belum tersimpan. Coba lagi.") : "Pesan tersimpan untuk pengiriman berikutnya.");
    } catch {
      onToast("Pesan belum tersimpan. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <Dialog
      idJudul="nir-judul-wa"
      judul="Kirim via WhatsApp"
      ikon="chat"
      onTutup={onTutup}
      kaki={
        <>
          <Tombol gaya="garis" ikon="save" onClick={simpan} disabled={!bolehKirim || menyimpan}>
            {menyimpan ? "Menyimpan…" : "Simpan Pesan"}
          </Tombol>
          {bolehKirim ? (
            <a className={uiCss.tombol} data-gaya="isi" href={hasil.url} {...ATRIBUT_TAUTAN_KELUAR} onClick={() => onTutup()}>
              <Ikon nama="chat" ukuran={18} />
              Kirim via WhatsApp
            </a>
          ) : (
            <Tombol gaya="isi" ikon="chat" disabled>Kirim via WhatsApp</Tombol>
          )}
        </>
      }
    >
      <div className={css.pesan}>
        <label htmlFor="nir-isi-wa" className={uiCss.srOnly}>Isi pesan WhatsApp</label>
        <textarea
          id="nir-isi-wa"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          aria-describedby="nir-peringatan-wa"
          spellCheck={false}
        />
        <div id="nir-peringatan-wa" className={css.peringatan} data-galat={info.galat ? "ya" : undefined} role={info.galat ? "alert" : undefined}>
          <Ikon nama="warning" ukuran={20} />
          <span>{info.teks}</span>
        </div>
      </div>
      <p className={css.catatan}>
        Untuk {siswa.nama}. WhatsApp akan terbuka dengan pesan ini; pilih kontak orang tua di sana.
      </p>
    </Dialog>
  );
}
