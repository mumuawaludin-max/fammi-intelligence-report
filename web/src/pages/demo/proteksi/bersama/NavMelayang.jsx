import { Ikon } from "../komponen";
import s from "./navMelayang.module.css";

/**
 * Bilah navigasi bawah yang melayang untuk aplikasi ponsel (orang tua dan remaja): kapsul putih
 * tembus pandang dengan bayangan lembut, dan penanda aktif berbentuk pil yang bergeser ke tab yang
 * dipilih. `tab` = [{ id, label, nama?, d? }] (ikon dari ikonData atau jalur SVG), `aktif` = id tab,
 * `nada` = "ungu" (orang tua) atau "remaja" (warna aplikasi remaja).
 *
 * `tengah` (pilihan) = tombol bulat yang menonjol di tengah bilah, untuk pintu masuk utama seperti
 * gim Sekolah PROTEKSI: { label, ikon, onPilih, titik }. Tombol ini bukan tab, jadi penanda aktif
 * melompati slotnya.
 */
export default function NavMelayang({ tab, aktif, onPilih, label = "Menu aplikasi", nada = "ungu", tengah }) {
  const indeks = Math.max(0, tab.findIndex((t) => t.id === aktif));
  const posTengah = tengah ? Math.ceil(tab.length / 2) : -1;
  const slot = (i) => (tengah && i >= posTengah ? i + 1 : i);
  const tombol = tab.map((t) => {
    const sekarang = t.id === aktif;
    return (
      <button
        key={t.id}
        type="button"
        className={`${s.tab} ${sekarang ? s.on : ""}`}
        aria-current={sekarang ? "page" : undefined}
        onClick={() => onPilih(t.id)}
      >
        <Ikon nama={t.nama} d={t.d} size={22} />
        <span className={s.label}>{t.label}</span>
      </button>
    );
  });
  if (tengah) {
    tombol.splice(
      posTengah,
      0,
      <button key="tengah" type="button" className={s.tengah} onClick={tengah.onPilih} aria-label={`Buka ${tengah.label}`}>
        <span className={s.bulat} aria-hidden="true">
          <span className={s.kilap} />
          {tengah.ikon}
          {tengah.titik && <i className={s.titik} />}
        </span>
        <span className={s.labelTengah}>{tengah.label}</span>
      </button>,
    );
  }
  return (
    <nav
      className={`${s.nav} ${nada === "remaja" ? s.remaja : ""} ${tengah ? s.adaTengah : ""}`}
      aria-label={label}
      style={{ "--jumlah": tab.length + (tengah ? 1 : 0), "--aktif": slot(indeks) }}
    >
      <span className={s.penanda} aria-hidden="true" />
      {tombol}
    </nav>
  );
}
