import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import {
  ArrowRight, CaretDown, ChatsCircle, Check, CheckCircle, Compass, EnvelopeSimple, EyeSlash, Footprints,
  Lightbulb, List, LockKey, MagnifyingGlass, ShieldCheck, Stethoscope, X, XCircle,
} from "@phosphor-icons/react";
import lg from "../login/loginTokens.module.css";
import { MerekFammi, Stabilo, JaringLatar } from "../login/MerekFammi";
import AlurCara from "./AlurCara";
import s from "./pranikah.module.css";
import {
  META, NAV, NAV_CTA, CHIP_MEREK, HERO, CONTOH_LAPORAN, KARTU_HERO, MASALAH, MANFAAT, CARA, ASPEK_INTRO,
  ASPEK, KESIAPAN, BEDA, PRIVASI, TANYA, IKUT, FOOTER, TAUTAN_DAFTAR, MAILTO,
} from "./pranikahKonten";

/**
 * Landing page Screening PROTEK Pra Nikah di fammi.id/pranikah, publik tanpa login (lihat main.jsx).
 * Produk B2C: screening diisi di luar FIR, diolah tim ahli Fammi ke Excel olahan, lalu peserta
 * membaca laporan pribadinya di sini (polanya sama dengan laporan pegawai modul wa). Halaman masuk
 * dan laporan menyusul; halaman ini menjelaskan manfaat, cara kerja, dan cara ikut.
 * Urutan bagian mengikuti alur keputusan pembeli: masalah, manfaat, cara kerja, isi, pembeda,
 * privasi, keberatan, ajakan. Nada dan palet mengikuti halaman masuk dan /buku (--lg-*).
 */

const IKON_MANFAAT = { peta: Compass, rawan: MagnifyingGlass, langkah: Footprints, obrolan: ChatsCircle };
const IKON_PRIVASI = [LockKey, EyeSlash, ShieldCheck, Stethoscope];
const EASE = [0.22, 1, 0.36, 1];

function gulirKe(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const kurang = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: kurang ? "auto" : "smooth", block: "start" });
}

function keBagian(e, id, sesudah) {
  e.preventDefault();
  sesudah?.();
  window.history.replaceState(window.history.state, "", `/pranikah${window.location.search}#${id}`);
  gulirKe(id);
}

/** Tombol daftar: tautan formulir bila sudah ada, selain itu email ke tim Fammi. */
function tautanIkut() {
  return TAUTAN_DAFTAR
    ? { href: TAUTAN_DAFTAR, target: "_blank", rel: "noreferrer" }
    : { href: MAILTO };
}

/** Muncul saat masuk layar, sekali saja. */
function Muncul({ as = "div", tunda = 0, className, children, ...lain }) {
  const Komponen = motion[as];
  return (
    <Komponen
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay: tunda, ease: EASE }}
      {...lain}
    >
      {children}
    </Komponen>
  );
}

export default function PranikahPage() {
  useEffect(() => {
    const judulSebelum = document.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    const descSebelum = metaDesc?.getAttribute("content");
    document.title = META.title;
    metaDesc?.setAttribute("content", META.description);
    // Datang dari tautan berjangkar (mis. /pranikah#cara): gulir setelah halaman terpasang.
    const jangkar = window.location.hash.slice(1);
    if (jangkar) requestAnimationFrame(() => gulirKe(jangkar));
    return () => {
      document.title = judulSebelum;
      if (descSebelum != null) metaDesc?.setAttribute("content", descSebelum);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`${lg.scope} ${s.halaman}`}>
        <a href="#isi" className={s.lewati}>Lewati ke isi</a>
        <Navigasi />
        <main id="isi">
          <Hero />
          <BagianMasalah />
          <BagianManfaat />
          <BagianCara />
          <BagianAspek />
          <BagianBeda />
          <BagianPrivasi />
          <BagianTanya />
          <BagianIkut />
        </main>
        <Kaki />
      </div>
    </MotionConfig>
  );
}

/* ================= Navigasi ================= */

function Navigasi() {
  const [tergulir, setTergulir] = useState(false);
  const [buka, setBuka] = useState(false);

  useEffect(() => {
    const onScroll = () => setTergulir(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tutup = () => setBuka(false);

  return (
    <header className={`${s.nav} ${tergulir || buka ? s.navTergulir : ""}`}>
      <div className={s.navIsi}>
        <a
          href="/pranikah"
          className={s.merek}
          aria-label="Screening PROTEK Pra Nikah, ke atas halaman"
          onClick={(e) => { e.preventDefault(); tutup(); window.history.replaceState(window.history.state, "", `/pranikah${window.location.search}`); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        >
          <MerekFammi className={s.merekLogo} />
          <span className={s.merekChip}>{CHIP_MEREK}</span>
        </a>
        <nav className={`${s.navTautan} ${buka ? s.navTautanBuka : ""}`} aria-label="Bagian halaman">
          {NAV.map((n) => (
            <a key={n.id} href={`/pranikah#${n.id}`} onClick={(e) => keBagian(e, n.id, tutup)} className={s.navLink}>
              {n.label}
            </a>
          ))}
          <a href="/pranikah#ikut" onClick={(e) => keBagian(e, "ikut", tutup)} className={`${s.tombol} ${s.tombolUtama} ${s.navCtaMenu}`}>
            {NAV_CTA}
          </a>
        </nav>
        <a href="/pranikah#ikut" onClick={(e) => keBagian(e, "ikut", tutup)} className={`${s.tombol} ${s.tombolUtama} ${s.navCta}`}>
          {NAV_CTA}
        </a>
        <button
          type="button"
          className={s.burger}
          aria-expanded={buka}
          aria-label={buka ? "Tutup menu" : "Buka menu"}
          onClick={() => setBuka((b) => !b)}
        >
          {buka ? <X size={22} aria-hidden="true" /> : <List size={22} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

/* ================= Hero ================= */

function Hero() {
  return (
    <section className={s.hero}>
      <JaringLatar className={s.heroJaring} />
      <div className={`${s.wadah} ${s.heroGrid}`}>
        <div className={s.heroTeks}>
          <p className={s.eyebrow}>{HERO.eyebrow}</p>
          <h1 className={s.h1}>
            <span className={s.h1Tipis}>{HERO.judulTipis}</span>{" "}
            <span className={s.h1Tebal}>
              {HERO.judulTebal.sebelum}<Stabilo>{HERO.judulTebal.stabilo}</Stabilo>{HERO.judulTebal.sesudah}
            </span>
          </h1>
          <p className={s.heroSub}>{HERO.sub}</p>
          <div className={s.heroAksi}>
            <a href="/pranikah#ikut" className={`${s.tombol} ${s.tombolUtama} ${s.tombolBesar}`} onClick={(e) => keBagian(e, "ikut")}>
              {HERO.ctaUtama} <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </a>
            <a href="/pranikah#cara" className={`${s.tombol} ${s.tombolKedua} ${s.tombolBesar}`} onClick={(e) => keBagian(e, "cara")}>
              {HERO.ctaKedua}
            </a>
          </div>
          <ul className={s.heroPoin}>
            {HERO.poin.map((p) => (
              <li key={p}><span className={s.cekBulat}><Check size={13} weight="bold" aria-hidden="true" /></span>{p}</li>
            ))}
          </ul>
        </div>
        <div className={s.heroVisual}>
          <KartuContoh />
          <motion.div
            className={`${s.melayang} ${s.melayangArti}`}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.9, duration: 0.6, ease: EASE }}
          >
            <span className={s.melayangLabel}><Lightbulb size={14} weight="fill" aria-hidden="true" /> {KARTU_HERO.arti.label}</span>
            <p>{KARTU_HERO.arti.isi}</p>
          </motion.div>
          <motion.div
            className={`${s.melayang} ${s.melayangLangkah}`}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2, duration: 0.6, ease: EASE }}
          >
            <span className={s.melayangCek}><CheckCircle size={22} weight="fill" aria-hidden="true" /></span>
            <span>
              <span className={s.melayangLabel}>{KARTU_HERO.langkah.label}</span>
              <p>{KARTU_HERO.langkah.isi}</p>
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Pratinjau laporan pribadi. Angkanya contoh tampilan dan diberi penanda, bukan hasil siapa pun. */
function KartuContoh() {
  const c = CONTOH_LAPORAN;
  return (
    <figure className={s.contoh} aria-label={`${c.penanda} laporan PROTEK`}>
      <div className={s.contohKepala}>
        <span className={s.contohSapa}>{c.sapa}</span>
        <span className={s.contohPenanda}>{c.penanda}</span>
      </div>
      <div className={s.contohSkor}>
        <Cincin pct={c.pct} />
        <div>
          <p className={s.contohJudul}>{c.judul}</p>
          <span className={s.contohKategori}>{c.kategori}</span>
        </div>
      </div>
      <ul className={s.contohDaftar}>
        {ASPEK.map((a, i) => (
          <li key={a.kunci} style={{ "--tunda": `${0.35 + i * 0.08}s`, "--pct": `${c.aspek[a.kunci]}%` }}>
            <span className={s.contohHuruf}>{a.huruf}</span>
            <span className={s.contohBaris}>
              <span className={s.contohAtas}><span>{a.label}</span><b>{c.aspek[a.kunci]}%</b></span>
              <span className={s.contohBar}><span /></span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className={s.contohCatatan}>{c.catatan}</figcaption>
    </figure>
  );
}

function Cincin({ pct }) {
  const r = 30;
  const keliling = 2 * Math.PI * r;
  return (
    <span className={s.cincin} style={{ "--keliling": keliling, "--sisa": keliling * (1 - pct / 100) }}>
      <svg viewBox="0 0 72 72" aria-hidden="true" focusable="false">
        <circle cx="36" cy="36" r={r} className={s.cincinJalur} />
        <circle cx="36" cy="36" r={r} className={s.cincinIsi} />
      </svg>
      <b>{pct}%</b>
    </span>
  );
}

/* ================= Isi ================= */

function KepalaBagian({ eyebrow, judul, sub, terang = false, tengah = false }) {
  return (
    <Muncul className={`${s.kepala} ${tengah ? s.kepalaTengah : ""}`}>
      <p className={`${s.eyebrow} ${terang ? s.eyebrowTerang : ""}`}>{eyebrow}</p>
      <h2 className={`${s.h2} ${terang ? s.h2Terang : ""}`}>{judul}</h2>
      {sub && <p className={`${s.subBagian} ${terang ? s.subTerang : ""}`}>{sub}</p>}
    </Muncul>
  );
}

function BagianMasalah() {
  return (
    <section id="kenapa" className={`${s.bagian} ${s.bagianPutih}`}>
      <div className={`${s.wadah} ${s.masalahGrid}`}>
        <KepalaBagian eyebrow={MASALAH.eyebrow} judul={MASALAH.judul} sub={MASALAH.sub} />
        <ol className={s.masalahDaftar}>
          {MASALAH.poin.map((p, i) => (
            <Muncul as="li" key={p.judul} tunda={i * 0.1} className={s.masalah}>
              <span className={s.masalahNomor} aria-hidden="true">0{i + 1}</span>
              <span>
                <h3>{p.judul}</h3>
                <p>{p.isi}</p>
              </span>
            </Muncul>
          ))}
        </ol>
      </div>
    </section>
  );
}

function BagianManfaat() {
  return (
    <section id="manfaat" className={s.bagian}>
      <div className={s.wadah}>
        <KepalaBagian eyebrow={MANFAAT.eyebrow} judul={MANFAAT.judul} />
        <ul className={s.manfaatGrid}>
          {MANFAAT.isi.map((m, i) => {
            const Ikon = IKON_MANFAAT[m.ikon];
            return (
              <Muncul as="li" key={m.judul} tunda={i * 0.08} className={s.manfaat}>
                <span className={s.ubinIkon}><Ikon size={24} weight="fill" aria-hidden="true" /></span>
                <h3>{m.judul}</h3>
                <p>{m.isi}</p>
              </Muncul>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function BagianCara() {
  return (
    <section id="cara" className={`${s.bagian} ${s.bagianLembut}`}>
      <div className={s.wadah}>
        <KepalaBagian eyebrow={CARA.eyebrow} judul={CARA.judul} sub={CARA.sub} />
        <AlurCara />
      </div>
    </section>
  );
}

function BagianAspek() {
  return (
    <section id="aspek" className={`${s.bagian} ${s.bagianPutih}`}>
      <div className={s.wadah}>
        <KepalaBagian {...ASPEK_INTRO} />
        <ol className={s.aspekGrid}>
          {ASPEK.map((a, i) => (
            <Muncul as="li" key={a.kunci} tunda={(i % 3) * 0.08} className={s.aspek}>
              <span className={s.aspekHuruf} aria-hidden="true">{a.huruf}</span>
              <h3 className={s.aspekNama}>{a.label}</h3>
              <p className={s.aspekTanya}>{a.manfaat}</p>
            </Muncul>
          ))}
        </ol>
        <Muncul className={s.kesiapan}>
          <p className={s.kesiapanJudul}>{KESIAPAN.judul}</p>
          <ul className={s.chipBaris}>
            {KESIAPAN.topik.map((t) => <li key={t} className={s.chip}>{t}</li>)}
          </ul>
        </Muncul>
      </div>
    </section>
  );
}

function BagianBeda() {
  return (
    <section id="beda" className={s.bagian}>
      <div className={s.wadah}>
        <KepalaBagian eyebrow={BEDA.eyebrow} judul={BEDA.judul} sub={BEDA.sub} />
        <Muncul className={s.banding} role="table" aria-label="Perbandingan Screening PROTEK dengan tes kecocokan">
          <div className={`${s.bandingBaris} ${s.bandingKepala}`} role="row">
            <span role="columnheader"><span className={s.sr}>Aspek</span></span>
            <span role="columnheader">{BEDA.kolom[0]}</span>
            <span role="columnheader" className={s.bandingKami}>{BEDA.kolom[1]}</span>
          </div>
          {BEDA.baris.map((b) => (
            <div key={b.aspek} className={s.bandingBaris} role="row">
              <span role="rowheader" className={s.bandingAspek}>{b.aspek}</span>
              <span role="cell" className={s.bandingBiasa}>
                <XCircle size={18} weight="fill" aria-hidden="true" />
                <span><span className={s.bandingLabelPonsel}>{BEDA.kolom[0]}: </span>{b.biasa}</span>
              </span>
              <span role="cell" className={s.bandingProtek}>
                <CheckCircle size={18} weight="fill" aria-hidden="true" />
                <span><span className={s.bandingLabelPonsel}>{BEDA.kolom[1]}: </span>{b.protek}</span>
              </span>
            </div>
          ))}
        </Muncul>
        <Muncul as="p" className={s.bukti}>
          <ShieldCheck size={18} weight="fill" aria-hidden="true" /> {BEDA.bukti}
        </Muncul>
      </div>
    </section>
  );
}

function BagianPrivasi() {
  return (
    <section id="privasi" className={`${s.bagian} ${s.bagianGelap}`}>
      <div className={s.wadah}>
        <KepalaBagian eyebrow={PRIVASI.eyebrow} judul={PRIVASI.judul} terang />
        <ul className={s.privasiGrid}>
          {PRIVASI.poin.map((p, i) => {
            const Ikon = IKON_PRIVASI[i];
            return (
              <Muncul as="li" key={p.judul} tunda={i * 0.08} className={s.privasi}>
                <Ikon size={24} weight="fill" className={s.privasiIkon} aria-hidden="true" />
                <h3>{p.judul}</h3>
                <p>{p.isi}</p>
              </Muncul>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function BagianTanya() {
  return (
    <section id="tanya" className={s.bagian}>
      <div className={`${s.wadah} ${s.tanyaGrid}`}>
        <KepalaBagian eyebrow={TANYA.eyebrow} judul={TANYA.judul} />
        <Muncul className={s.tanyaDaftar}>
          {TANYA.daftar.map((q) => (
            <details key={q.t} className={s.tanya}>
              <summary>
                <span>{q.t}</span>
                <CaretDown size={18} weight="bold" className={s.tanyaPanah} aria-hidden="true" />
              </summary>
              <p>{q.j}</p>
            </details>
          ))}
        </Muncul>
      </div>
    </section>
  );
}

function BagianIkut() {
  const daftar = Boolean(TAUTAN_DAFTAR);
  return (
    <section id="ikut" className={s.bagianIkut}>
      <div className={s.wadah}>
        <Muncul className={s.ikut}>
          <h2 className={s.h2}>{IKUT.judul}</h2>
          <p className={s.subBagian}>{IKUT.sub}</p>
          <a {...tautanIkut()} className={`${s.tombol} ${s.tombolUtama} ${s.tombolBesar}`}>
            {daftar ? null : <EnvelopeSimple size={18} weight="bold" aria-hidden="true" />}
            {daftar ? IKUT.ctaDaftar : IKUT.cta}
            {daftar ? <ArrowRight size={18} weight="bold" aria-hidden="true" /> : null}
          </a>
          <ul className={s.jaminan}>
            {IKUT.jaminan.map((j) => (
              <li key={j}><Check size={14} weight="bold" aria-hidden="true" />{j}</li>
            ))}
          </ul>
          <p className={s.ikutCatatan}>{IKUT.sudahAkun}</p>
        </Muncul>
      </div>
    </section>
  );
}

/* ================= Kaki ================= */

function Kaki() {
  return (
    <footer className={s.footer}>
      <div className={`${s.wadah} ${s.footerGrid}`}>
        <div>
          <div className={s.footerMerek}>
            <img src="/favicon-512.png" alt="" width="40" height="40" />
            <span>
              <strong>Fammi</strong>
              <small>{FOOTER.slogan}</small>
            </span>
          </div>
          <p className={s.footerPt}>{FOOTER.pt}</p>
          <address className={s.footerAlamat}>
            {FOOTER.alamat.map((b) => <span key={b}>{b}</span>)}
          </address>
        </div>
        <div className={s.footerKolom}>
          <p className={s.footerJudul}>{FOOTER.kolomHalaman}</p>
          {NAV.map((n) => <a key={n.id} href={`/pranikah#${n.id}`} onClick={(e) => keBagian(e, n.id)}>{n.label}</a>)}
        </div>
        <div className={s.footerKolom}>
          <p className={s.footerJudul}>{FOOTER.kolomKontak}</p>
          <a href={`mailto:${FOOTER.email}`}>{FOOTER.email}</a>
          <a href={FOOTER.situs.href} target="_blank" rel="noreferrer">{FOOTER.situs.label}</a>
        </div>
      </div>
      <div className={`${s.wadah} ${s.footerBawah}`}>
        <span>{FOOTER.hakCipta(new Date().getFullYear())}</span>
        <span>{FOOTER.penutup}</span>
      </div>
    </footer>
  );
}
