// Dialog tanda tangan digital wali kelas. Gambar diolah di browser (ttdAlat.js), ditampilkan di
// pratinjau kolom tanda tangan PDF dengan bingkai yang sama rasionya dengan PDF, lalu disimpan ke
// nir_ttd_walas hanya setelah wali kelas menekan Simpan.

import { useId, useRef, useState } from "react";
import Ikon from "../bersama/Ikon.jsx";
import { Tombol } from "../bersama/Ui.jsx";
import { varNir } from "../bersama/warna.js";
import Dialog from "./Dialog.jsx";
import { PESAN_TTD, RASIO_TTD, TTD_JENIS, siapkanTtd } from "./ttdAlat.js";
import css from "./walas.module.css";

/**
 * @param {{ ttd: { status: string, gambar: string|null }, label: string, nama: string,
 *   duaWaliKelas: boolean, onSimpan: (gambar: string) => Promise<{ error?: any }>,
 *   onHapus: () => Promise<{ error?: any }>, onTutup: () => void, onToast: (t: string) => void }} props
 */
const CATATAN_WALAS = "Tanda tangan ini dicetak di kolom wali kelas pada setiap PDF yang Anda unduh. Rapor web orang tua tidak menampilkannya.";

export default function DialogTtd({ ttd, label, nama, duaWaliKelas, catatan = CATATAN_WALAS, onSimpan, onHapus, onTutup, onToast }) {
  const idJudul = useId();
  const input = useRef(null);
  const [draf, setDraf] = useState(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const tersedia = ttd.status === "siap";
  const tampil = draf ?? ttd.gambar;

  const pilih = async (e) => {
    const berkas = e.target.files?.[0];
    e.target.value = "";
    if (!berkas) return;
    setGalat("");
    setSibuk(true);
    try {
      const h = await siapkanTtd(berkas);
      if (h.ok) setDraf(h.gambar);
      else setGalat(PESAN_TTD[h.kode] ?? PESAN_TTD.tidak_terbaca);
    } catch {
      setGalat(PESAN_TTD.tidak_terbaca);
    } finally {
      setSibuk(false);
    }
  };

  const simpan = async () => {
    setSibuk(true);
    const r = await onSimpan(draf).catch((e) => ({ error: e }));
    setSibuk(false);
    if (r?.error) {
      setGalat("Tanda tangan belum tersimpan. Coba lagi.");
      return;
    }
    setDraf(null);
    onToast("Tanda tangan tersimpan. PDF berikutnya memuat tanda tangan ini.");
    onTutup();
  };

  const hapus = async () => {
    setSibuk(true);
    const r = await onHapus().catch((e) => ({ error: e }));
    setSibuk(false);
    if (r?.error) {
      setGalat("Tanda tangan belum terhapus. Coba lagi.");
      return;
    }
    onToast("Tanda tangan dihapus. PDF kembali tanpa tanda tangan.");
  };

  const kaki = draf ? (
    <>
      <Tombol gaya="garis" onClick={() => { setDraf(null); setGalat(""); }} disabled={sibuk}>Batal</Tombol>
      <Tombol gaya="isi" ikon="save" onClick={simpan} disabled={sibuk}>Simpan</Tombol>
    </>
  ) : (
    <>
      {ttd.gambar && (
        <Tombol gaya="garis" ikon="delete" onClick={hapus} disabled={sibuk || !tersedia}>Hapus</Tombol>
      )}
      <Tombol gaya="isi" ikon="upload" onClick={() => input.current?.click()} disabled={sibuk || !tersedia}>
        {ttd.gambar ? "Ganti Gambar" : "Pilih Gambar"}
      </Tombol>
    </>
  );

  return (
    <Dialog judul="Tanda Tangan Digital" ikon="draw" idJudul={idJudul} onTutup={onTutup} kaki={kaki}>
      <p className={css.catatan}>{catatan}</p>

      <div className={css.ttdPratinjau} aria-label="Pratinjau kolom tanda tangan di PDF">
        <span className={css.ttdLabel}>{label}</span>
        <div className={css.ttdBingkai} style={{ aspectRatio: String(RASIO_TTD) }} data-kosong={tampil ? undefined : "ya"}>
          {tampil ? (
            <img src={tampil} alt={`Tanda tangan ${nama}`} />
          ) : (
            <span>{sibuk ? "Mengolah gambar…" : "Belum ada tanda tangan"}</span>
          )}
        </div>
        <span className={css.ttdNama}>{nama}</span>
      </div>
      {draf && <p className={css.catatan}>Ini pratinjau. Tekan Simpan untuk memakainya di PDF.</p>}

      <ul className={css.ttdPetunjuk}>
        <li>Foto tanda tangan dengan tinta gelap di atas kertas putih polos.</li>
        <li>Latar putih dibuang dan gambar dipangkas otomatis supaya pas di bingkai.</li>
        <li>PNG, JPG, atau WEBP, paling besar 5 MB.</li>
        {duaWaliKelas && <li>Kelas ini punya dua wali kelas; tanda tangan Anda dicetak di kolom wali kelas pertama.</li>}
      </ul>

      {!tersedia && ttd.status !== "memuat" && (
        <p className={css.peringatan} data-galat="ya" role="alert">
          <Ikon nama="error" ukuran={18} warna={varNir("merah")} />
          Fitur tanda tangan belum aktif untuk akun ini. Hubungi admin sekolah.
        </p>
      )}
      {galat && (
        <p className={css.peringatan} data-galat="ya" role="alert">
          <Ikon nama="error" ukuran={18} warna={varNir("merah")} />
          {galat}
        </p>
      )}
      <input ref={input} type="file" accept={TTD_JENIS.join(",")} hidden onChange={pilih} />
    </Dialog>
  );
}
