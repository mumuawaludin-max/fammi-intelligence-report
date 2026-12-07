import { useEffect, useRef } from "react";
import { CaretRight, Eye, MapTrifold, WarningCircle } from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { CAKUPAN } from "../layarTalenta.js";
import { YAYASAN, perluPerhatian } from "../data/sekolah.js";
import { formatTanggal } from "../keadaan.js";
import { posisi, semuaSiswa, siswaCakupan, siswaHidup } from "./alat.js";
import { PetaKelas, PetaSekolah, PetaYayasan } from "./HalamanPeta";
import { PerluPerhatian, ProfilSiswa } from "./HalamanSiswa";
import gaya from "./sekolah.module.css";

const ORANG = {
  walas: { inisial: "RT", nama: "Bu Ratna", peran: "Wali kelas 7 Melati" },
  kepsek: { inisial: "AR", nama: "Pak Arif", peran: "Kepala SMP Bina Cendekia" },
  yayasan: { inisial: YAYASAN.inisial, nama: YAYASAN.pembina, peran: YAYASAN.nama },
};

/**
 * Dashboard sekolah (wali kelas, kepala sekolah, yayasan), desktop-first dan hanya baca. Alurnya
 * peta yayasan atau sekolah, lalu kelas, lalu profil siswa, dengan tab Siswa yang Perlu Perhatian.
 */
export default function DasborSekolah() {
  const { k, peran, nav, setNav } = useTalenta();
  const akarRef = useRef(null);
  const hidup = siswaHidup(k);
  const daftar = semuaSiswa(hidup);
  const pos = posisi(peran, nav);
  const orang = ORANG[peran];
  const c = CAKUPAN[peran];
  const jumlahPerhatian = perluPerhatian(siswaCakupan(peran, daftar)).length;
  const tab = nav.tab === "perhatian" && !pos.siswa ? "perhatian" : "peta";

  const kunci = `${peran}:${tab}:${pos.tingkat}:${pos.sekolah?.id}:${pos.kelas?.id}:${pos.siswa?.id}`;
  const pertama = useRef(true);
  useEffect(() => {
    if (pertama.current) {
      pertama.current = false;
      return;
    }
    akarRef.current?.scrollIntoView({ block: "start" });
    akarRef.current?.querySelector("[data-judul-layar]")?.focus({ preventScroll: true });
  }, [kunci]);

  const remah = [];
  if (!c.sekolahId) remah.push({ label: YAYASAN.nama, nav: { sekolahId: null, kelasId: null, siswaId: null } });
  if (pos.sekolah && !c.kelasId) remah.push({ label: pos.sekolah.nama, nav: { sekolahId: pos.sekolah.id, kelasId: null, siswaId: null } });
  if (pos.kelas) remah.push({ label: `Kelas ${pos.kelas.nama}`, nav: { sekolahId: pos.kelas.sekolahId, kelasId: pos.kelas.id, siswaId: null } });
  if (pos.siswa) remah.push({ label: pos.siswa.nama, nav: null });

  const bukaSiswa = (siswa) => setNav({ tab: "peta", sekolahId: siswa.sekolahId, kelasId: siswa.kelasId, siswaId: siswa.id });
  const bukaKelas = (kelas) => setNav({ tab: "peta", sekolahId: kelas.sekolahId, kelasId: kelas.id, siswaId: null });
  const bukaSekolah = (sekolah) => setNav({ tab: "peta", sekolahId: sekolah.id, kelasId: null, siswaId: null });
  const alat = { daftar, hidup, bukaSiswa, bukaKelas, bukaSekolah };

  let halaman;
  if (tab === "perhatian") halaman = <PerluPerhatian {...alat} cakupan={siswaCakupan(peran, daftar)} peran={peran} />;
  else if (pos.tingkat === "siswa") halaman = <ProfilSiswa {...alat} siswa={daftar.find((x) => x.id === pos.siswa.id)} kelas={pos.kelas} sekolah={pos.sekolah} />;
  else if (pos.tingkat === "kelas") halaman = <PetaKelas {...alat} kelas={pos.kelas} sekolah={pos.sekolah} />;
  else if (pos.tingkat === "sekolah") halaman = <PetaSekolah {...alat} sekolah={pos.sekolah} />;
  else halaman = <PetaYayasan {...alat} />;

  return (
    <div className={gaya.dasbor} ref={akarRef}>
      <header className="d-kepala">
        <div className="d-merek">
          <img src="/favicon-512.png" alt="" width="34" height="34" />
          <div>
            <p className="d-merek-kecil">Talent & Life Design</p>
            <p className="d-merek-judul">Insight Sekolah</p>
          </div>
        </div>

        <div className="d-tab" role="tablist" aria-label="Bagian dashboard">
          <button type="button" role="tab" aria-selected={tab === "peta"} className={tab === "peta" ? "nyala" : ""} onClick={() => setNav({ tab: "peta" })}>
            <MapTrifold size={17} weight={tab === "peta" ? "fill" : "regular"} aria-hidden="true" />
            Peta Minat Bakat
          </button>
          <button type="button" role="tab" aria-selected={tab === "perhatian"} className={tab === "perhatian" ? "nyala" : ""} onClick={() => setNav({ tab: "perhatian", siswaId: null })}>
            <WarningCircle size={17} weight={tab === "perhatian" ? "fill" : "regular"} aria-hidden="true" />
            Siswa yang Perlu Perhatian
            <span className="d-hitung">{jumlahPerhatian}</span>
          </button>
        </div>

        <div className="d-kanan">
          <span className="pil netral" title="Akun ini hanya dapat membaca data."><Eye size={14} weight="fill" aria-hidden="true" /> Hanya lihat</span>
          <div className="d-orang">
            <span className="d-avatar" aria-hidden="true">{orang.inisial}</span>
            <span>
              <strong>{orang.nama}</strong>
              <small>{orang.peran}</small>
            </span>
          </div>
        </div>
      </header>

      <div className="d-bawah-kepala">
        <nav className="d-remah" aria-label="Jejak navigasi">
          {(tab === "peta" ? remah : remah.slice(0, 1)).map((r, i, semua) => (
            <span key={r.label} className="baris rapat">
              {i > 0 && <CaretRight size={13} weight="bold" aria-hidden="true" />}
              {r.nav && i < semua.length - 1 ? (
                <button type="button" onClick={() => setNav(r.nav)}>{r.label}</button>
              ) : (
                <span aria-current="page">{r.label}</span>
              )}
            </span>
          ))}
        </nav>
        <span className="kecil redup">Diperbarui {formatTanggal(k.hariKe)}</span>
      </div>

      <main className="d-isi" key={kunci}>{halaman}</main>
    </div>
  );
}
