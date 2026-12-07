import {
  ArrowRight, Books, Buildings, ChalkboardTeacher, ChartPolar, Funnel, GridFour, Lightbulb, PuzzlePiece, Student, Target,
  UsersThree, WarningCircle,
} from "@phosphor-icons/react";
import { ArahPil, JudulKartu } from "../komponen";
import { Cincin, Corong, LegendaArah, PetaPanas, Radar, TumpukArah } from "../grafik";
import { ARAH, SUMBU_ARAH } from "../data/instrumen.js";
import {
  PELUANG, SARAN_YAYASAN, SEKOLAH, URUTAN_PERAN, YAYASAN, arahTeratas, corong, hanyaOrtu, hitungArah, peminatEkskul,
  perluPerhatian, saranKelas, saranSekolah, susunKelompok,
} from "../data/sekolah.js";
import { bentukMinat, persen } from "./alat.js";

export function Kpi({ ikon: Ikon, jenis = "", nilai, label, sub }) {
  return (
    <div className="kartu pad d-kpi">
      <div className="baris">
        <span className={`ubin ${jenis}`} aria-hidden="true"><Ikon size={20} weight="fill" /></span>
        <p className="jk-judul">{label}</p>
      </div>
      <p className="angka">{nilai}</p>
      {sub && <p className="kecil redup">{sub}</p>}
    </div>
  );
}

export function Saran({ judul, sub, daftar }) {
  return (
    <section className="kartu pad kolom" aria-label={judul}>
      <JudulKartu ikon={Lightbulb} jenis="kuning" judul={judul} sub={sub} />
      <ol className="d-saran">
        {daftar.map((s, i) => (
          <li key={s.judul}>
            <span className="d-saran-nomor" aria-hidden="true">{i + 1}</span>
            <div>
              <p className="tebal">{s.judul}</p>
              <p className="kecil redup">{s.isi}</p>
              {s.arah && <ArahPil id={s.arah} awalan="Arah" />}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ringkas(daftar, jumlah) {
  return {
    terpetakan: daftar.length,
    jumlah,
    partisipasi: persen(daftar.length, jumlah),
    misi: daftar.filter((x) => x.tahap >= 3).length,
    perhatian: perluPerhatian(daftar).length,
  };
}

function BarisKpi({ r, satuan }) {
  return (
    <div className="d-grid4">
      <Kpi ikon={Student} jenis="ungu" label="Siswa terpetakan" nilai={r.terpetakan} sub={`dari ${r.jumlah} siswa ${satuan}`} />
      <Kpi ikon={ChartPolar} label="Partisipasi screening" nilai={`${r.partisipasi}%`} sub="Form lengkap" />
      <Kpi ikon={Target} jenis="hijau" label="Misi berjalan" nilai={r.misi} sub="Sudah ada kegiatan" />
      <Kpi ikon={WarningCircle} jenis="kuning" label="Perlu perhatian" nilai={r.perhatian} sub="Butuh dukungan" />
    </div>
  );
}

/** Peta Minat Bakat tingkat yayasan: pola lintas sekolah dan saran program. */
export function PetaYayasan({ daftar, bukaSekolah }) {
  const jumlah = SEKOLAH.reduce((j, sek) => j + sek.kelas.reduce((x, kl) => x + kl.jumlah, 0), 0);
  return (
    <div className="kolom longgar">
      <section className="kartu kepala pad d-hero">
        <div>
          <p className="mata">Pola lintas sekolah</p>
          <h1 data-judul-layar tabIndex={-1}>Peta Minat Bakat {YAYASAN.nama}</h1>
          <p>Minat bakat siswa di {SEKOLAH.length} sekolah.</p>
        </div>
      </section>

      <BarisKpi r={ringkas(daftar, jumlah)} satuan="di tiga sekolah" />

      <div className="d-grid2 lebar-kiri">
        <section className="kartu pad kolom">
          <JudulKartu ikon={GridFour} jenis="ungu" judul="Sebaran arah minat per sekolah" sub="Menurut arah utama" />
          <div className="kolom longgar">
            {SEKOLAH.map((sek) => {
              const siswa = daftar.filter((x) => x.sekolahId === sek.id);
              return (
                <div key={sek.id} className="kolom rapat">
                  <div className="baris antara">
                    <p className="tebal">{sek.nama}</p>
                    <span className="baris rapat">{arahTeratas(siswa).map((a) => <ArahPil key={a} id={a} />)}</span>
                  </div>
                  <TumpukArah hitung={hitungArah(siswa)} label={`Sebaran arah minat ${sek.nama}`} />
                </div>
              );
            })}
          </div>
          <LegendaArah />
        </section>

        <section className="kartu pad kolom">
          <JudulKartu ikon={Funnel} judul="Perjalanan siswa" sub="Dari screening sampai portofolio" />
          <Corong tahap={corong(daftar)} total={daftar.length} />
        </section>
      </div>

      <section className="kolom" aria-label="Sekolah">
        <h2 className="d-seksi">Telusuri per sekolah</h2>
        <div className="d-grid3">
          {SEKOLAH.map((sek) => {
            const siswa = daftar.filter((x) => x.sekolahId === sek.id);
            const total = sek.kelas.reduce((x, kl) => x + kl.jumlah, 0);
            return (
              <button key={sek.id} type="button" className="kartu pad kolom d-ubin" onClick={() => bukaSekolah(sek)}>
                <span className="baris">
                  <span className="ubin" aria-hidden="true"><Buildings size={20} weight="fill" /></span>
                  <span className="isi-sisa">
                    <span className="jk-judul" style={{ display: "block" }}>{sek.nama}</span>
                    <span className="kecil redup">{sek.kepala} · {sek.kelas.length} kelas</span>
                  </span>
                </span>
                <span className="baris">
                  <Cincin persen={persen(siswa.length, total)} ukuran={64} tebal={7} label={`Partisipasi screening ${sek.nama}`} />
                  <span className="kolom rapat isi-sisa">
                    <span className="kecil">{siswa.length} dari {total} siswa sudah screening</span>
                    <span className="kecil redup">{perluPerhatian(siswa).length} siswa perlu perhatian</span>
                  </span>
                </span>
                <span className="d-tautan">Buka peta sekolah <ArrowRight size={15} weight="bold" aria-hidden="true" /></span>
              </button>
            );
          })}
        </div>
      </section>

      <Saran judul="Saran tindak lanjut tingkat yayasan" sub="Dari pola lintas sekolah" daftar={SARAN_YAYASAN} />
    </div>
  );
}

/** Peta Minat Bakat Sekolah: gambaran seluruh siswa, pola lintas kelas, dan saran program. */
export function PetaSekolah({ daftar, sekolah, bukaKelas }) {
  const siswa = daftar.filter((x) => x.sekolahId === sekolah.id);
  const total = sekolah.kelas.reduce((x, kl) => x + kl.jumlah, 0);
  const bentuk = bentukMinat(siswa);
  const maks = Math.max(40, Math.ceil(Math.max(...Object.values(bentuk)) / 10) * 10);
  const ekskul = peminatEkskul(sekolah).slice(0, 6);
  const maksPeminat = Math.max(1, ...ekskul.map((e) => e.peminat));
  const [teratas] = arahTeratas(siswa, 1);

  return (
    <div className="kolom longgar">
      <section className="kartu kepala pad d-hero">
        <div>
          <p className="mata">{hanyaOrtu(sekolah.jenjang) ? "Bersumber dari pengamatan ortu" : "Jawaban anak dan pengamatan ortu"}</p>
          <h1 data-judul-layar tabIndex={-1}>Peta Minat Bakat {sekolah.nama}</h1>
          <p>Siswa yang sudah screening dan pola lintas kelas.</p>
        </div>
        <div className="d-hero-sisi">
          <p className="kecil">Arah terbanyak</p>
          <ArahPil id={teratas} />
        </div>
      </section>

      <BarisKpi r={ringkas(siswa, total)} satuan={`di ${sekolah.kelas.length} kelas`} />

      <div className="d-grid2">
        <section className="kartu pad kolom">
          <JudulKartu ikon={ChartPolar} jenis="ungu" judul="Bentuk minat sekolah" sub="Persen siswa per arah" />
          <div className="d-radar">
            <Radar sumbu={SUMBU_ARAH} seri={[{ id: "sekolah", label: sekolah.nama, nilai: bentuk, warna: "var(--tl-ungu)" }]} maks={maks} satuan="%" judul={`Bentuk minat ${sekolah.nama}`} tampilNilai />
          </div>
        </section>

        <section className="kartu pad kolom">
          <JudulKartu ikon={GridFour} judul="Pola lintas kelas" sub="Jumlah siswa per arah utama" />
          <PetaPanas baris={sekolah.kelas.map((kl) => ({ id: kl.id, label: kl.nama, hitung: hitungArah(siswa.filter((x) => x.kelasId === kl.id)) }))} />
          <p className="kecil redup">Makin pekat, makin banyak siswa.</p>
          <hr className="pisah" />
          <JudulKartu ikon={Funnel} judul="Perjalanan siswa" sebagai="h3" />
          <Corong tahap={corong(siswa)} total={siswa.length} />
        </section>
      </div>

      <div className="d-grid2">
        <section className="kartu pad kolom">
          <JudulKartu ikon={PuzzlePiece} jenis="hijau" judul="Peluang ekskul dan kegiatan penunjang" sub="Siswa yang arah utamanya cocok" />
          <ul className="d-ekskul">
            {ekskul.map((e) => (
              <li key={e.id}>
                <span className="tebal">{e.label}</span>
                <div className="bilah" role="img" aria-label={`${e.label}: ${e.peminat} siswa cocok`}><span style={{ width: `${(e.peminat / maksPeminat) * 100}%` }} /></div>
                <span className="d-ekskul-angka">{e.peminat}</span>
                <span className={`pil ${e.ada ? "ok" : "tunggu"}`}>{e.ada ? "Sudah ada" : "Belum ada"}</span>
              </li>
            ))}
          </ul>
        </section>
        <Saran judul="Saran tindak lanjut tingkat sekolah" sub="Dari pola lintas kelas" daftar={saranSekolah(sekolah)} />
      </div>

      <section className="kolom" aria-label="Kelas">
        <h2 className="d-seksi">Telusuri per kelas</h2>
        <div className="d-grid3">
          {sekolah.kelas.map((kl) => {
            const sk = siswa.filter((x) => x.kelasId === kl.id);
            return (
              <button key={kl.id} type="button" className="kartu pad kolom d-ubin" onClick={() => bukaKelas(kl)}>
                <span className="baris">
                  <span className="ubin" aria-hidden="true"><ChalkboardTeacher size={20} weight="fill" /></span>
                  <span className="isi-sisa">
                    <span className="jk-judul" style={{ display: "block" }}>Kelas {kl.nama}</span>
                    <span className="kecil redup">Wali kelas {kl.wali} · {sk.length} dari {kl.jumlah} siswa</span>
                  </span>
                </span>
                <TumpukArah hitung={hitungArah(sk)} label={`Sebaran arah minat kelas ${kl.nama}`} />
                <span className="baris rapat bungkus">
                  {arahTeratas(sk).map((a) => <ArahPil key={a} id={a} />)}
                  {perluPerhatian(sk).length > 0 && <span className="pil tunggu">{perluPerhatian(sk).length} perlu perhatian</span>}
                </span>
                <span className="d-tautan">Buka peta kelas <ArrowRight size={15} weight="bold" aria-hidden="true" /></span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function hitungMapel(siswa, kunci) {
  const hitung = new Map();
  for (const x of siswa) {
    if (x.perhatian?.jenis === "belum-menonjol") continue;
    const nama = PELUANG[x.utama][kunci][0];
    hitung.set(nama, (hitung.get(nama) || 0) + 1);
  }
  return [...hitung.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
}

/** Peta Minat Bakat Kelas: pemetaan satu kelas, saran pembelajaran, dan contoh pengelompokan. */
export function PetaKelas({ daftar, kelas, sekolah, bukaSiswa }) {
  const siswa = daftar.filter((x) => x.kelasId === kelas.id);
  const siswaSek = daftar.filter((x) => x.sekolahId === sekolah.id);
  const jelas = siswa.filter((x) => x.perhatian?.jenis !== "belum-menonjol");
  const belum = siswa.filter((x) => x.perhatian?.jenis === "belum-menonjol");
  const bentukKelas = bentukMinat(siswa);
  const bentukSekolah = bentukMinat(siswaSek);
  const maks = Math.max(40, Math.ceil(Math.max(...Object.values(bentukKelas), ...Object.values(bentukSekolah)) / 10) * 10);
  const kelompok = susunKelompok(siswa);
  const ruang = hitungMapel(siswa, "ruang");
  const perhatian = hitungMapel(siswa, "perhatian");

  return (
    <div className="kolom longgar">
      <section className="kartu kepala pad d-hero">
        <div>
          <p className="mata">{sekolah.nama} · Wali kelas {kelas.wali}</p>
          <h1 data-judul-layar tabIndex={-1}>Peta Minat Bakat Kelas {kelas.nama}</h1>
          <p>Bahan menyesuaikan kegiatan belajar dan membagi peran.</p>
        </div>
        <div className="d-hero-sisi">
          <p className="kecil">Dua arah terbanyak</p>
          <span className="baris rapat bungkus">{arahTeratas(siswa).map((a) => <ArahPil key={a} id={a} />)}</span>
        </div>
      </section>

      <BarisKpi r={ringkas(siswa, kelas.jumlah)} satuan={`kelas ${kelas.nama}`} />

      <section className="kartu pad kolom">
        <JudulKartu ikon={UsersThree} jenis="ungu" judul="Peta siswa menurut arah utama" sub="Pilih nama untuk membuka profil siswa">
          <span className="kecil redup">{siswa.length} siswa</span>
        </JudulKartu>
        <div className="d-peta">
          {ARAH.map((a) => {
            const isi = jelas.filter((x) => x.utama === a.id);
            return (
              <div key={a.id} className="d-kolom-arah" data-arah={a.id}>
                <p className="d-kolom-judul" title={a.ringkas}><i className="titik" aria-hidden="true" />{a.label}<span>{isi.length}</span></p>
                {isi.map((x) => (
                  <button key={x.id} type="button" className="d-siswa" onClick={() => bukaSiswa(x)}>
                    {x.nama}
                    {x.perhatian && <WarningCircle size={14} weight="fill" aria-label="Perlu perhatian" />}
                  </button>
                ))}
                {isi.length === 0 && <span className="kecil redup">Belum ada</span>}
              </div>
            );
          })}
        </div>
        {belum.length > 0 && (
          <div className="d-belum">
            <span className="kecil tebal">Minat belum menonjol</span>
            {belum.map((x) => (
              <button key={x.id} type="button" className="d-siswa netral" onClick={() => bukaSiswa(x)}>{x.nama}</button>
            ))}
          </div>
        )}
      </section>

      <div className="d-grid2">
        <section className="kartu pad kolom">
          <JudulKartu ikon={ChartPolar} judul="Bentuk minat kelas" sub="Dibandingkan dengan seluruh sekolah" />
          <div className="d-radar">
            <Radar
              sumbu={SUMBU_ARAH}
              maks={maks}
              judul={`Bentuk minat kelas ${kelas.nama} dibanding ${sekolah.nama}`}
              seri={[
                { id: "sekolah", label: sekolah.nama, nilai: bentukSekolah, warna: "var(--tl-seri-ortu)" },
                { id: "kelas", label: `Kelas ${kelas.nama}`, nilai: bentukKelas, warna: "var(--tl-ungu)" },
              ]}
            />
          </div>
          <div className="legenda">
            <span><i className="bulat" style={{ "--warna": "var(--tl-ungu)" }} />Kelas {kelas.nama}</span>
            <span><i className="bulat" style={{ "--warna": "var(--tl-seri-ortu)" }} />{sekolah.nama}</span>
          </div>
        </section>

        <div className="kolom longgar">
          <section className="kartu pad kolom">
            <JudulKartu ikon={Books} jenis="hijau" judul="Mata pelajaran dan arah minat kelas" sub="Menurut arah utama siswa" />
            <div className="d-grid2 rapat">
              <div className="kolom rapat">
                <p className="kecil tebal" style={{ color: "var(--tl-hijau)" }}>Memberi ruang bagi potensi</p>
                {ruang.map(([nama, n]) => <p key={nama} className="baris antara kecil"><span>{nama}</span><strong>{n} siswa</strong></p>)}
              </div>
              <div className="kolom rapat">
                <p className="kecil tebal" style={{ color: "var(--tl-kuning)" }}>Mungkin butuh dukungan</p>
                {perhatian.map(([nama, n]) => <p key={nama} className="baris antara kecil"><span>{nama}</span><strong>{n} siswa</strong></p>)}
              </div>
            </div>
          </section>
          <section className="kartu pad kolom">
            <JudulKartu ikon={Funnel} judul="Perjalanan siswa" sub="Dari screening sampai portofolio" />
            <Corong tahap={corong(siswa)} total={siswa.length} />
          </section>
        </div>
      </div>

      <div className="d-grid2">
        <Saran judul="Saran kegiatan belajar" sub={`Untuk kelas ${kelas.nama}`} daftar={saranKelas(kelas)} />
        <section className="kartu pad kolom">
          <JudulKartu ikon={PuzzlePiece} jenis="ungu" judul="Contoh pengelompokan siswa" sub="Tiap kelompok memuat tiga peran" />
          <div className="d-tabel-wadah">
            <table className="d-tabel">
              <thead>
                <tr>
                  <th scope="col">Kelompok</th>
                  {URUTAN_PERAN.map((p) => <th key={p} scope="col">{p}</th>)}
                </tr>
              </thead>
              <tbody>
                {kelompok.map((g) => (
                  <tr key={g.nama}>
                    <th scope="row">{g.nama}</th>
                    {URUTAN_PERAN.map((p) => (
                      <td key={p}>{g.anggota.filter((a) => a.peran === p).map((a) => a.nama).join(", ") || "Bergiliran"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="kecil redup">
            Peran bisa ditukar tiap proyek.
          </p>
        </section>
      </div>
    </div>
  );
}
