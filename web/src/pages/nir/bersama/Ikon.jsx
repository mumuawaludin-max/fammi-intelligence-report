// Ikon Material Filled sebagai SVG inline (data dari ikonMaterial.js, lisensi Apache-2.0).
// Tanpa innerHTML: path dirender sebagai elemen <path> biasa.

import { KOTAK_IKON, dataIkon } from "./ikonMaterial.js";

/**
 * @param {{ nama: string, ukuran?: number, warna?: string, judul?: string, className?: string }} props
 *   warna: nilai CSS, bawaan currentColor (ikut warna teks induk). Pakai var(--nir-*), bukan hex.
 *   judul: isi bila ikon berdiri sendiri sebagai tombol atau penanda; tanpa judul ikon dianggap hiasan.
 */
export default function Ikon({ nama, ukuran = 18, warna = "currentColor", judul, className }) {
  const { d, aturanIsi } = dataIkon(nama);
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox={`0 0 ${KOTAK_IKON} ${KOTAK_IKON}`}
      fill={warna}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role={judul ? "img" : undefined}
      aria-hidden={judul ? undefined : true}
      aria-label={judul || undefined}
      focusable="false"
      style={{ flex: "none" }}
    >
      <path d={d} fillRule={aturanIsi} clipRule={aturanIsi} />
    </svg>
  );
}
