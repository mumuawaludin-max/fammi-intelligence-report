import { useState } from "react";
import {
  ArrowRight, Books, Brain, ChartPolar, Check, HouseLine, Lightbulb, LinkSimple, Lock, Path, PuzzlePiece, ChalkboardTeacher,
  WarningCircle,
} from "@phosphor-icons/react";
import { ArahPil, JudulKartu } from "../komponen";
import { Dumbel, Radar } from "../grafik";
import { BIG_FIVE, SUMBU_ARAH } from "../data/instrumen.js";
import { KELAS, SEKOLAH, TAHAP_PERJALANAN, cariEkskul, hanyaOrtu, peluangSiswa, perluPerhatian } from "../data/sekolah.js";
import { profilTampil } from "./alat.js";

const JENIS_PERHATIAN = {
  "belum-menonjol": { label: "Minat belum menonjol", pil: "tunggu" },
  mapel: { label: "Dukungan mata pelajaran", pil: "info" },
};

function Daftar({ isi, jenis }) {
  return (
    <ul className={`d-daftar ${jenis || ""}`}>
      {isi.map((t) => <li key={t}>{t}</li>)}
    </ul>
  );
}

/**
 * Profil Minat Bakat Siswa: hasil individu, mata pelajaran yang memberi ruang dan yang perlu
 * perhatian, ekskul dan kegiatan penunjang, serta contoh dukungan di sekolah dan di rumah.
 */
export function ProfilSiswa({ siswa, kelas, sekolah, hidup }) {
  const profil = profilTampil(siswa, hidup);
  const peluang = peluangSiswa(siswa);
  const ortuSaja = hanyaOrtu(siswa.jenjang);
  const dataHidup = hidup?.id === siswa.id ? hidup : null;
  const seri = [];
  seri.push({ id: "ortu", label: "Pengamatan Ortu", nilai: profil.ortu, warna: "var(--tl-seri-ortu)" });
  if (profil.anak) seri.push({ id: "anak", label: "Jawaban Anak", nilai: profil.anak, warna: "var(--tl-seri-anak)" });
  const utama = profil.arahUtama.anak || profil.arahUtama.ortu;
  const belumMenonjol = siswa.perhatian?.jenis === "belum-menonjol";

  return (
    <div className="kolom longgar">
      <section className="kartu kepala pad d-hero">
        <div className="baris atas">
          <span className="d-avatar besar" aria-hidden="true">{siswa.nama.slice(0, 2).toUpperCase()}</span>
          <div>
            <p className="mata">Kelas {kelas.nama} · {sekolah.nama}</p>
            <h1 data-judul-layar tabIndex={-1}>Profil Minat Bakat {siswa.nama}</h1>
            <div className="baris rapat bungkus" style={{ marginTop: 8 }}>
              {belumMenonjol ? <span className="pil tunggu">Minat belum menonjol</span> : <ArahPil id={utama} awalan="Arah utama:" />}
              {!ortuSaja && profil.label !== "ortu" && (
                <span className={`pil ${profil.label === "sejalan" ? "ok" : "tunggu"}`}>{profil.label === "sejalan" ? "Sejalan dengan pengamatan ortu" : "Berbeda dengan pengamatan ortu"}</span>
              )}
              <span className="pil putih">{ortuSaja ? "Sumber: pengamatan ortu" : "Sumber: jawaban anak dan pengamatan ortu"}</span>
              {dataHidup && <span className="pil ok" title="Mengikuti alur keluarga di demo ini."><LinkSimple size={13} weight="bold" aria-hidden="true" /> Terhubung dengan aplikasi keluarga</span>}
            </div>
          </div>
        </div>
      </section>

      {siswa.perhatian && (
        <section className="kartu pad baris atas d-perhatian">
          <span className="ubin kuning" aria-hidden="true"><WarningCircle size={20} weight="fill" /></span>
          <div className="isi-sisa kolom rapat">
            <p className="tebal">{JENIS_PERHATIAN[siswa.perhatian.jenis].label}{siswa.perhatian.mapel ? `: ${siswa.perhatian.mapel}` : ""}</p>
            <p className="kecil">{siswa.perhatian.catatan}</p>
            <p className="kecil"><strong>Saran: </strong>{siswa.perhatian.saran}</p>
          </div>
        </section>
      )}

      <div className="d-grid2">
        <section className="kartu pad kolom">
          <JudulKartu ikon={ChartPolar} jenis="ungu" judul="Peta arah minat" sub={ortuSaja ? "Sumber: pengamatan ortu" : "Dua sudut pandang"} />
          <div className="d-radar">
            <Radar sumbu={SUMBU_ARAH} seri={seri} judul={`Peta arah minat ${siswa.nama}`} tampilNilai />
          </div>
          <div className="legenda">
            {profil.anak && <span><i className="bulat" style={{ "--warna": "var(--tl-seri-anak)" }} />Jawaban Anak</span>}
            <span><i className="bulat" style={{ "--warna": "var(--tl-seri-ortu)" }} />Pengamatan Ortu</span>
          </div>
        </section>

        <div className="kolom longgar">
          <section className="kartu pad kolom">
            <JudulKartu ikon={Path} judul="Perjalanan siswa" sub="Ringkasan yang tersedia untuk sekolah" />
            <ol className="d-tahap">
              {TAHAP_PERJALANAN.map((t) => {
                const lulus = siswa.tahap >= t.ke;
                return (
                  <li key={t.ke} className={lulus ? "lulus" : ""}>
                    <span aria-hidden="true">{lulus ? <Check size={13} weight="bold" /> : t.ke}</span>
                    {t.label}
                    <span className="sr">{lulus ? "sudah" : "belum"}</span>
                  </li>
                );
              })}
            </ol>
            {dataHidup?.fokus && (
              <div className="kartu lembut pad kolom rapat">
                <p className="kecil redup">Fokus yang disepakati keluarga</p>
                <p className="tebal">{dataHidup.fokus}</p>
                <p className="kecil">Lewat {dataHidup.misi}</p>
                <div className="baris">
                  <div className="bilah isi-sisa" role="img" aria-label={`Progres misi ${dataHidup.progres}%`}><span style={{ width: `${dataHidup.progres}%` }} /></div>
                  <strong className="kecil">{dataHidup.progres}%</strong>
                </div>
              </div>
            )}
            <p className="kecil redup baris rapat"><Lock size={14} weight="fill" aria-hidden="true" /> Refleksi pribadi tidak ditampilkan.</p>
          </section>

          <section className="kartu pad kolom">
            <JudulKartu ikon={Brain} judul="Ringkasan Big Five" sub="Skala 0 sampai 100" />
            <Dumbel baris={BIG_FIVE.map((b) => ({ id: b.id, label: b.label, a: profil.bigFive[b.id] }))} labelA="Skor" />
          </section>
        </div>
      </div>

      <div className="d-grid3">
        <section className="kartu pad kolom">
          <JudulKartu ikon={Books} jenis="hijau" judul="Mata pelajaran yang memberi ruang" sub="Tempat potensi bisa berkembang" />
          <Daftar isi={peluang.ruang} jenis="hijau" />
        </section>
        <section className="kartu pad kolom">
          <JudulKartu ikon={WarningCircle} jenis="kuning" judul="Pelajaran yang perlu perhatian" sub="Di luar arah minat utama" />
          <Daftar isi={peluang.perhatian} jenis="kuning" />
        </section>
        <section className="kartu pad kolom">
          <JudulKartu ikon={PuzzlePiece} jenis="ungu" judul="Ekskul dan kegiatan penunjang" sub="Bisa dipertimbangkan" />
          <div className="baris rapat bungkus">
            {peluang.ekskul.map((id) => {
              const e = cariEkskul(id);
              const ada = sekolah.ekskulAda.includes(id);
              return <span key={id} className={`pil ${ada ? "" : "netral"}`} title={ada ? "Sudah ada di sekolah" : "Belum ada di sekolah"}>{e.label}{ada ? "" : " · belum ada"}</span>;
            })}
          </div>
          <Daftar isi={peluang.kegiatan} />
        </section>
      </div>

      <div className="d-grid2">
        <section className="kartu pad kolom">
          <JudulKartu ikon={ChalkboardTeacher} judul="Contoh dukungan di sekolah" />
          <Daftar isi={peluang.sekolah} />
        </section>
        <section className="kartu pad kolom">
          <JudulKartu ikon={HouseLine} judul="Contoh dukungan di rumah" />
          <Daftar isi={peluang.rumah} />
        </section>
      </div>
    </div>
  );
}

/**
 * Siswa yang Perlu Perhatian: minatnya belum menonjol atau butuh dukungan di mata pelajaran
 * tertentu, dengan saran per siswa dan tautan ke profilnya.
 */
export function PerluPerhatian({ cakupan, peran, bukaSiswa }) {
  const [saring, setSaring] = useState("semua");
  const semua = perluPerhatian(cakupan);
  const tampil = saring === "semua" ? semua : semua.filter((x) => x.perhatian.jenis === saring);
  const hitung = { semua: semua.length, "belum-menonjol": semua.filter((x) => x.perhatian.jenis === "belum-menonjol").length, mapel: semua.filter((x) => x.perhatian.jenis === "mapel").length };
  const kelompok = KELAS.map((kl) => ({ kelas: kl, sekolah: SEKOLAH.find((s) => s.id === kl.sekolahId), siswa: tampil.filter((x) => x.kelasId === kl.id) })).filter((g) => g.siswa.length);
  const lingkup = peran === "walas" ? "kelas Anda" : peran === "kepsek" ? "sekolah Anda" : "tiga sekolah";

  return (
    <div className="kolom longgar">
      <section className="kartu kepala pad d-hero">
        <div>
          <p className="mata">{semua.length} siswa di {lingkup}</p>
          <h1 data-judul-layar tabIndex={-1}>Siswa yang Perlu Perhatian</h1>
          <p>Minat belum menonjol, atau butuh dukungan di mata pelajaran tertentu.</p>
        </div>
      </section>

      <div className="baris rapat bungkus" role="group" aria-label="Saring jenis perhatian">
        {[["semua", "Semua"], ["belum-menonjol", "Minat belum menonjol"], ["mapel", "Dukungan mata pelajaran"]].map(([id, label]) => (
          <button key={id} type="button" className={`chip ${saring === id ? "nyala" : ""}`} aria-pressed={saring === id} onClick={() => setSaring(id)}>
            {label} · {hitung[id]}
          </button>
        ))}
      </div>

      {kelompok.length === 0 && <div className="kartu kosong"><p className="kosong-judul">Tidak ada siswa pada saringan ini</p></div>}

      {kelompok.map((g) => (
        <section key={g.kelas.id} className="kolom" aria-label={`Kelas ${g.kelas.nama}`}>
          <h2 className="d-seksi">Kelas {g.kelas.nama}{peran === "yayasan" ? ` · ${g.sekolah.nama}` : ""}</h2>
          <div className="d-grid2">
            {g.siswa.map((x) => {
              const jenis = JENIS_PERHATIAN[x.perhatian.jenis];
              return (
                <article key={x.id} className="kartu pad kolom">
                  <div className="baris atas">
                    <span className="d-avatar" aria-hidden="true">{x.nama.slice(0, 2).toUpperCase()}</span>
                    <div className="isi-sisa">
                      <p className="jk-judul">{x.nama}</p>
                      <p className="kecil redup">Kelas {g.kelas.nama} · wali kelas {g.kelas.wali}</p>
                    </div>
                    <span className={`pil ${jenis.pil}`}>{jenis.label}{x.perhatian.mapel ? `: ${x.perhatian.mapel}` : ""}</span>
                  </div>
                  <p className="kecil">{x.perhatian.catatan}</p>
                  <div className="d-saran-satu">
                    <Lightbulb size={17} weight="fill" aria-hidden="true" />
                    <p className="kecil"><strong>Saran: </strong>{x.perhatian.saran}</p>
                  </div>
                  <button type="button" className="tb kedua kecil" style={{ alignSelf: "flex-start" }} onClick={() => bukaSiswa(x)}>
                    Buka profil {x.nama} <ArrowRight size={15} weight="bold" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
