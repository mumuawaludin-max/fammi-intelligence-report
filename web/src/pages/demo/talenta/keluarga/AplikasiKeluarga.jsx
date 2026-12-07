import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, Bell, BookOpen, CaretDown, CaretRight, ChartPolar, Check, FolderOpen, House, Target, TrendUp, UserCircle,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { Lembar } from "../komponen";
import { ID_WADAH_LEMBAR, INDUK_LAYAR, TAB_KELUARGA, layarEfektif, tataLayar } from "../layarTalenta.js";
import { anakAktif, notifikasi, ortuAktif } from "../keadaan.js";
import { DaftarAkun, Kenalan, Landing, Login, Pembuka, PilihUsia } from "./LayarAwal";
import { Pembayaran, PilihPaket } from "./LayarBayar";
import Screening from "./LayarScreening";
import { HasilScreening, Kesepakatan } from "./LayarHasil";
import { BerandaAnak, CheckpointHarian, DetailProyek, MisiSaya } from "./LayarAnak";
import { BerandaOrtu, PerkembanganAnak, Psikoedukasi } from "./LayarOrtu";
import Portofolio from "./LayarPortofolio";
import Akun from "./LayarAkun";
import gaya from "./keluarga.module.css";

const INFO_TAB = {
  beranda: { label: "Beranda", ikon: House },
  hasil: { label: "Hasil", ikon: ChartPolar },
  perkembangan: { label: "Anak", ikon: TrendUp },
  belajar: { label: "Belajar", ikon: BookOpen },
  misi: { label: "Misi", ikon: Target },
  portofolio: { label: "Portofolio", ikon: FolderOpen },
  akun: { label: "Akun", ikon: UserCircle },
};

const JUDUL = {
  paket: "Paket", hasil: "Hasil Screening", sepakat: "Kesepakatan", perkembangan: "Perkembangan Anak",
  belajar: "Belajar", portofolio: "Portofolio", misi: "Misi Saya", checkpoint: "Checkpoint", proyek: "Proyek", beranda: "Beranda",
  landing: "awal", akun: "Akun",
};

const KOMPONEN = {
  ortu: {
    kenalan: Kenalan, landing: Landing, usia: PilihUsia, daftar: DaftarAkun, login: Login, paket: PilihPaket, bayar: Pembayaran,
    beranda: BerandaOrtu, screening: Screening, hasil: HasilScreening, sepakat: Kesepakatan,
    perkembangan: PerkembanganAnak, belajar: Psikoedukasi, portofolio: Portofolio, proyek: DetailProyek, akun: Akun,
  },
  anak: {
    beranda: BerandaAnak, screening: Screening, hasil: HasilScreening, sepakat: Kesepakatan, misi: MisiSaya,
    checkpoint: CheckpointHarian, proyek: DetailProyek, portofolio: Portofolio, akun: Akun,
  },
};

/**
 * Aplikasi keluarga (orang tua dan remaja), mobile-first, berjalan seperti aplikasi sungguhan dari
 * layar pembuka sampai pemakaian sehari-hari. Tanpa bingkai ponsel tiruan: di ponsel Android dan
 * iPhone aplikasinya memenuhi layar (bilah atas dan navigasi bawah menempel, isi menggulir di antaranya,
 * area aman bawah dihormati); di layar lebar ia tampil sebagai kolom selebar ponsel di tengah.
 */
export default function AplikasiKeluarga() {
  const { k, peran, layar: layarDiminta, kenal, pembuka, buka, kembali, gantiPeran, toast } = useTalenta();
  const [lembar, setLembar] = useState(null);
  const gulirRef = useRef(null);
  const layar = layarEfektif(k, peran, layarDiminta, kenal);
  const tata = tataLayar(k, peran, layar);
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const orang = peran === "ortu" ? ortu : anak;
  const pesan = tata === "tab" ? notifikasi(k, peran) : [];
  const baru = !kenal && !k.akun.terdaftar && !k.putaran.length && peran === "ortu";
  const Layar = KOMPONEN[peran][layar];

  // Layar baru mulai dari atas, dan fokus pindah ke judulnya supaya pembaca layar tahu isinya berganti.
  const pertama = useRef(true);
  useEffect(() => {
    gulirRef.current?.scrollTo(0, 0);
    if (pertama.current) {
      pertama.current = false;
      return;
    }
    gulirRef.current?.querySelector("[data-judul-layar]")?.focus({ preventScroll: true });
  }, [layar, peran]);

  const pilihProfil = (tujuan) => {
    setLembar(null);
    if (tujuan === peran) return;
    gantiPeran(tujuan);
    toast(`Beralih ke profil ${tujuan === "ortu" ? ortu.nama : anak.nama}.`);
  };

  return (
    <div className={gaya.keluarga}>
      <div className="aplikasi" data-peran={peran} data-tata={tata}>
        {tata === "tab" && (
          <header className="p-atas">
            <button type="button" className="p-profil" onClick={() => setLembar("profil")} aria-label={`Profil ${orang.nama}. Ganti profil`}>
              <span className="p-avatar" aria-hidden="true">{orang.inisial}</span>
              <span className="p-profil-teks">
                <small>{peran === "ortu" ? "Orang tua" : `${anak.labelJenjang}${anak.kelas ? ` · ${anak.kelas}` : ""}`}</small>
                {orang.nama}
              </span>
              <CaretDown size={14} weight="bold" aria-hidden="true" />
            </button>
            <span className="isi-sisa" />
            <button type="button" className="tb-ikon p-lonceng" onClick={() => setLembar("pesan")} aria-label={pesan.length ? `Pemberitahuan, ${pesan.length} baru` : "Pemberitahuan"}>
              <Bell size={22} weight={pesan.length ? "fill" : "regular"} />
              {pesan.length > 0 && <i aria-hidden="true" />}
            </button>
          </header>
        )}
        {tata === "sub" && (
          <header className="p-atas sub">
            <button type="button" className="tb-ikon" onClick={kembali} aria-label={`Kembali ke ${JUDUL[INDUK_LAYAR[layar]] || "Beranda"}`}>
              <ArrowLeft size={22} weight="bold" />
            </button>
            <p className="p-atas-judul">{JUDUL[layar]}</p>
            <span className="p-atas-ruang" />
          </header>
        )}

        <div className="aplikasi-gulir" ref={gulirRef}>
          <main className={tata === "penuh" ? "p-penuh" : "p-isi"} key={`${peran}:${layar}`}>
            <Layar />
          </main>
        </div>

        {tata === "tab" && (
          <nav className="p-nav" aria-label="Menu utama">
            {TAB_KELUARGA[peran].map((id) => {
              const { label, ikon: Ikon } = INFO_TAB[id];
              const nyala = layar === id;
              return (
                <button key={id} type="button" className={nyala ? "nyala" : ""} aria-current={nyala ? "page" : undefined} onClick={() => buka(id)}>
                  <Ikon size={22} weight={nyala ? "fill" : "regular"} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {baru && <Pembuka key={pembuka} />}

        {lembar === "profil" && (
          <Lembar judul="Ganti profil" onTutup={() => setLembar(null)}>
            <div className="kolom rapat">
              {[["ortu", ortu, "Orang tua"], ["anak", anak, `Anak · ${anak.usia} tahun`]].map(([id, o, ket]) => (
                <button key={id} type="button" className={`p-baris-profil ${peran === id ? "nyala" : ""}`} aria-pressed={peran === id} onClick={() => pilihProfil(id)}>
                  <span className={`p-avatar besar ${id}`} aria-hidden="true">{o.inisial}</span>
                  <span className="isi-sisa">
                    <strong>{o.nama}</strong>
                    <small>{ket}</small>
                  </span>
                  {peran === id && <Check size={18} weight="bold" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </Lembar>
        )}

        {lembar === "pesan" && (
          <Lembar judul="Pemberitahuan" onTutup={() => setLembar(null)}>
            {pesan.length === 0 ? (
              <p className="redup" style={{ padding: "8px 0 16px" }}>Belum ada pemberitahuan baru.</p>
            ) : (
              <ul className="kolom rapat">
                {pesan.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className="p-baris-pesan"
                      onClick={() => {
                        setLembar(null);
                        buka(n.layar);
                      }}
                    >
                      <span className="ubin kecil" aria-hidden="true"><Bell size={15} weight="fill" /></span>
                      <span className="isi-sisa">
                        <strong>{n.judul}</strong>
                        <small>{n.teks}</small>
                      </span>
                      <CaretRight size={15} weight="bold" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Lembar>
        )}
        <div id={ID_WADAH_LEMBAR.ponsel} />
      </div>
    </div>
  );
}
