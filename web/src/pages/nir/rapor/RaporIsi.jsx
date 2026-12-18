// Isi rapor web orang tua untuk satu periode (arsitektur 9.2), satu halaman bergaya aplikasi:
// ringkasan bercincin, navigasi bagian yang menempel, Berita Baik dan Top N seperti PDF, kartu
// karakter yang bisa dibuka, dan perilaku perlu perhatian dengan tampilan yang sama dengan PDF
// (label karakter dan kategori, tanpa persen). Semua label, nama karakter, teks indikator, warna
// kategori, dan jumlah tahap dibaca dari salinan template periode dan data siswa; komponen ini
// tidak menghitung angka baru. Animasi angka hanya tampilan menuju nilai dari data.

import { useEffect, useMemo, useRef, useState } from "react";
import { BarPersen, IkonKotak, LabelKategori, LabelStatus } from "../bersama/Ui.jsx";
import Ikon from "../bersama/Ikon.jsx";
import { varNir, warnaKategori } from "../bersama/warna.js";
import { formatPersen, isiLabel, kalimatBeritaBaik } from "../lib/tampil.js";
import { daftarWaliKelas } from "../lib/teks.js";
import {
  daftarPerluPerhatian,
  daftarTop,
  inisialNama,
  karakterBelumDinilai,
  nilaiLabelPeriode,
  pecahLabelJumlah,
  petaIndikator,
  petaKarakter,
  tingkatArti,
  tingkatKategori,
  tindakLanjutIndikator,
  urutanKartu,
  warnaKarakter,
} from "./raporAlat.js";
import TrenPerkembangan from "./TrenPerkembangan.jsx";
import css from "./rapor.module.css";

// Latar dan warna angka per tahap. Angka tahap ke-3 memakai ungu gelap karena putih di atas ungu
// pudar hanya 3:1 (minimal 4,5:1).
const WARNA_TAHAP = [
  { latar: "ungu", teks: "putih" },
  { latar: "ungu-sedang", teks: "putih" },
  { latar: "ungu-pudar", teks: "ungu-gelap" },
];

const STRIP = "–";
const ID_BAGIAN = { ringkasan: "nir-bag-ringkasan", tren: "nir-bag-tren", karakter: "nir-bag-karakter", pp: "nir-bag-pp", arti: "nir-bag-arti" };

function teksPersen(persen, pembulatan) {
  return typeof persen === "number" ? formatPersen(persen, pembulatan) : STRIP;
}

function kurangiGerak() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function gulirKe(id, fokus = true) {
  const el = typeof document !== "undefined" ? document.getElementById(id) : null;
  if (!el) return;
  el.scrollIntoView({ behavior: kurangiGerak() ? "auto" : "smooth", block: "start" });
  if (fokus) el.querySelector("button")?.focus({ preventScroll: true });
}

/** Angka tampilan yang naik dari nol ke `target` (nilai dari data) saat pertama tampil. */
function useAngkaNaik(target, durasi = 900) {
  const [nilai, setNilai] = useState(() => (typeof target === "number" && kurangiGerak() ? target : 0));
  useEffect(() => {
    if (typeof target !== "number") return undefined;
    const lama = kurangiGerak() ? 0 : durasi;
    let bingkai = 0;
    const mulai = performance.now();
    const langkah = (kini) => {
      const t = lama ? Math.min(1, (kini - mulai) / lama) : 1;
      setNilai(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) bingkai = requestAnimationFrame(langkah);
    };
    bingkai = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(bingkai);
  }, [target, durasi]);
  return typeof target === "number" ? nilai : null;
}

/** Cincin persen SVG. Panjang busur = persen dari data, dibatasi 0..100 hanya supaya pas gambar. */
function Cincin({ persen, warna = "ungu", ukuran, tebal, children, className }) {
  const r = (ukuran - tebal) / 2;
  const keliling = 2 * Math.PI * r;
  const p = typeof persen === "number" && Number.isFinite(persen) ? Math.min(100, Math.max(0, persen)) : 0;
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setTampil(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={`${css.cincin} ${className ?? ""}`} style={{ width: ukuran, height: ukuran }}>
      <svg width={ukuran} height={ukuran} viewBox={`0 0 ${ukuran} ${ukuran}`} aria-hidden="true">
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke={varNir("abu")} strokeWidth={tebal} />
        <circle
          className={css.cincinIsi}
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={r}
          fill="none"
          stroke={varNir(warna)}
          strokeWidth={tebal}
          strokeLinecap="round"
          strokeDasharray={keliling}
          strokeDashoffset={tampil ? keliling * (1 - p / 100) : keliling}
          transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`}
        />
      </svg>
      <div className={css.cincinTengah}>{children}</div>
    </div>
  );
}

/** Deret ruas: `n` ruas, `x` terisi (jumlah dari data). Disembunyikan bila ruasnya terlalu banyak. */
function Ruas({ x, n }) {
  const total = Number(n) || 0;
  if (total < 1 || total > 40) return null;
  return (
    <span className={css.ruas} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={css.ruasButir} data-isi={i < x ? "ya" : undefined} style={{ "--urut": i }} />
      ))}
    </span>
  );
}

function Ringkasan({ periode, pemilihPeriode, jumlahPerhatian }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const s = periode.siswa;
  const nilai = nilaiLabelPeriode(periode);
  const pembulatan = tt.aturan?.pembulatan;
  const kosong = typeof s.nilai_akhir_persen !== "number";
  const angka = useAngkaNaik(kosong ? null : s.nilai_akhir_persen);
  const kar = pecahLabelJumlah(l.x_dari_n_karakter, { x: s.karakter_tercapai, n: s.total_karakter });
  const ind = pecahLabelJumlah(l.x_dari_n_indikator, { x: s.indikator_tercapai, n: s.total_indikator });

  return (
    <section id={ID_BAGIAN.ringkasan} className={`${css.kartu} ${css.hero} ${css.muncul}`} aria-labelledby="nir-nama-siswa">
      <div className={css.siapa}>
        <span className={css.avatar} aria-hidden="true">{inisialNama(s.nama) || <Ikon nama="person" ukuran={22} />}</span>
        <div className={css.siapaTeks}>
          <h1 id="nir-nama-siswa" className={css.nama}>{s.nama}</h1>
          <div className={css.kelasTeks}>{isiLabel(tt.tampilan?.format_kelas ?? "{kelas}", nilai)}</div>
        </div>
      </div>
      {pemilihPeriode && <div className={css.periodeBaris}>{pemilihPeriode}</div>}

      <div className={css.skor}>
        <Cincin persen={kosong ? null : s.nilai_akhir_persen} ukuran={116} tebal={12}>
          <b className={css.angkaBesar} data-kosong={kosong ? "ya" : undefined}>
            {kosong ? STRIP : formatPersen(angka, pembulatan)}
          </b>
          <span className={css.angkaKet}>{kosong ? l.nilai_belum_dinilai : l.tercapai}</span>
        </Cincin>
        <div className={css.skorTeks}>
          <h2 className={css.skorJudul}>{l.pencapaian}</h2>
          <p className={css.skorKet}>{kosong ? l.nilai_belum_dinilai : isiLabel(l.pencapaian_web_ket, nilai)}</p>
        </div>
        <button type="button" className={css.pintasPp} onClick={() => gulirKe(ID_BAGIAN.pp, false)}>
            <span className={css.pintasIkon} aria-hidden="true"><Ikon nama="flag" ukuran={18} /></span>
            <b className={css.pintasAngka}>{jumlahPerhatian}</b>
            <span className={css.pintasTeks}>{l.perlu_perhatian ?? l.perlu_perhatian_web}</span>
            <Ikon nama="arrow_forward" ukuran={18} />
          </button>
      </div>

      <div className={css.stat}>
        {[
          { ikon: "favorite", jml: kar, x: s.karakter_tercapai, n: s.total_karakter },
          { ikon: "extension", jml: ind, x: s.indikator_tercapai, n: s.total_indikator },
        ].map((b) => (
          <button key={b.ikon} type="button" className={css.statKartu} onClick={() => gulirKe(ID_BAGIAN.karakter, false)}>
            <IkonKotak nama={b.ikon} nada="abu" ukuran={18} />
            <span className={css.statTeks}>
              <span>
                <b className={css.statAngka}>{b.jml.utama}</b> <span className={css.statSatuan}>{b.jml.sisa}</span>
              </span>
              <span className={css.statKet}>{l.sudah_tercapai}</span>
            </span>
            <Ruas x={b.x} n={b.n} />
          </button>
        ))}
      </div>
      {l.keterangan_periode && <p className={css.ketPeriode}>{isiLabel(l.keterangan_periode, nilai)}</p>}
    </section>
  );
}

function NavBagian({ daftar }) {
  const [aktif, setAktif] = useState(daftar[0]?.id);
  const nav = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const amati = new IntersectionObserver(
      (masuk) => {
        const terlihat = masuk.filter((m) => m.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (terlihat[0]) setAktif(terlihat[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    for (const b of daftar) {
      const el = document.getElementById(b.id);
      if (el) amati.observe(el);
    }
    return () => amati.disconnect();
  }, [daftar]);

  useEffect(() => {
    const el = nav.current?.querySelector(`[data-id="${aktif}"]`);
    const wadah = nav.current;
    if (!el || !wadah) return;
    const kiri = el.offsetLeft - (wadah.clientWidth - el.offsetWidth) / 2;
    wadah.scrollTo({ left: Math.max(0, kiri), behavior: kurangiGerak() ? "auto" : "smooth" });
  }, [aktif]);

  return (
    <nav className={css.nav} aria-label="Bagian rapor">
      <div ref={nav} className={css.navIsi}>
        {daftar.map((b) => (
          <button
            key={b.id}
            type="button"
            data-id={b.id}
            className={css.navTombol}
            aria-current={aktif === b.id ? "true" : undefined}
            onClick={() => {
              setAktif(b.id);
              gulirKe(b.id, false);
            }}
          >
            <Ikon nama={b.ikon} ukuran={15} />
            {b.label}
            {typeof b.jumlah === "number" && <span className={css.navJumlah}>{b.jumlah}</span>}
          </button>
        ))}
      </div>
    </nav>
  );
}

function BeritaBaik({ periode }) {
  const l = periode.template.tampilan?.label ?? {};
  return (
    <section className={`${css.berita} ${css.muncul}`} aria-label={l.berita_baik}>
      <span className={css.pil}>
        <Ikon nama="favorite" ukuran={14} />
        {l.berita_baik}
      </span>
      <p className={css.beritaTeks}>{kalimatBeritaBaik(periode.siswa, periode.template)}</p>
    </section>
  );
}

function TopKarakter({ periode, onBuka }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const daftar = daftarTop(periode);
  if (!daftar.length || !l.top_karakter) return null;
  return (
    <section className={`${css.kartu} ${css.top} ${css.muncul}`} aria-labelledby="nir-judul-top">
      <h2 id="nir-judul-top" className={css.ttl}>
        <IkonKotak nama="emoji_events" nada="lembut" />
        {isiLabel(l.top_karakter, { n: tt.aturan?.top_n ?? daftar.length })}
      </h2>
      <ol className={css.topDaftar}>
        {daftar.map((k, i) => {
          const w = warnaKategori(k.warna);
          return (
            <li key={k.kode}>
              <button type="button" className={css.topButir} onClick={() => onBuka(k.kode)}>
                <span className={css.topNo} data-urut={i + 1}>{i + 1}</span>
                <span className={css.topIsi}>
                  <span className={css.topBaris}>
                    <span className={css.topNama}>{k.nama}</span>
                    <b className={css.topPersen} style={{ color: k.belum ? varNir("tinta-2") : w.teks }}>
                      {k.belum ? l.nilai_belum_dinilai : teksPersen(k.persen, tt.aturan?.pembulatan)}
                    </b>
                  </span>
                  <span className={css.topBaris}>
                    <span className={css.topKet}>{isiLabel(l.n_indikator, { n: k.jumlah_indikator })}</span>
                    <BarPersen persen={k.belum ? null : k.persen} warna={w.isi} tebal="kecil" className={css.topBar} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Daftar tahap bernomor; dipakai panduan penguatan dan panduan praktik baik. */
function DaftarTahap({ id, tahap, l, buka }) {
  return (
    <ol className={`${css.lipatIsi} ${css.tahap}`} id={id} inert={!buka}>
      {tahap.map((teksTahap, i) => {
        const w = WARNA_TAHAP[Math.min(i, WARNA_TAHAP.length - 1)];
        return (
          <li key={i} className={css.langkah} style={{ "--urut": i }}>
            <span className={css.no} style={{ background: varNir(w.latar), color: varNir(w.teks) }} aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <div className={css.langkahJudul}>{isiLabel(l.tahap, { n: i + 1 })}</div>
              <p className={css.langkahTeks}>{teksTahap}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Indikator positif (bukan perlu perhatian): praktik baik dibuka di dalam kartu, tepat di bawah
// indikatornya. Indikator perlu perhatian: tautan ke panduan penguatan di bagian perlu perhatian.
function BarisIndikator({ ind, teks, tt, tl, bisaLihat, onLihat, praktikBuka, onPraktik }) {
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
          <Ikon nama="arrow_forward" ukuran={14} />
        </button>
      )}
      {tl?.positif && (
        <>
          <button
            type="button"
            className={css.lihat}
            aria-expanded={praktikBuka}
            aria-controls={`nir-praktik-${ind.kode}`}
            onClick={onPraktik}
          >
            {l.lihat_praktik_baik ?? l.lihat_tindak_lanjut}
            <span className={css.lihatPanah} data-buka={praktikBuka ? "ya" : undefined} aria-hidden="true">
              <Ikon nama="arrow_forward" ukuran={14} />
            </span>
          </button>
          <div className={css.lipat} data-buka={praktikBuka ? "ya" : undefined}>
            <div className={css.lipatIsi} inert={!praktikBuka}>
              <div className={css.praktik} data-buka={praktikBuka ? "ya" : undefined}>
                <p className={css.praktikJudul}>
                  <Ikon nama="check" ukuran={15} />
                  {isiLabel(l.ringkas_praktik_baik ?? l.ringkas_tindak_lanjut, { n: tl.tahap.length })}
                </p>
                <DaftarTahap id={`nir-praktik-${ind.kode}`} tahap={tl.tahap} l={l} buka={praktikBuka} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KartuKarakter({ k, periode, buka, onToggle, adaTahap, onLihat, urut, tlPeta, praktikBuka, onPraktik }) {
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
    <section id={`nir-kartu-${k.kode}`} className={`${css.kartu} ${css.kar} ${css.muncul}`} style={{ "--urut": urut }} data-buka={buka ? "ya" : undefined}>
      <button type="button" className={css.karKepala} aria-expanded={buka} aria-controls={idIsi} onClick={onToggle}>
        <Cincin persen={belum ? null : k.persen} warna={kodeWarna} ukuran={52} tebal={6}>
          <span className={css.karCincinAngka} style={{ color: belum ? varNir("tinta-2") : warna.teks }}>
            {belum ? STRIP : teksPersen(k.persen, tt.aturan?.pembulatan)}
          </span>
        </Cincin>
        <span className={css.karTeks}>
          <span className={css.karNama}>{info.nama}</span>
          <span className={css.karMeta}>
            <LabelStatus warna={kodeWarna}>{status}</LabelStatus>
            <span className={css.jmlIndikator}>{isiLabel(l.n_indikator, { n: k.jumlah_indikator })}</span>
          </span>
        </span>
        <span className={css.panah} data-buka={buka ? "ya" : undefined} aria-hidden="true">
          <Ikon nama="expand_more" ukuran={20} />
        </span>
      </button>
      <div className={css.lipat} data-buka={buka ? "ya" : undefined}>
        <div id={idIsi} className={css.lipatIsi} inert={!buka}>
          {daftarInd.map((ind) => (
            <BarisIndikator
              key={ind.kode}
              ind={ind}
              teks={teksInd.get(ind.kode)?.teks ?? ind.kode}
              tt={tt}
              tl={tlPeta.get(ind.kode)}
              bisaLihat={adaTahap.has(ind.kode)}
              onLihat={() => onLihat(ind.kode)}
              praktikBuka={praktikBuka.has(ind.kode)}
              onPraktik={() => onPraktik(ind.kode)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function DaftarKarakter({ periode, kartu, karBuka, setKarBuka, adaTahap, onLihat, tlPeta, praktikBuka, onPraktik }) {
  const l = periode.template.tampilan?.label ?? {};
  const [saring, setSaring] = useState("semua");
  const pilihan = [
    { id: "semua", label: "Semua", cocok: () => true },
    { id: "tercapai", label: l.tercapai, cocok: (k) => !karakterBelumDinilai(k) && k.tercapai },
    { id: "belum", label: l.belum_tercapai, cocok: (k) => !karakterBelumDinilai(k) && !k.tercapai },
  ].filter((p) => p.label);
  const aktif = pilihan.find((p) => p.id === saring) ?? pilihan[0];
  const tampil = kartu.filter(aktif.cocok);
  const semuaBuka = tampil.length > 0 && tampil.every((k) => karBuka.has(k.kode));

  return (
    <section id={ID_BAGIAN.karakter} className={css.bagian} aria-labelledby="nir-judul-karakter">
      <div className={css.bagianKepala}>
        <h2 id="nir-judul-karakter" className={css.judulBagian}>{l.pencapaian_per_karakter ?? l.pencapaian}</h2>
        <button
          type="button"
          className={css.tombolTeks}
          onClick={() => setKarBuka(semuaBuka ? new Set() : new Set(tampil.map((k) => k.kode)))}
        >
          {semuaBuka ? "Tutup semua" : "Buka semua"}
        </button>
      </div>
      <div className={css.saring} role="group" aria-label="Saring karakter">
        {pilihan.map((p) => (
          <button key={p.id} type="button" className={css.saringTombol} aria-pressed={aktif.id === p.id} onClick={() => setSaring(p.id)}>
            {p.label}
            <span className={css.saringJumlah}>{kartu.filter(p.cocok).length}</span>
          </button>
        ))}
      </div>
      <div className={css.daftarKartu}>
        {tampil.map((k, i) => (
          <KartuKarakter
            key={k.kode}
            k={k}
            urut={i}
            periode={periode}
            buka={karBuka.has(k.kode)}
            onToggle={() => setKarBuka((s) => ganti(s, k.kode))}
            adaTahap={adaTahap}
            onLihat={onLihat}
            tlPeta={tlPeta}
            praktikBuka={praktikBuka}
            onPraktik={onPraktik}
          />
        ))}
        {tampil.length === 0 && <p className={css.kosong}>Tidak ada karakter di saringan ini.</p>}
      </div>
    </section>
  );
}

function ButirPerhatian({ butir, periode, buka, onToggle }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const kar = petaKarakter(tt).get(butir.karakter);
  const teks = petaIndikator(tt).get(butir.kode)?.teks ?? butir.kode;
  const tingkat = tingkatKategori(tt.skala, butir.kategori);
  const warna = warnaKategori(tingkat?.warna ?? "merah");
  const idTahap = `nir-tahap-${butir.kode}`;

  return (
    <li className={css.ppButir} id={`nir-tl-${butir.kode}`} data-buka={buka ? "ya" : undefined}>
      {/* Sama dengan PDF: label karakter abu berikon hati, label kategori berikon bendera, lalu
          teks indikator. Tanpa persen dan tanpa batang. */}
      <div className={css.ppLabel}>
        <span className={css.labelKarakter}>
          <Ikon nama="favorite" ukuran={14} />
          {kar?.nama ?? butir.karakter}
        </span>
        <span className={css.labelKategori} style={{ background: warna.latar, color: warna.teks }}>
          <Ikon nama="flag" ukuran={14} />
          {tingkat?.label ?? butir.kategori}
        </span>
      </div>
      <p className={css.ppTeks}>{teks}</p>
      {butir.tahap && (
        <>
          <button type="button" className={css.tlTombol} aria-expanded={buka} aria-controls={idTahap} onClick={onToggle}>
            <span className={css.tlJumlah} aria-hidden="true">{butir.tahap.length}</span>
            {isiLabel(l.ringkas_tindak_lanjut, { n: butir.tahap.length })}
            <span className={css.panah} data-buka={buka ? "ya" : undefined} aria-hidden="true">
              <Ikon nama="expand_more" ukuran={18} />
            </span>
          </button>
          <div className={css.lipat} data-buka={buka ? "ya" : undefined}>
            <DaftarTahap id={idTahap} tahap={butir.tahap} l={l} buka={buka} />
          </div>
        </>
      )}
    </li>
  );
}

function PerluPerhatian({ periode, daftar, terbuka, onToggle }) {
  const l = periode.template.tampilan?.label ?? {};
  const adaTahap = daftar.some((b) => b.tahap);
  return (
    <section id={ID_BAGIAN.pp} className={`${css.kartu} ${css.pp} ${css.muncul}`} aria-labelledby="nir-judul-pp">
      <h2 id="nir-judul-pp" className={css.ttl}>
        <IkonKotak nama="eco" nada="oranye" />
        {l.perlu_perhatian_web}
      </h2>
      {daftar.length === 0 ? (
        <p className={css.ppKosong}>{l.perlu_perhatian_kosong}</p>
      ) : (
        <>
          {adaTahap && l.pembuka_tindak_lanjut && <p className={css.ppSub}>{l.pembuka_tindak_lanjut}</p>}
          <ol className={css.ppDaftar}>
            {daftar.map((b) => (
              <ButirPerhatian key={b.kode} butir={b} periode={periode} buka={terbuka.has(b.kode)} onToggle={() => onToggle(b.kode)} />
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

function ArtiPenilaian({ periode }) {
  const tt = periode.template;
  const l = tt.tampilan?.label ?? {};
  const tingkat = tingkatArti(tt.skala);
  if (!tingkat.length) return null;
  return (
    <section id={ID_BAGIAN.arti} className={`${css.kartu} ${css.legenda} ${css.muncul}`} aria-labelledby="nir-judul-arti">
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
    </section>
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
        <div key={`${x.judul}|${x.nama}`} className={`${css.kartu} ${css.ttdKartu}`}>
          <span className={css.ttdJudul}>{x.judul}</span>
          <b className={css.ttdNama}>{x.nama}</b>
        </div>
      ))}
    </div>
  );
}

function KeAtas() {
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    const cek = () => setTampil(window.scrollY > window.innerHeight);
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);
  return (
    <button
      type="button"
      className={css.keAtas}
      data-tampil={tampil ? "ya" : undefined}
      tabIndex={tampil ? 0 : -1}
      aria-hidden={tampil ? undefined : true}
      onClick={() => window.scrollTo({ top: 0, behavior: kurangiGerak() ? "auto" : "smooth" })}
    >
      <Ikon nama="arrow_upward" ukuran={20} />
      <span className={css.srOnly}>Kembali ke atas</span>
    </button>
  );
}

function ganti(set, kode) {
  const baru = new Set(set);
  if (baru.has(kode)) baru.delete(kode);
  else baru.add(kode);
  return baru;
}

/**
 * Seluruh isi rapor satu periode. `key` di pemanggil = id periode, supaya keadaan buka tutup ikut
 * direset. `pemilihPeriode` (opsional) dipasang di kartu ringkasan.
 */
/**
 * @param {{ periode: object, pemilihPeriode?: import("react").ReactNode, tren?: Array<object>|null }} props
 *   tren: hasil seriTren() bila sakelar tren sekolah menyala; periode = titik terakhirnya.
 */
export default function RaporIsi({ periode, pemilihPeriode = null, tren = null }) {
  const tt = periode.template;
  const l = useMemo(() => tt.tampilan?.label ?? {}, [tt]);
  const kartu = useMemo(() => urutanKartu(periode.siswa), [periode.siswa]);
  const daftarPP = useMemo(() => daftarPerluPerhatian(periode), [periode]);
  const adaTahap = useMemo(() => new Set(daftarPP.filter((b) => b.tahap).map((b) => b.kode)), [daftarPP]);
  const tlPeta = useMemo(() => tindakLanjutIndikator(periode), [periode]);
  const [praktikBuka, setPraktikBuka] = useState(() => new Set());

  const [karBuka, setKarBuka] = useState(() => new Set(kartu.slice(0, 1).map((k) => k.kode)));
  const [tlBuka, setTlBuka] = useState(() => new Set(daftarPP.filter((b) => b.tahap).slice(0, 1).map((b) => b.kode)));

  const lihat = (kode) => {
    setTlBuka((s) => new Set(s).add(kode));
    // Tunggu render berikutnya supaya tahap sudah terbuka sebelum digulir.
    requestAnimationFrame(() => gulirKe(`nir-tl-${kode}`));
  };
  const bukaKarakter = (kode) => {
    setKarBuka((s) => new Set(s).add(kode));
    requestAnimationFrame(() => gulirKe(`nir-kartu-${kode}`));
  };

  const bagian = useMemo(
    () =>
      [
        { id: ID_BAGIAN.ringkasan, ikon: "fact_check", label: "Ringkasan" },
        // Satuan dari template ("Karakter", "Dimensi", ...), bukan teks tetap.
        { id: ID_BAGIAN.karakter, ikon: "favorite", label: pecahLabelJumlah(l.x_dari_n_karakter, { x: "", n: "" }).sisa || "Karakter", jumlah: kartu.length },
        { id: ID_BAGIAN.pp, ikon: "flag", label: l.perlu_perhatian ?? l.perlu_perhatian_web, jumlah: daftarPP.length },
        // Tren tepat di atas Arti Penilaian (pemilik produk 2026-12-18).
        { id: ID_BAGIAN.tren, ikon: "trending_up", label: tren ? "Tren" : null },
        { id: ID_BAGIAN.arti, ikon: "info", label: tingkatArti(tt.skala).length ? l.arti_penilaian : null },
      ].filter((b) => b.label),
    [l, kartu.length, daftarPP.length, tt.skala, tren],
  );

  return (
    <>
      <NavBagian daftar={bagian} />
      <Ringkasan periode={periode} pemilihPeriode={pemilihPeriode} jumlahPerhatian={daftarPP.length} />
      <div className={css.duaKolom}>
        <BeritaBaik periode={periode} />
        <TopKarakter periode={periode} onBuka={bukaKarakter} />
      </div>
      <DaftarKarakter periode={periode} kartu={kartu} karBuka={karBuka} setKarBuka={setKarBuka} adaTahap={adaTahap} onLihat={lihat} tlPeta={tlPeta} praktikBuka={praktikBuka} onPraktik={(kode) => setPraktikBuka((s) => ganti(s, kode))} />
      <PerluPerhatian periode={periode} daftar={daftarPP} terbuka={tlBuka} onToggle={(kode) => setTlBuka((s) => ganti(s, kode))} />
      {tren && <TrenPerkembangan id={ID_BAGIAN.tren} seri={tren} />}
      <ArtiPenilaian periode={periode} />
      <TandaTangan periode={periode} />
      <KeAtas />
    </>
  );
}
