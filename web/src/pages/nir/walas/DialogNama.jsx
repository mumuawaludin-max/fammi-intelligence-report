// Dialog ganti nama sendiri, dipakai wali kelas dan kepala sekolah. Nama diperiksa di browser
// (periksaNama) lalu sekali lagi di Postgres (nir_nama_sah), dan baru dipakai rapor setelah
// pemiliknya menekan Simpan.

import { useEffect, useId, useRef, useState } from "react";
import Ikon from "../bersama/Ikon.jsx";
import { Tombol } from "../bersama/Ui.jsx";
import { varNir } from "../bersama/warna.js";
import Dialog from "./Dialog.jsx";
import { NAMA_MAKS, periksaNama } from "./walasAlat.js";
import css from "./walas.module.css";

const PESAN_SERVER = {
  "nir:nama_tidak_sah": `Nama belum sesuai. Tulis satu nama, paling panjang ${NAMA_MAKS} karakter.`,
  "nir:nama_dipakai": "Nama ini sudah dipakai akun wali kelas lain di sekolah Anda. Hubungi admin.",
};

/**
 * @param {{ namaAwal: string, label: string, keterangan: string,
 *   onSimpan: (nama: string) => Promise<{ error?: any }>, onTutup: () => void, onToast: (t: string) => void }} props
 */
export default function DialogNama({ namaAwal, label, keterangan, onSimpan, onTutup, onToast }) {
  const idJudul = useId();
  const idIsian = useId();
  const idKet = useId();
  const [nilai, setNilai] = useState(namaAwal ?? "");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const isian = useRef(null);
  // Efek anak berjalan lebih dulu: showModal di Dialog sudah memindah fokus ke tombol Tutup, lalu
  // efek ini memindahkannya ke isian supaya nama langsung bisa diketik dan Enter menyimpan.
  useEffect(() => {
    isian.current?.focus();
    isian.current?.select();
  }, []);
  const cek = periksaNama(nilai);
  const sama = cek.ok && cek.nama === String(namaAwal ?? "").trim().replace(/\s+/g, " ");

  const simpan = async (e) => {
    e?.preventDefault();
    if (!cek.ok) {
      setGalat(cek.pesan);
      return;
    }
    if (sama) {
      onTutup();
      return;
    }
    setSibuk(true);
    const r = await onSimpan(cek.nama).catch((x) => ({ error: x }));
    setSibuk(false);
    if (r?.error) {
      const kode = String(r.error?.message ?? "").match(/nir:[a-z_]+/)?.[0];
      setGalat(PESAN_SERVER[kode] ?? "Nama belum tersimpan. Coba lagi.");
      return;
    }
    onToast("Nama tersimpan. Rapor web dan PDF memakai nama baru.");
    onTutup();
  };

  const kaki = (
    <>
      <Tombol gaya="garis" onClick={onTutup} disabled={sibuk}>Batal</Tombol>
      <Tombol gaya="isi" ikon="save" type="submit" form={idIsian + "f"} disabled={sibuk || !cek.ok}>Simpan</Tombol>
    </>
  );

  return (
    <Dialog judul="Ubah Nama" ikon="edit" idJudul={idJudul} onTutup={onTutup} kaki={kaki}>
      <form id={idIsian + "f"} className={css.isianNama} onSubmit={simpan} noValidate>
        <label htmlFor={idIsian} className={css.isianLabel}>{label}</label>
        <input
          id={idIsian}
          ref={isian}
          type="text"
          value={nilai}
          maxLength={NAMA_MAKS * 2}
          autoComplete="name"
          aria-describedby={idKet}
          aria-invalid={galat ? "true" : undefined}
          onChange={(e) => { setNilai(e.target.value); setGalat(""); }}
          disabled={sibuk}
        />
        <span id={idKet} className={css.catatan}>{keterangan}</span>
      </form>
      {galat && (
        <p className={css.peringatan} data-galat="ya" role="alert">
          <Ikon nama="error" ukuran={18} warna={varNir("merah")} />
          {galat}
        </p>
      )}
    </Dialog>
  );
}
