import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle, LinkSimple, List, MagnifyingGlass, WifiSlash, X,
} from "@phosphor-icons/react";
import lg from "../login/loginTokens.module.css";
import { MerekFammi, Stabilo, JaringLatar } from "../login/MerekFammi";
import s from "./buku.module.css";
import { Sampul } from "./Sampul";
import { useKatalog, sumberPdf } from "./bukuData";
import {
  bacaRute, urlRute, formatHarga, formatFormat, teksIsbn, labelBagian, warnaSeri, saringBuku,
  judulSeriLain,
} from "./bukuAlat";
import {
  META, NAV, NAV_KONTAK, NAV_CTA, HERO, KATALOG, KARTU, SERI, CARA, PROFIL, DETAIL, PEMBACA, PENERBIT, FOOTER,
  OFFLINE, PRATINJAU,
} from "./bukuKonten";
import { pasangServiceWorker, useDaring, useTersimpan } from "./bukuOffline";
import TombolSimpan from "./TombolSimpan";

const PembacaPdf = lazy(() => import("./PembacaPdf.jsx"));

/**
 * Fammi Penerbit: katalog buku publik di fammi.id/buku, tanpa login (lihat main.jsx).
 * Rute: /buku (katalog), /buku/<slug> (detail, tautan tetap untuk ISBN), /buku/<slug>/baca
 * (penampil PDF di atas halaman asalnya). Navigasi di dalam halaman memakai history API supaya
 * tombol kembali browser tetap bekerja.
 */
export default function BukuPage() {
  const [rute, setRute] = useState(() => bacaRute(window.location.pathname) || { halaman: "katalog" });
  // Halaman di bawah penampil: katalog kalau pembaca dibuka dari katalog, selain itu detail.
  const [latar, setLatar] = useState(() => window.history.state?.latar || null);
  const katalog = useKatalog();
  const daring = useDaring();

  useEffect(() => { pasangServiceWorker(); }, []);

  useEffect(() => {
    const judulSebelum = document.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    const descSebelum = metaDesc?.getAttribute("content");
    metaDesc?.setAttribute("content", META.description);
    return () => {
      document.title = judulSebelum;
      if (descSebelum != null) metaDesc?.setAttribute("content", descSebelum);
    };
  }, []);

  const bukuAktif = rute.slug ? katalog.buku.find((b) => b.slug === rute.slug) : null;
  useEffect(() => {
    document.title = bukuAktif ? `${bukuAktif.judul} · Fammi Penerbit` : META.title;
  }, [bukuAktif]);

  useEffect(() => {
    const onPop = () => {
      setRute(bacaRute(window.location.pathname) || { halaman: "katalog" });
      setLatar(window.history.state?.latar || null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /** Pindah rute. `jangkar` menggulir ke section setelah render, `latar` dipakai saat membuka pembaca. */
  const pergi = useCallback((tujuan, { jangkar = null, latar: latarBaru = null, ganti = false } = {}) => {
    // Query string (utm, ?contoh=1 di dev) ikut dibawa antarhalaman.
    const url = urlRute(tujuan) + window.location.search + (jangkar ? `#${jangkar}` : "");
    const state = { latar: latarBaru, dalamAplikasi: true };
    if (ganti) window.history.replaceState(state, "", url);
    else window.history.pushState(state, "", url);
    setRute(tujuan);
    setLatar(latarBaru);
    if (tujuan.baca) return;
    requestAnimationFrame(() => {
      if (jangkar) gulirKe(jangkar);
      else window.scrollTo({ top: 0 });
    });
  }, []);

  const tutupPembaca = useCallback(() => {
    if (window.history.state?.dalamAplikasi) window.history.back();
    else pergi({ halaman: "detail", slug: rute.slug }, { ganti: true });
  }, [pergi, rute.slug]);

  // Jangkar di URL saat halaman pertama kali dibuka (mis. fammi.id/buku#profil).
  useEffect(() => {
    if (katalog.status !== "siap" || !window.location.hash) return;
    const id = window.location.hash.slice(1);
    requestAnimationFrame(() => gulirKe(id, true));
  }, [katalog.status]);

  const tampilKatalog = rute.halaman === "katalog" || (rute.baca && latar === "katalog");

  return (
    <div className={`${lg.scope} ${s.halaman}`}>
      <a className={s.lewati} href="#isi">Lewati ke isi</a>
      <Nav pergi={pergi} diKatalog={tampilKatalog} />
      {katalog.pratinjau && (
        <p className={s.bannerOffline} role="status">
          <Eye size={18} aria-hidden="true" /> {PRATINJAU.banner}
        </p>
      )}
      {(!daring || katalog.dariSalinan) && (
        <p className={s.bannerOffline} role="status">
          <WifiSlash size={18} aria-hidden="true" /> {OFFLINE.banner}
        </p>
      )}
      <main id="isi">
        {tampilKatalog ? (
          <Katalog katalog={katalog} pergi={pergi} />
        ) : (
          <Detail katalog={katalog} slug={rute.slug} pergi={pergi} />
        )}
      </main>
      <Footer pergi={pergi} diKatalog={tampilKatalog} />

      {rute.baca && bukuAktif && (
        <Suspense fallback={<div className={s.pembacaMuat} role="status">{PEMBACA.membuka}</div>}>
          <PembacaPdf
            buku={bukuAktif}
            seri={katalog.petaSeri[bukuAktif.seri_kode]}
            ambilSumber={sumberPdf}
            onTutup={tutupPembaca}
          />
        </Suspense>
      )}
    </div>
  );
}

function gulirKe(id, instan = false) {
  const el = document.getElementById(id);
  if (!el) return;
  const kurang = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const top = el.getBoundingClientRect().top + window.scrollY - 84;
  window.scrollTo({ top, behavior: instan || kurang ? "auto" : "smooth" });
}

/* ================= Navigasi ================= */

function Nav({ pergi, diKatalog }) {
  const [buka, setBuka] = useState(false);
  const [tergulir, setTergulir] = useState(false);

  useEffect(() => {
    const onScroll = () => setTergulir(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function keSection(e, id) {
    e.preventDefault();
    setBuka(false);
    if (diKatalog) {
      window.history.replaceState(window.history.state, "", `/buku${window.location.search}#${id}`);
      gulirKe(id);
    } else {
      pergi({ halaman: "katalog" }, { jangkar: id });
    }
  }

  return (
    <header className={`${s.nav} ${tergulir ? s.navTergulir : ""}`}>
      <div className={s.navIsi}>
        <a
          href="/buku"
          className={s.merek}
          onClick={(e) => { e.preventDefault(); setBuka(false); pergi({ halaman: "katalog" }); }}
          aria-label="Fammi Penerbit, ke katalog"
        >
          <MerekFammi className={s.merekLogo} />
          <span className={s.merekChip}>Penerbit</span>
        </a>
        <nav className={`${s.navTautan} ${buka ? s.navTautanBuka : ""}`} aria-label="Bagian halaman">
          {NAV.map((n) => (
            <a key={n.id} href={`/buku#${n.id}`} onClick={(e) => keSection(e, n.id)} className={s.navLink}>
              {n.label}
            </a>
          ))}
          <a href={`mailto:${FOOTER.email}`} className={s.navLink}>{NAV_KONTAK}</a>
        </nav>
        <a href="/buku#katalog" onClick={(e) => keSection(e, "katalog")} className={`${s.tombol} ${s.tombolUtama} ${s.navCta}`}>
          {NAV_CTA}
        </a>
        <button
          type="button"
          className={s.burger}
          aria-expanded={buka}
          aria-label={buka ? "Tutup menu" : "Buka menu"}
          onClick={() => setBuka((b) => !b)}
        >
          {buka ? <X size={22} /> : <List size={22} />}
        </button>
      </div>
    </header>
  );
}

/* ================= Katalog ================= */

function Katalog({ katalog, pergi }) {
  const [seri, setSeri] = useState(null);
  const [cari, setCari] = useState("");
  const [hanyaTersimpan, setHanyaTersimpan] = useState(false);
  const tersimpan = useTersimpan();
  const jumlahTersimpan = katalog.buku.filter((b) => tersimpan[b.slug]).length;
  const saringTersimpan = hanyaTersimpan && jumlahTersimpan > 0;
  const hasil = useMemo(() => {
    const cocok = saringBuku(katalog.buku, { seri, cari }, katalog.petaSeri);
    return saringTersimpan ? cocok.filter((b) => tersimpan[b.slug]) : cocok;
  }, [katalog.buku, katalog.petaSeri, seri, cari, saringTersimpan, tersimpan]);

  function pilihSeri(kode) {
    setSeri(kode);
    gulirKe("katalog");
  }

  return (
    <>
      <Hero katalog={katalog} pergi={pergi} />

      <section id="katalog" className={s.section} aria-labelledby="judul-katalog">
        <div className={s.wadah}>
          <div className={s.kepalaKatalog}>
            <div>
              <p className={s.eyebrow}>{KATALOG.eyebrow}</p>
              <h2 id="judul-katalog" className={s.h2}>{KATALOG.judul}</h2>
              <p className={s.subSection}>{KATALOG.sub}</p>
            </div>
            <label className={s.cari}>
              <MagnifyingGlass size={18} aria-hidden="true" />
              <span className={s.sr}>{KATALOG.cariLabel}</span>
              <input
                type="search"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder={KATALOG.cariPlaceholder}
              />
            </label>
          </div>

          <div className={s.chipBaris} role="group" aria-label="Saring menurut seri">
            <button type="button" className={`${s.chip} ${!seri && !saringTersimpan ? s.chipAktif : ""}`} aria-pressed={!seri && !saringTersimpan} onClick={() => { setSeri(null); setHanyaTersimpan(false); }}>
              {KATALOG.semua} <span className={s.chipAngka}>{katalog.buku.length}</span>
            </button>
            {katalog.seri.map((x) => {
              const n = katalog.buku.filter((b) => b.seri_kode === x.kode).length;
              if (!n) return null;
              return (
                <button
                  key={x.kode}
                  type="button"
                  className={`${s.chip} ${seri === x.kode ? s.chipAktif : ""}`}
                  aria-pressed={seri === x.kode}
                  onClick={() => setSeri(seri === x.kode ? null : x.kode)}
                >
                  <span className={`${s.titikSeri} ${s[`warna_${warnaSeri(x)}`]}`} aria-hidden="true" />
                  {x.nama} <span className={s.chipAngka}>{n}</span>
                </button>
              );
            })}
            {jumlahTersimpan > 0 && (
              <button
                type="button"
                className={`${s.chip} ${saringTersimpan ? s.chipAktif : ""}`}
                aria-pressed={saringTersimpan}
                onClick={() => setHanyaTersimpan((v) => !v)}
              >
                <CheckCircle size={16} weight="fill" className={s.chipIkonSimpan} aria-hidden="true" />
                {OFFLINE.chip} <span className={s.chipAngka}>{jumlahTersimpan}</span>
              </button>
            )}
          </div>

          {katalog.status === "memuat" ? (
            <div className={s.grid} aria-busy="true" aria-label="Memuat katalog">
              {[0, 1, 2].map((i) => <div key={i} className={s.kartuKerangka} />)}
            </div>
          ) : katalog.status === "galat" ? (
            <Kosong
              judul={KATALOG.galat.judul}
              isi={KATALOG.galat.isi}
              aksi={<button type="button" className={`${s.tombol} ${s.tombolKedua}`} onClick={() => window.location.reload()}>{KATALOG.galat.aksi}</button>}
            />
          ) : katalog.buku.length === 0 ? (
            <Kosong judul={KATALOG.kosong.judul} isi={KATALOG.kosong.isi} />
          ) : hasil.length === 0 ? (
            <Kosong
              judul={KATALOG.takCocok.judul(cari.trim())}
              isi={KATALOG.takCocok.isi}
              aksi={<button type="button" className={`${s.tombol} ${s.tombolKedua}`} onClick={() => { setCari(""); setSeri(null); setHanyaTersimpan(false); }}>{KATALOG.takCocok.aksi}</button>}
            />
          ) : (
            <>
              <p className={s.jumlahHasil} aria-live="polite">{KATALOG.jumlah(hasil.length)}</p>
              <div className={s.grid}>
                {hasil.map((b, i) => (
                  <KartuBuku key={b.slug} buku={b} seri={katalog.petaSeri[b.seri_kode]} pergi={pergi} urutan={i} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <SeriSection katalog={katalog} pilihSeri={pilihSeri} />
      <CaraSection />
      <ProfilSection />
    </>
  );
}

function Hero({ katalog, pergi }) {
  // Tumpukan sampul: judul pertama dari tiap seri, paling banyak tiga.
  const tumpukan = useMemo(() => {
    const dipilih = [];
    const sudah = new Set();
    for (const b of katalog.buku) {
      if (sudah.has(b.seri_kode)) continue;
      sudah.add(b.seri_kode);
      dipilih.push(b);
      if (dipilih.length === 3) break;
    }
    return dipilih;
  }, [katalog.buku]);

  const jumlahSeri = new Set(katalog.buku.map((b) => b.seri_kode).filter(Boolean)).size;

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
            <a href="/buku#katalog" className={`${s.tombol} ${s.tombolUtama} ${s.tombolBesar}`} onClick={(e) => { e.preventDefault(); gulirKe("katalog"); }}>
              {HERO.ctaUtama} <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </a>
            <a href="/buku#profil" className={`${s.tombol} ${s.tombolKedua} ${s.tombolBesar}`} onClick={(e) => { e.preventDefault(); gulirKe("profil"); }}>
              {HERO.ctaKedua}
            </a>
          </div>
          <dl className={s.angka}>
            <div><dt>{HERO.angka.judul}</dt><dd>{katalog.status === "siap" ? katalog.buku.length : "–"}</dd></div>
            <div><dt>{HERO.angka.seri}</dt><dd>{katalog.status === "siap" ? jumlahSeri : "–"}</dd></div>
            <div><dt>{HERO.angka.format}</dt><dd>PDF</dd></div>
          </dl>
        </div>

        <div className={s.heroVisual} aria-hidden={tumpukan.length === 0}>
          <div className={s.tumpukan}>
            {tumpukan.map((b, i) => (
              <button
                key={b.slug}
                type="button"
                className={`${s.tumpukanItem} ${s[`tumpukan${i}`]}`}
                onClick={() => pergi({ halaman: "detail", slug: b.slug })}
                aria-label={`Lihat ${b.judul}`}
                tabIndex={-1}
              >
                <Sampul buku={b} seri={katalog.petaSeri[b.seri_kode]} ukuran="besar" />
              </button>
            ))}
          </div>
          <div className={s.lantai} />
        </div>
      </div>
    </section>
  );
}

/* ================= Kartu dan sampul ================= */

function KartuBuku({ buku, seri, pergi, urutan }) {
  const isbn = teksIsbn(buku);
  const adaPdf = Boolean(buku.pdf_path);
  const tersimpan = Boolean(useTersimpan()[buku.slug]);
  const daring = useDaring();
  const keDetail = (e) => { e.preventDefault(); pergi({ halaman: "detail", slug: buku.slug }); };
  return (
    <article className={s.kartu} style={{ "--tunda": `${Math.min(urutan, 8) * 60}ms` }}>
      <a href={`/buku/${buku.slug}`} onClick={keDetail} className={`${s.kartuSampul} ${s[`latar_${warnaSeri(seri)}`]}`} tabIndex={-1} aria-hidden="true">
        <Sampul buku={buku} seri={seri} />
        {tersimpan && (
          <span className={s.lencanaSimpan}>
            <CheckCircle size={16} weight="fill" aria-hidden="true" /> {OFFLINE.lencana}
          </span>
        )}
      </a>
      <div className={s.kartuIsi}>
        <span className={s.label}>{labelBagian(buku, seri)}</span>
        <h3 className={s.kartuJudul}>
          <a href={`/buku/${buku.slug}`} onClick={keDetail}>{buku.judul}</a>
        </h3>
        <p className={s.kartuSinopsis}>{buku.sinopsis}</p>
        <ul className={s.kartuMeta}>
          <li>{buku.penulis}</li>
          <li>{formatFormat(buku)}</li>
          <li className={s.harga}>{formatHarga(buku.harga)}</li>
        </ul>
        <p className={`${s.isbn} ${isbn.ada ? s.isbnAda : ""}`}>
          {isbn.ada ? KARTU.isbnAda(isbn.teks) : isbn.teks}
        </p>
        <div className={s.kartuAksi}>
          {adaPdf && !daring && !tersimpan ? (
            <span className={`${s.tombol} ${s.tombolMati}`}>{OFFLINE.perluInternet}</span>
          ) : adaPdf ? (
            <a
              href={`/buku/${buku.slug}/baca`}
              className={`${s.tombol} ${s.tombolUtama}`}
              onClick={(e) => { e.preventDefault(); pergi({ halaman: "detail", slug: buku.slug, baca: true }, { latar: "katalog" }); }}
            >
              <BookOpen size={18} aria-hidden="true" /> {KARTU.baca}
            </a>
          ) : (
            <span className={`${s.tombol} ${s.tombolMati}`}>{KARTU.pdfMenyusul}</span>
          )}
          <a href={`/buku/${buku.slug}`} onClick={keDetail} className={`${s.tombol} ${s.tombolKedua}`}>{KARTU.detail}</a>
        </div>
      </div>
    </article>
  );
}

function Kosong({ judul, isi, aksi = null }) {
  return (
    <div className={s.kosong}>
      <BookOpen size={32} aria-hidden="true" />
      <p className={s.kosongJudul}>{judul}</p>
      <p className={s.kosongIsi}>{isi}</p>
      {aksi}
    </div>
  );
}

/* ================= Section lain ================= */

function SeriSection({ katalog, pilihSeri }) {
  const daftar = katalog.seri.filter((x) => katalog.buku.some((b) => b.seri_kode === x.kode));
  if (!daftar.length) return null;
  return (
    <section id="seri" className={`${s.section} ${s.sectionLembut}`} aria-labelledby="judul-seri">
      <div className={s.wadah}>
        <p className={s.eyebrow}>{SERI.eyebrow}</p>
        <h2 id="judul-seri" className={s.h2}>{SERI.judul}</h2>
        <p className={s.subSection}>{SERI.sub}</p>
        <div className={s.seriGrid}>
          {daftar.map((x) => {
            const n = katalog.buku.filter((b) => b.seri_kode === x.kode).length;
            return (
              <button key={x.kode} type="button" className={`${s.ubinSeri} ${s[`warna_${warnaSeri(x)}`]}`} onClick={() => pilihSeri(x.kode)}>
                <span className={s.ubinAtas}>
                  <span className={s.ubinNomor}>{SERI.jumlah(n)}</span>
                  <BookOpen size={26} weight="fill" aria-hidden="true" />
                </span>
                <span className={s.ubinNama}>{x.nama}</span>
                <span className={s.ubinIsi}>{x.deskripsi}</span>
                <span className={s.ubinAksi}>{SERI.aksi} <ArrowRight size={16} weight="bold" aria-hidden="true" /></span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CaraSection() {
  return (
    <section id="cara" className={`${s.section} ${s.sectionGelap}`} aria-labelledby="judul-cara">
      <div className={s.wadah}>
        <p className={`${s.eyebrow} ${s.eyebrowTerang}`}>{CARA.eyebrow}</p>
        <h2 id="judul-cara" className={`${s.h2} ${s.h2Terang}`}>{CARA.judul}</h2>
        <ol className={s.langkahGrid}>
          {CARA.langkah.map((l, i) => (
            <li key={l.judul} className={s.langkah}>
              <span className={s.langkahNomor}>{i + 1}</span>
              <span className={s.langkahJudul}>{l.judul}</span>
              <span className={s.langkahIsi}>{l.isi}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ProfilSection() {
  return (
    <section id="profil" className={s.section} aria-labelledby="judul-profil">
      <div className={`${s.wadah} ${s.profilGrid}`}>
        <div>
          <p className={s.eyebrow}>{PROFIL.eyebrow}</p>
          <h2 id="judul-profil" className={s.h2}>{PROFIL.judul}</h2>
          {PROFIL.paragraf.map((p) => <p key={p.slice(0, 20)} className={s.paragraf}>{p}</p>)}
          <div className={s.visiMisi}>
            <div className={s.visiKartu}>
              <span className={s.visiLabel}>{PROFIL.visiLabel}</span>
              <p>{PROFIL.visi}</p>
            </div>
            <div className={s.visiKartu}>
              <span className={s.visiLabel}>{PROFIL.misiLabel}</span>
              <p>{PROFIL.misi}</p>
            </div>
          </div>
        </div>
        <aside className={s.identitas} aria-label={PROFIL.identitasJudul}>
          <p className={s.identitasJudul}>{PROFIL.identitasJudul}</p>
          <dl>
            {PROFIL.identitas.map((x) => (
              <div key={x.label} className={s.identitasBaris}>
                <dt>{x.label}</dt>
                <dd>{x.href ? <a href={x.href} target="_blank" rel="noreferrer">{x.nilai}</a> : x.nilai}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </section>
  );
}

/* ================= Detail ================= */

function Detail({ katalog, slug, pergi }) {
  const buku = katalog.buku.find((b) => b.slug === slug);
  const [tersalin, setTersalin] = useState(false);
  const tersimpan = Boolean(useTersimpan()[slug]);
  const daring = useDaring();
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (katalog.status === "memuat") {
    return <div className={`${s.wadah} ${s.detailMuat}`} aria-busy="true"><div className={s.kartuKerangka} /></div>;
  }
  if (!buku) {
    return (
      <div className={`${s.wadah} ${s.detailKosong}`}>
        <Kosong
          judul={DETAIL.tidakAda.judul}
          isi={DETAIL.tidakAda.isi}
          aksi={<button type="button" className={`${s.tombol} ${s.tombolUtama}`} onClick={() => pergi({ halaman: "katalog" })}>{DETAIL.tidakAda.aksi}</button>}
        />
      </div>
    );
  }

  const seri = katalog.petaSeri[buku.seri_kode];
  const isbn = teksIsbn(buku);
  const lain = judulSeriLain(katalog.buku, buku);
  const bisaBaca = Boolean(buku.pdf_path) && (daring || tersimpan);

  async function salinTautan() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/buku/${buku.slug}`);
      setTersalin(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setTersalin(false), 2000);
    } catch { /* clipboard diblokir; tautan tetap terlihat di bilah alamat */ }
  }

  const rincian = [
    [DETAIL.rincian.penulis, buku.penulis],
    [DETAIL.rincian.penerbit, PENERBIT],
    [DETAIL.rincian.seri, seri ? DETAIL.seriBagian(seri.nama, buku.bagian) : null],
    [DETAIL.rincian.format, buku.format],
    [DETAIL.rincian.halaman, buku.halaman ? DETAIL.halaman(buku.halaman) : null],
    [DETAIL.rincian.tahun, buku.tahun_terbit],
    [DETAIL.rincian.isbn, isbn.teks],
    [DETAIL.rincian.harga, formatHarga(buku.harga)],
  ].filter(([, v]) => v);

  return (
    <>
      <section className={s.detail}>
        <div className={s.wadah}>
          <nav className={s.remah} aria-label="Lokasi halaman">
            <a href="/buku" onClick={(e) => { e.preventDefault(); pergi({ halaman: "katalog" }, { jangkar: "katalog" }); }}>
              <ArrowLeft size={16} aria-hidden="true" /> {DETAIL.remah}
            </a>
            {seri && <><span aria-hidden="true">/</span><span>{seri.nama}</span></>}
          </nav>

          <div className={s.detailGrid}>
            <div className={`${s.detailSampul} ${s[`latar_${warnaSeri(seri)}`]}`}>
              <Sampul buku={buku} seri={seri} ukuran="besar" />
            </div>

            <div className={s.detailTeks}>
              <span className={s.label}>{labelBagian(buku, seri)}</span>
              <h1 className={s.detailJudul}>{buku.judul}</h1>
              <p className={s.detailSinopsis}>{buku.sinopsis}</p>

              <div className={s.detailAksi}>
                {bisaBaca ? (
                  <a
                    href={`/buku/${buku.slug}/baca`}
                    className={`${s.tombol} ${s.tombolUtama} ${s.tombolBesar}`}
                    onClick={(e) => { e.preventDefault(); pergi({ halaman: "detail", slug: buku.slug, baca: true }, { latar: "detail" }); }}
                  >
                    <BookOpen size={20} aria-hidden="true" /> {DETAIL.baca}
                  </a>
                ) : (
                  <span className={`${s.tombol} ${s.tombolMati} ${s.tombolBesar}`}>
                    {buku.pdf_path ? OFFLINE.perluInternet : DETAIL.pdfMenyusul}
                  </span>
                )}
                <TombolSimpan buku={buku} kelas={`${s.tombol} ${s.tombolKedua} ${s.tombolBesar}`} />
                <button type="button" className={`${s.tombol} ${s.tombolHantu} ${s.tombolBesar}`} onClick={salinTautan}>
                  {tersalin ? <Check size={20} aria-hidden="true" /> : <LinkSimple size={20} aria-hidden="true" />}
                  {tersalin ? DETAIL.tersalin : DETAIL.salin}
                </button>
              </div>

              <dl className={s.rincian}>
                {rincian.map(([k, v]) => (
                  <div key={k} className={s.rincianBaris}>
                    <dt>{k}</dt>
                    <dd className={k === DETAIL.rincian.isbn && !isbn.ada ? s.isbnProses : ""}>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {lain.length > 0 && (
        <section className={`${s.section} ${s.sectionLembut}`} aria-labelledby="judul-lain">
          <div className={s.wadah}>
            <p className={s.eyebrow}>{DETAIL.lainEyebrow(seri?.nama)}</p>
            <h2 id="judul-lain" className={s.h2}>{DETAIL.lainJudul}</h2>
            <div className={s.grid}>
              {lain.map((b, i) => <KartuBuku key={b.slug} buku={b} seri={seri} pergi={pergi} urutan={i} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/* ================= Footer ================= */

function Footer({ pergi, diKatalog }) {
  function ke(e, id) {
    e.preventDefault();
    if (diKatalog) gulirKe(id);
    else pergi({ halaman: "katalog" }, { jangkar: id });
  }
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
          <p className={s.footerPt}>{PENERBIT}</p>
          <address className={s.footerAlamat}>
            {FOOTER.alamat.map((b) => <span key={b}>{b}</span>)}
          </address>
        </div>
        <div className={s.footerKolom}>
          <p className={s.footerJudul}>{FOOTER.kolomPenerbit}</p>
          {NAV.map((n) => <a key={n.id} href={`/buku#${n.id}`} onClick={(e) => ke(e, n.id)}>{n.label}</a>)}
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
