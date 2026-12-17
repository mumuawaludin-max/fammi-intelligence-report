// Dashboard kepala sekolah modul nir (permintaan pemilik produk 2026-12-17). Sengaja sederhana:
// kepala sekolah mengatur nama dan tanda tangan yang tercetak di kolom Kepala Sekolah rapor, lalu
// melihat daftar rapor yang sudah terbit. Tidak ada data siswa di sini; PDF tetap diunduh wali
// kelas, dan tanda tangan kepala sekolah ikut tercetak di PDF itu.

import { useCallback, useEffect, useRef, useState } from "react";
import Ikon from "../bersama/Ikon.jsx";
import { IkonKotak, KeadaanPesan, Kerangka, Tombol } from "../bersama/Ui.jsx";
import { RASIO_TTD } from "../bersama/ttd.js";
import { varNir } from "../bersama/warna.js";
import tokens from "../nirTokens.module.css";
import { Kepala } from "../walas/DashboardWalas.jsx";
import DialogNama from "../walas/DialogNama.jsx";
import DialogTtd from "../walas/DialogTtd.jsx";
import css from "../walas/walas.module.css";
import k from "./kepsek.module.css";
import { useNirKepsek } from "./useNirKepsek.js";

const LABEL = "Kepala Sekolah";

function useToast() {
  const [teks, setTeks] = useState("");
  const waktu = useRef(null);
  const tampil = useCallback((t) => {
    setTeks(t);
    clearTimeout(waktu.current);
    waktu.current = setTimeout(() => setTeks(""), 3200);
  }, []);
  useEffect(() => () => clearTimeout(waktu.current), []);
  return [teks, tampil];
}

function angka(n) {
  return Number.isFinite(Number(n)) ? Number(n).toLocaleString("id-ID") : "-";
}

/**
 * @param {{ klien: object, session: object, onKeluar?: () => void }} props
 */
export default function DashboardKepsek({ klien, session, onKeluar }) {
  const d = useNirKepsek(klien);
  const [bukaNama, setBukaNama] = useState(false);
  const [bukaTtd, setBukaTtd] = useState(false);
  const [toast, tampilToast] = useToast();
  const nama = d.nama || session?.nama || "";
  const ttd = { status: d.status === "siap" ? "siap" : d.status === "memuat" ? "memuat" : "tidak_tersedia", gambar: d.ttd };
  const siap = d.status === "siap";

  let isi;
  if (d.status === "galat") {
    isi = (
      <KeadaanPesan ikon="error" nada="merah" judul="Data Belum Bisa Dimuat" peran="alert"
        aksi={<Tombol gaya="garis" onClick={d.muatUlang}>Coba Lagi</Tombol>}>
        Periksa koneksi lalu coba lagi.
      </KeadaanPesan>
    );
  } else if (d.status === "tidak_terikat") {
    isi = (
      <KeadaanPesan ikon="info" judul="Akun Belum Terhubung">
        Akun ini belum terhubung ke rapor sekolah. Hubungi admin Fammi.
      </KeadaanPesan>
    );
  } else {
    isi = (
      <>
        <section className={k.sambutan} aria-labelledby="nir-kepsek-judul">
          <h1 id="nir-kepsek-judul" className={k.judul}>
            {siap ? <>Halo, {nama || LABEL}</> : <Kerangka lebar="60%" tinggi={26} />}
          </h1>
          <p className={k.sub}>Atur nama dan tanda tangan yang tercetak di kolom {LABEL} pada rapor karakter.</p>
        </section>

        <div className={k.grid}>
          <section className={k.kartu} aria-labelledby="nir-kepsek-nama">
            <div className={k.kartuKepala}>
              <h2 id="nir-kepsek-nama" className={k.kartuJudul}>
                <IkonKotak nama="person" nada="ungu" />
                Nama di Rapor
              </h2>
            </div>
            <div className={k.namaBesar}>{siap ? nama || "Belum diisi" : <Kerangka lebar="70%" tinggi={22} />}</div>
            <p className={css.catatan}>Tercetak di kolom {LABEL} pada rapor web orang tua dan PDF.</p>
            <div className={k.kartuKaki}>
              <Tombol gaya="isi" ikon="edit" onClick={() => setBukaNama(true)} disabled={!siap}>Ubah Nama</Tombol>
            </div>
          </section>

          <section className={k.kartu} aria-labelledby="nir-kepsek-ttd">
            <div className={k.kartuKepala}>
              <h2 id="nir-kepsek-ttd" className={k.kartuJudul}>
                <IkonKotak nama="draw" nada="ungu" />
                Tanda Tangan Digital
              </h2>
              <span className={k.status} data-ada={d.ttd ? "ya" : undefined}>
                <Ikon nama={d.ttd ? "check" : "info"} ukuran={16} warna={d.ttd ? varNir("hijau") : varNir("abu-teks")} />
                {d.ttd ? "Tercetak di PDF" : "Belum ada"}
              </span>
            </div>
            <div className={css.ttdPratinjau} aria-label="Pratinjau kolom tanda tangan di PDF">
              <span className={css.ttdLabel}>{LABEL}</span>
              <div className={css.ttdBingkai} style={{ aspectRatio: String(RASIO_TTD) }} data-kosong={d.ttd ? undefined : "ya"}>
                {d.ttd ? <img src={d.ttd} alt={`Tanda tangan ${nama}`} /> : <span>Belum ada tanda tangan</span>}
              </div>
              <span className={css.ttdNama}>{nama}</span>
            </div>
            <p className={css.catatan}>Ikut tercetak di PDF yang diunduh wali kelas. Rapor web orang tua tidak menampilkannya.</p>
            <div className={k.kartuKaki}>
              <Tombol gaya="isi" ikon="upload" onClick={() => setBukaTtd(true)} disabled={!siap}>
                {d.ttd ? "Ganti Tanda Tangan" : "Unggah Tanda Tangan"}
              </Tombol>
            </div>
          </section>
        </div>

        <section className={k.kartu} aria-labelledby="nir-kepsek-periode">
          <div className={k.kartuKepala}>
            <h2 id="nir-kepsek-periode" className={k.kartuJudul}>
              <IkonKotak nama="ballot" nada="ungu" />
              Rapor Terbit
            </h2>
          </div>
          {!siap ? (
            <Kerangka tinggi={44} />
          ) : d.periode.length === 0 ? (
            <p className={k.kosong}>Belum ada rapor yang terbit. Nama dan tanda tangan Anda dipakai saat rapor pertama terbit.</p>
          ) : (
            <ul className={k.daftar}>
              {d.periode.map((p) => (
                <li key={p.kode} className={k.baris}>
                  <span className={k.barisJudul}>{p.label}</span>
                  <span className={k.barisAngka}>{angka(p.jumlah_kelas)} kelas · {angka(p.jumlah_siswa)} siswa</span>
                  {p.kepala_sekolah && p.kepala_sekolah !== nama && (
                    <span className={k.barisKet}>Tercetak atas nama {p.kepala_sekolah}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </>
    );
  }

  return (
    <div className={`${tokens.scope} ${css.halaman}`}>
      <main className={`${css.bungkus} ${k.bungkus}`}>
        <div className={css.atas}>
          <Kepala
            periode={{ identitas: d.sekolah ?? {} }}
            nama={nama}
            peranLabel={LABEL}
            onKeluar={onKeluar}
            onNama={siap ? () => setBukaNama(true) : undefined}
            onTtd={siap ? () => setBukaTtd(true) : undefined}
          />
        </div>
        {isi}
      </main>
      {bukaNama && (
        <DialogNama
          namaAwal={nama}
          label={`Nama ${LABEL}`}
          keterangan="Tercetak di kolom Kepala Sekolah pada rapor web dan PDF. Periode yang memakai nama kepala sekolah sebelumnya tidak berubah."
          onSimpan={d.ubahNama}
          onTutup={() => setBukaNama(false)}
          onToast={tampilToast}
        />
      )}
      {bukaTtd && (
        <DialogTtd
          ttd={ttd}
          label={LABEL}
          nama={nama}
          catatan="Tanda tangan ini dicetak di kolom Kepala Sekolah pada setiap PDF rapor yang diunduh wali kelas. Rapor web orang tua tidak menampilkannya."
          onSimpan={d.simpanTtd}
          onHapus={d.hapusTtd}
          onTutup={() => setBukaTtd(false)}
          onToast={tampilToast}
        />
      )}
      <div className={css.toast} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
