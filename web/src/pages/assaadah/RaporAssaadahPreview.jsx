// Pratinjau dev Rapor Yayasan Assa'adah (?preview=rapor-assaadah, boleh &halaman=<id>).
// Dengan &data=asli, dataset hasil `npm run assaadah:hitung` di web/assaadah-data-lokal/ dimuat.
// Folder itu gitignored dan build produksi tidak pernah mengemasnya; demo publik tetap memakai data contoh.

import { useEffect, useState } from "react";
import RaporYayasanAssaadah from "./RaporYayasanAssaadah";
import { RAPOR_CONTOH } from "./raporContoh";

const BERKAS_LOKAL = import.meta.env.DEV ? import.meta.glob("../../../assaadah-data-lokal/rapor-assaadah.json", { import: "default" }) : {};

export default function RaporAssaadahPreview() {
  const cari = new URLSearchParams(window.location.search);
  const halaman = cari.get("halaman");
  const mauAsli = cari.get("data") === "asli";
  const muat = Object.values(BERKAS_LOKAL)[0];
  const tanpaBerkas = mauAsli && !muat;
  const [hasil, setHasil] = useState({ data: mauAsli && muat ? null : RAPOR_CONTOH, pesan: "" });

  useEffect(() => {
    if (!mauAsli || !muat) return undefined;
    let hidup = true;
    muat()
      .then((d) => hidup && setHasil({ data: d, pesan: "" }))
      .catch((e) => hidup && setHasil({ data: RAPOR_CONTOH, pesan: `Gagal memuat dataset asli: ${e.message}` }));
    return () => {
      hidup = false;
    };
  }, [mauAsli, muat]);

  if (!hasil.data) return null;
  const pesan = tanpaBerkas ? "Dataset asli belum ada. Jalankan npm run assaadah:hitung dulu; sementara memakai data contoh." : hasil.pesan;
  return (
    <>
      {pesan && <p style={{ margin: 0, padding: "8px 16px", background: "#FAF1DC", fontSize: 13 }}>{pesan}</p>}
      <RaporYayasanAssaadah data={hasil.data} layarAwal={halaman} />
    </>
  );
}
