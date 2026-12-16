// Isi rapor web orang tua untuk satu periode (arsitektur 9.2). Semua label, nama karakter, teks
// indikator, warna kategori, dan jumlah tahap dibaca dari salinan template periode dan data
// siswa; komponen ini tidak menghitung angka baru.

import { useMemo, useState } from "react";
import { BarPersen, IkonKotak, Kartu, LabelKategori, LabelStatus } from "../bersama/Ui.jsx";
import Ikon from "../bersama/Ikon.jsx";
import { varNir, warnaKategori } from "../bersama/warna.js";
import { formatPersen, isiLabel, kalimatBeritaBaik } from "../lib/tampil.js";
import { daftarWaliKelas } from "../lib/teks.js";
import {
  daftarPerluPerhatian,
  karakterBelumDinilai,
  nilaiLabelPeriode,
  pecahLabelJumlah,
  petaIndikator,
  petaKarakter,
  tingkatArti,
  tingkatKategori,
  urutanKartu,
  warnaKarakter,
} from "./raporAlat.js";
import css from "./rapor.module.css";

/** Warna lingkaran nomor tahap: makin ke belakang makin pudar. */
// Latar dan warna angka per tahap. Angka tahap ke-3 memakai ungu gelap karena putih di atas ungu
// pudar hanya 3:1 (minimal 4,5:1).
const WARNA_TAHAP = [
  { latar: "ungu", teks: "putih" },
  { latar: "ungu-sedang", teks: "putih" },
  { latar: "ungu-pudar", teks: "ungu-gelap" },
];

const STRIP = "–";

function teksPersen(persen, pembulatan) {
  return typeof persen === "number" ? formatPersen(persen, pembulatan) : STRIP;
}

function gulirKe(id) {
  const el = typeof document !== "undefined" ? document.getElementById(id) : null;
  if (!el) return;
  const kurangiGerak = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: kurangiGerak ? "auto" : "smooth", block: "start" });
  el.querySelector("button")?.focus({ preventScroll: true });
}

function Hero({ periode }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const s = periode.siswa;
  const nilai = nilaiLabelPeriode(periode);
  const pembulatan = tt.aturan?.pembulatan;
  const kosong = typeof s.nilai_akhir_persen !== "number";
  const kar = pecahLabelJumlah(l.x_dari_n_karakter, { x: s.karakter_tercapai, n: s.total_karakter });
  const ind = pecahLabelJumlah(l.x_dari_n_indikator, { x: s.indikator_tercapai, n: s.total_indikator });
  const sudah = String(l.sudah_tercapai ?? "").toLowerCase();
  const jumlahPerhatian = (s.perlu_perhatian ?? []).length;

  return (
    <Kartu as="section" className={css.hero} aria-labelledby="nir-nama-siswa">
      <div className={css.siapa}>
        <IkonKotak nama="person" nada="ungu" />
        <div>
          <h1 id="nir-nama-siswa" className={css.nama}>{s.nama}</h1>
          <div className={css.kelasTeks}>{isiLabel(tt.tampilan?.format_kelas ?? "{kelas}", nilai)}</div>
        </div>
      </div>
      <div className={css.skor}>
        <h2 className={css.ttl}>
          <IkonKotak nama="fact_check" nada="lembut" />
          {l.pencapaian}
        </h2>
        <div className={css.besar}>
          <b className={css.angkaBesar} data-kosong={kosong ? "ya" : undefined}>
            {kosong ? STRIP : formatPersen(s.nilai_akhir_persen, pembulatan)}
          </b>
          <span className={css.ketBesar}>
            {kosong ? l.nilai_belum_dinilai : isiLabel(l.pencapaian_web_ket, nilai)}
          </span>
        </div>
        <BarPersen persen={s.nilai_akhir_persen} tebal="besar" />
      </div>
      <div className={css.chips}>
        <div className={css.chip}>
          <IkonKotak nama="favorite" nada="abu" />
          <b className={css.chipAngka} data-nada="hijau">{kar.utama}</b>
          <span className={css.chipKet}>{[kar.sisa, sudah].filter(Boolean).join(" ")}</span>
        </div>
        <div className={css.chip}>
          <IkonKotak nama="extension" nada="abu" />
          <b className={css.chipAngka} data-nada="hijau">{ind.utama}</b>
          <span className={css.chipKet}>{[ind.sisa, sudah].filter(Boolean).join(" ")}</span>
        </div>
        <div className={css.chip}>
          <IkonKotak nama="flag" nada="merah" />
          <b className={css.chipAngka} data-nada="merah">{jumlahPerhatian}</b>
          <span className={css.chipKet}>{l.perlu_perhatian_web}</span>
        </div>
      </div>
      {l.keterangan_periode && <p className={css.ketPeriode}>{isiLabel(l.keterangan_periode, nilai)}</p>}
    </Kartu>
  );
}

function BeritaBaik({ periode }) {
  const l = periode.template.tampilan?.label ?? {};
  return (
    <section className={css.berita} aria-label={l.berita_baik}>
      <span className={css.pil}>{l.berita_baik}</span>
      <p className={css.beritaTeks}>{kalimatBeritaBaik(periode.siswa, periode.template)}</p>
    </section>
  );
}

function BarisIndikator({ ind, teks, tt, bisaLihat, onLihat }) {
  const l = tt.tampilan?.label ?? {};
  const tingkat = tingkatKategori(tt.skala, ind.kategori);
  const belum = !!ind.belum_dinilai;
  const tingkatTampil = tingkat ?? { label: belum ? l.nilai_belum_dinilai : ind.kategori, warna: "abu" };
  const warna = warnaKategori(belum ? "abu" : tingkatTampil.warna);
  return (
    <div className={css.ind}>
      <p className={css.indTeks}>{teks}</p>
      <div className={css.indBaris}>
        <LabelKategori tingkat={tingkatTampil} />
        <BarPersen persen={belum ? null : ind.persen} warna={warna.isi} tebal="kecil" />
        <b className={css.indPersen}>{belum ? STRIP : teksPersen(ind.persen, tt.aturan?.pembulatan)}</b>
      </div>
      {bisaLihat && (
        <button type="button" className={css.lihat} onClick={onLihat}>
          {l.lihat_tindak_lanjut}
        </button>
      )}
    </div>
  );
}

function KartuKarakter({ k, periode, buka, onToggle, adaTahap, onLihat }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const info = petaKarakter(tt).get(k.kode) ?? { nama: k.kode, indikator: [] };
  const teksInd = petaIndikator(tt);
  const belum = karakterBelumDinilai(k);
  const kodeWarna = warnaKarakter(k);
  const warna = warnaKategori(kodeWarna);
  const status = belum ? l.nilai_belum_dinilai : k.tercapai ? l.tercapai : l.belum_tercapai;
  const daftarInd = (periode.siswa.indikator ?? []).filter((i) => i.karakter === k.kode);
  const idIsi = `nir-kar-${k.kode}`;

  return (
    <Kartu as="section" className={css.kar}>
      <button type="button" className={css.karKepala} aria-expanded={buka} aria-controls={idIsi} onClick={onToggle}>
        <span className={css.baris1}>
          <span className={css.karNama}>{info.nama}</span>
          <span className={css.karPersen} style={{ color: belum ? varNir("tinta-2") : warna.teks }}>
            {belum ? STRIP : teksPersen(k.persen, tt.aturan?.pembulatan)}
          </span>
        </span>
        <span className={css.baris2}>
          <LabelStatus warna={kodeWarna}>{status}</LabelStatus>
          <BarPersen persen={belum ? null : k.persen} warna={warna.isi} />
          <span className={css.jmlIndikator}>{isiLabel(l.n_indikator, { n: k.jumlah_indikator })}</span>
          <span className={css.panah} data-buka={buka ? "ya" : undefined}>
            <Ikon nama="expand_more" ukuran={20} />
          </span>
        </span>
      </button>
      {buka && (
        <div id={idIsi}>
          {daftarInd.map((ind) => (
            <BarisIndikator
              key={ind.kode}
              ind={ind}
              teks={teksInd.get(ind.kode)?.teks ?? ind.kode}
              tt={tt}
              bisaLihat={adaTahap.has(ind.kode)}
              onLihat={() => onLihat(ind.kode)}
            />
          ))}
        </div>
      )}
    </Kartu>
  );
}

function ButirPerhatian({ butir, periode, buka, onToggle }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const kar = petaKarakter(tt).get(butir.karakter);
  const teks = petaIndikator(tt).get(butir.kode)?.teks ?? butir.kode;
  const tingkat = tingkatKategori(tt.skala, butir.kategori);
  const warna = warnaKategori(tingkat?.warna ?? "merah");
  const nilai = [tingkat?.label, teksPersen(butir.persen, tt.aturan?.pembulatan)].filter(Boolean).join(" ");
  const idTahap = `nir-tahap-${butir.kode}`;

  const kepala = (
    <span className={css.itKepala}>
      <span className={css.itBaris1}>
        <span className={css.itKar}>{kar?.nama ?? butir.karakter}</span>
        <span className={css.itNilai} style={{ color: warna.teks }}>{nilai}</span>
      </span>
      <span className={css.itTeks}>{teks}</span>
      {butir.tahap && (
        <span className={css.itBaris3}>
          <span>{isiLabel(l.ringkas_tindak_lanjut, { n: butir.tahap.length })}</span>
          <span className={css.panah} data-buka={buka ? "ya" : undefined}>
            <Ikon nama="expand_more" ukuran={20} />
          </span>
        </span>
      )}
    </span>
  );

  return (
    <div className={css.it} id={`nir-tl-${butir.kode}`}>
      {butir.tahap ? (
        <button type="button" className={css.itTombol} aria-expanded={buka} aria-controls={idTahap} onClick={onToggle}>
          {kepala}
        </button>
      ) : (
        kepala
      )}
      {butir.tahap && buka && (
        <ol className={css.tahap} id={idTahap}>
          {butir.tahap.map((teksTahap, i) => (
            <li key={i} className={css.langkah}>
              <span
                className={css.no}
                style={{
                  background: varNir(WARNA_TAHAP[Math.min(i, WARNA_TAHAP.length - 1)].latar),
                  color: varNir(WARNA_TAHAP[Math.min(i, WARNA_TAHAP.length - 1)].teks),
                }}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <div>
                <div className={css.langkahJudul}>{isiLabel(l.tahap, { n: i + 1 })}</div>
                <p className={css.langkahTeks}>{teksTahap}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function PerluPerhatian({ periode, daftar, terbuka, onToggle }) {
  const l = periode.template.tampilan?.label ?? {};
  const adaTahap = daftar.some((b) => b.tahap);
  return (
    <Kartu as="section" className={css.pp} aria-labelledby="nir-judul-pp">
      <h2 id="nir-judul-pp" className={css.ttl}>
        <IkonKotak nama="flag" nada="merah" />
        {l.perlu_perhatian_web}
      </h2>
      {daftar.length === 0 ? (
        <p className={css.ppKosong}>{l.perlu_perhatian_kosong}</p>
      ) : (
        <>
          {adaTahap && l.pembuka_tindak_lanjut && <p className={css.ppSub}>{l.pembuka_tindak_lanjut}</p>}
          {daftar.map((b) => (
            <ButirPerhatian key={b.kode} butir={b} periode={periode} buka={terbuka.has(b.kode)} onToggle={() => onToggle(b.kode)} />
          ))}
        </>
      )}
    </Kartu>
  );
}

function ArtiPenilaian({ periode }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const tingkat = tingkatArti(tt.skala);
  if (!tingkat.length) return null;
  return (
    <Kartu as="section" className={css.legenda} aria-labelledby="nir-judul-arti">
      <h2 id="nir-judul-arti" className={css.ttl}>
        <IkonKotak nama="info" nada="lembut" />
        {l.arti_penilaian}
      </h2>
      <ul className={css.legendaDaftar}>
        {tingkat.map((t) => (
          <li key={t.kode} className={css.legendaButir}>
            <LabelKategori tingkat={t} />
            {t.keterangan && <span>{t.keterangan}</span>}
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

function TandaTangan({ periode }) {
  const l = periode.template.tampilan?.label ?? {};
  // Satu atau dua wali kelas (dipisah "; " di data), sama dengan kolom tanda tangan PDF.
  const isi = [
    ...daftarWaliKelas(periode.kelas?.wali_kelas).map((nama) => ({ judul: l.ttd_wali_kelas, nama })),
    { judul: l.ttd_kepala_sekolah, nama: periode.kepala_sekolah },
  ].filter((x) => x.nama);
  if (!isi.length) return null;
  return (
    <div className={css.ttd}>
      {isi.map((x) => (
        <Kartu key={`${x.judul}|${x.nama}`} className={css.ttdKartu}>
          <span className={css.ttdJudul}>{x.judul}</span>
          <b className={css.ttdNama}>{x.nama}</b>
        </Kartu>
      ))}
    </div>
  );
}

/** Seluruh isi rapor satu periode. `key` di pemanggil = id periode, supaya keadaan buka tutup ikut direset. */
export default function RaporIsi({ periode }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const kartu = useMemo(() => urutanKartu(periode.siswa), [periode.siswa]);
  const daftarPP = useMemo(() => daftarPerluPerhatian(periode), [periode]);
  const adaTahap = useMemo(() => new Set(daftarPP.filter((b) => b.tahap).map((b) => b.kode)), [daftarPP]);

  const [karBuka, setKarBuka] = useState(() => new Set(kartu.slice(0, 1).map((k) => k.kode)));
  const [tlBuka, setTlBuka] = useState(() => new Set(daftarPP.filter((b) => b.tahap).slice(0, 1).map((b) => b.kode)));

  const ganti = (set, kode) => {
    const baru = new Set(set);
    if (baru.has(kode)) baru.delete(kode);
    else baru.add(kode);
    return baru;
  };

  const lihat = (kode) => {
    setTlBuka((s) => new Set(s).add(kode));
    // Tunggu render berikutnya supaya tahap sudah terbuka sebelum digulir.
    requestAnimationFrame(() => gulirKe(`nir-tl-${kode}`));
  };

  return (
    <>
      <Hero periode={periode} />
      <BeritaBaik periode={periode} />
      <h2 className={css.judulBagian}>{l.pencapaian_per_karakter ?? l.pencapaian}</h2>
      <div className={css.daftarKartu}>
        {kartu.map((k) => (
          <KartuKarakter
            key={k.kode}
            k={k}
            periode={periode}
            buka={karBuka.has(k.kode)}
            onToggle={() => setKarBuka((s) => ganti(s, k.kode))}
            adaTahap={adaTahap}
            onLihat={lihat}
          />
        ))}
      </div>
      <PerluPerhatian periode={periode} daftar={daftarPP} terbuka={tlBuka} onToggle={(kode) => setTlBuka((s) => ganti(s, kode))} />
      <ArtiPenilaian periode={periode} />
      <TandaTangan periode={periode} />
    </>
  );
}
