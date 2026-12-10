import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  ArrowClockwise, ArrowSquareOut, Books, Eye, EyeSlash, FilePdf, MagnifyingGlass, PencilSimple, Plus, Stack, Trash,
  WarningCircle, X,
} from '@phosphor-icons/react';
import { supabase } from '../../../lib/supabase';
import { useCms } from '../store/CmsStore';
import { BUCKET_BUKU, formatHarga, teksIsbn } from '../../buku/bukuAlat';
import { Sampul } from '../../buku/Sampul';
import lg from '../../login/loginTokens.module.css';
import c from './katalogBuku/katalog.module.css';
import { FormBuku } from './katalogBuku/FormBuku';
import { LaciSeri } from './katalogBuku/LaciSeri';
import { Pilih } from './katalogBuku/Pilih';
import { useKonfirmasi } from './katalogBuku/Konfirmasi';
import { KOLOM, KOSONG, diStorage, keFormulir, pesanGalat, tautanPublik } from './katalogBuku/alat';

/**
 * Layar "Katalog Buku": kelola judul Fammi Penerbit yang tampil di fammi.id/buku.
 *
 * Tulis langsung ke tabel buku/buku_seri dan bucket Storage `buku` lewat RLS (migration
 * 20261210100000, helper buku_boleh_kelola = Admin Fammi), bukan lewat Edge Function admin-actions,
 * karena PDF bisa puluhan MB. Bucket publik: PDF yang diunggah bisa diunduh siapa pun yang
 * memegang URL-nya, jadi jangan mengunggah judul berbayar yang isinya tidak boleh terbuka.
 * Aturan unggah (path unik, tidak pernah menimpa) ada di katalogBuku/FormBuku.jsx.
 */

const SARING = [
  { id: 'semua', label: 'Semua' },
  { id: 'terbit', label: 'Terbit' },
  { id: 'draf', label: 'Draf' },
];
const EASE = [0.22, 1, 0.36, 1];

/** Gulir wadah layar ke atas saat berpindah daftar <-> formulir. */
function gulirKeAtas(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight) { n.scrollTo({ top: 0 }); return; }
  }
  window.scrollTo({ top: 0 });
}

export function KatalogBuku() {
  const { showToast } = useCms();
  const [buku, setBuku] = useState(null);
  const [seri, setSeri] = useState([]);
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [sunting, setSunting] = useState(null); // null = daftar, objek = formulir terbuka
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState('semua');
  const [saringSeri, setSaringSeri] = useState('*');
  const [laci, setLaci] = useState(false);
  const [tanya, dialog] = useKonfirmasi();
  const akar = useRef(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    const [b, s] = await Promise.all([
      supabase.from('buku').select(KOLOM).order('urutan').order('judul'),
      supabase.from('buku_seri').select('kode, nama, deskripsi, warna, urutan').order('urutan'),
    ]);
    setMemuat(false);
    if (b.error || s.error) {
      setGalat(pesanGalat(b.error || s.error, 'Katalog belum bisa dimuat.'));
      setBuku([]);
      return;
    }
    setGalat('');
    setBuku(b.data || []);
    setSeri(s.data || []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal dari server
    muat();
  }, [muat]);

  function bukaFormulir(isi) {
    setSunting(isi);
    gulirKeAtas(akar.current);
  }

  async function alihTerbit(b) {
    const { error } = await supabase.from('buku').update({ terbit: !b.terbit }).eq('id', b.id);
    if (error) { showToast('Status belum berubah. ' + pesanGalat(error, 'Coba lagi.'), 'alert'); return; }
    showToast(b.terbit ? `"${b.judul}" disembunyikan dari katalog.` : `"${b.judul}" sekarang tampil di katalog.`, 'safe');
    muat();
  }

  async function hapus(b) {
    const ya = await tanya({
      judul: `Hapus "${b.judul}"?`,
      isi: `PDF dan sampulnya ikut terhapus, dan tautan fammi.id/buku/${b.slug} berhenti bekerja.\nTindakan ini tidak bisa dibatalkan.`,
      aksi: 'Hapus judul', bahaya: true,
    });
    if (!ya) return;
    const berkas = [b.pdf_path, b.cover_path].filter(diStorage);
    const { error } = await supabase.from('buku').delete().eq('id', b.id);
    if (error) { showToast('Judul belum terhapus. ' + pesanGalat(error, 'Coba lagi.'), 'alert'); return; }
    if (berkas.length) await supabase.storage.from(BUCKET_BUKU).remove(berkas);
    showToast(`"${b.judul}" dihapus.`, 'safe');
    muat();
  }

  const petaSeri = useMemo(() => Object.fromEntries(seri.map((s) => [s.kode, s])), [seri]);
  const jumlahPerSeri = useMemo(() => {
    const n = {};
    (buku || []).forEach((b) => { if (b.seri_kode) n[b.seri_kode] = (n[b.seri_kode] || 0) + 1; });
    return n;
  }, [buku]);
  const daftar = buku || [];
  const hitung = {
    semua: daftar.length,
    terbit: daftar.filter((b) => b.terbit).length,
    draf: daftar.filter((b) => !b.terbit).length,
    tanpaPdf: daftar.filter((b) => !b.pdf_path).length,
  };
  const kata = cari.trim().toLowerCase();
  const tampil = daftar.filter((b) => {
    if (saring === 'terbit' && !b.terbit) return false;
    if (saring === 'draf' && b.terbit) return false;
    if (saringSeri === '' && b.seri_kode) return false;
    if (saringSeri !== '*' && saringSeri !== '' && b.seri_kode !== saringSeri) return false;
    if (!kata) return true;
    return [b.judul, b.slug, petaSeri[b.seri_kode]?.nama, b.isbn].join(' ').toLowerCase().includes(kata);
  });
  const opsiSeri = [
    { nilai: '*', label: 'Semua seri' },
    ...seri.map((s) => ({ nilai: s.kode, label: s.nama, warna: s.warna, keterangan: `${jumlahPerSeri[s.kode] || 0} judul` })),
    { nilai: '', label: 'Tanpa seri' },
  ];
  const adaSaringan = kata || saring !== 'semua' || saringSeri !== '*';

  return (
    <MotionConfig reducedMotion="user">
      <div ref={akar} className={`${lg.scope} ${c.akar}`}>
        <AnimatePresence mode="wait" initial={false}>
          {sunting ? (
            <motion.div key="formulir" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }}>
              <FormBuku
                awal={sunting}
                seri={seri}
                tanya={tanya}
                onBatal={() => { setSunting(null); gulirKeAtas(akar.current); }}
                onTersimpan={() => { setSunting(null); gulirKeAtas(akar.current); muat(); }}
              />
            </motion.div>
          ) : (
            <motion.div key="daftar" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }}>
              <header className={c.kepala}>
                <div>
                  <p className={c.eyebrow}>Fammi Penerbit</p>
                  <h1 className={c.judulLayar}>Katalog Buku</h1>
                  <p className={c.subjudul}>
                    Judul berstatus Terbit tampil di{' '}
                    <a href="/buku" target="_blank" rel="noreferrer" className={c.tautan}>fammi.id/buku</a>{' '}
                    dan bisa dibaca siapa saja tanpa login.
                  </p>
                </div>
                <div className={c.kepalaAksi}>
                  <button type="button" className={c.tombolAbu} onClick={() => setLaci(true)} disabled={!!galat}>
                    <Stack size={17} aria-hidden="true" /> Kelola seri
                  </button>
                  <button type="button" className={c.tombolUtama} onClick={() => bukaFormulir({ ...KOSONG, seri_kode: seri[0]?.kode || '' })} disabled={!!galat}>
                    <Plus size={17} weight="bold" aria-hidden="true" /> Tambah judul
                  </button>
                </div>
              </header>

              {!galat && (
                <div className={c.statistik}>
                  <Angka Ikon={Books} label="Judul" nilai={buku ? hitung.semua : null} />
                  <Angka titik="aman" label="Terbit" nilai={buku ? hitung.terbit : null} />
                  <Angka titik="draf" label="Draf" nilai={buku ? hitung.draf : null} />
                  <Angka Ikon={FilePdf} label="Belum ada PDF" nilai={buku ? hitung.tanpaPdf : null} peringatan={hitung.tanpaPdf > 0} />
                </div>
              )}

              {!galat && (
                <div className={c.alat}>
                  <label className={c.cari}>
                    <MagnifyingGlass size={17} aria-hidden="true" />
                    <span className={c.sr}>Cari judul</span>
                    <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari judul, slug, atau ISBN" />
                    {cari && <button type="button" className={c.cariHapus} onClick={() => setCari('')} aria-label="Hapus pencarian"><X size={14} weight="bold" /></button>}
                  </label>
                  <LayoutGroup id="kb-saring">
                    <div className={c.segmen} role="radiogroup" aria-label="Saring status">
                      {SARING.map(({ id, label }) => (
                        <button key={id} type="button" role="radio" aria-checked={saring === id} className={c.segmenTombol} onClick={() => setSaring(id)}>
                          {saring === id && <motion.span layoutId="kb-saring-pil" className={c.segmenPil} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                          <span className={c.segmenTeks}>{label} <span className={c.segmenAngka}>{hitung[id]}</span></span>
                        </button>
                      ))}
                    </div>
                  </LayoutGroup>
                  <Pilih varian="alat" label="Saring seri" nilai={saringSeri} pilihan={opsiSeri} onUbah={setSaringSeri} />
                  <button type="button" className={c.tombolIkon} onClick={muat} aria-label="Muat ulang" data-tip="Muat ulang">
                    <ArrowClockwise size={17} weight="bold" className={memuat ? c.putar : undefined} aria-hidden="true" />
                  </button>
                </div>
              )}

              {galat ? (
                <div className={c.kosong} role="alert">
                  <span className={c.kosongIkon} data-bahaya><WarningCircle size={26} weight="duotone" aria-hidden="true" /></span>
                  <p className={c.kosongJudul}>Katalog belum bisa dimuat</p>
                  <p className={c.kosongKet}>{galat}</p>
                  <button type="button" className={c.tombolAbu} onClick={muat}><ArrowClockwise size={16} aria-hidden="true" /> Coba lagi</button>
                </div>
              ) : buku === null ? (
                <div className={c.grid} aria-busy="true" aria-label="Memuat katalog">
                  {Array.from({ length: 8 }, (_, i) => <div key={i} className={c.kerangka} style={{ animationDelay: `${i * 60}ms` }} />)}
                </div>
              ) : daftar.length === 0 ? (
                <div className={c.kosong}>
                  <span className={c.kosongIkon}><Books size={26} weight="duotone" aria-hidden="true" /></span>
                  <p className={c.kosongJudul}>Belum ada judul</p>
                  <p className={c.kosongKet}>Tambahkan judul pertama: isi judul, unggah PDF dan sampul, lalu terbitkan.</p>
                  <button type="button" className={c.tombolUtama} onClick={() => bukaFormulir({ ...KOSONG, seri_kode: seri[0]?.kode || '' })}><Plus size={16} weight="bold" aria-hidden="true" /> Tambah judul</button>
                </div>
              ) : tampil.length === 0 ? (
                <div className={c.kosong}>
                  <span className={c.kosongIkon}><MagnifyingGlass size={26} weight="duotone" aria-hidden="true" /></span>
                  <p className={c.kosongJudul}>Tidak ada judul yang cocok</p>
                  <p className={c.kosongKet}>Ubah kata kunci atau saringan.</p>
                  {adaSaringan && <button type="button" className={c.tombolAbu} onClick={() => { setCari(''); setSaring('semua'); setSaringSeri('*'); }}>Hapus saringan</button>}
                </div>
              ) : (
                <motion.div layout className={c.grid}>
                  <AnimatePresence initial={true} mode="popLayout">
                    {tampil.map((b, i) => (
                      <KartuJudul
                        key={b.id}
                        buku={b}
                        seri={petaSeri[b.seri_kode]}
                        urutan={i}
                        onUbah={() => bukaFormulir(keFormulir(b))}
                        onAlih={() => alihTerbit(b)}
                        onHapus={() => hapus(b)}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <LaciSeri buka={laci} onTutup={() => setLaci(false)} seri={seri} jumlahPerSeri={jumlahPerSeri} tanya={tanya} onBerubah={muat} />
        {dialog}
      </div>
    </MotionConfig>
  );
}

function Angka({ Ikon, titik, label, nilai, peringatan }) {
  return (
    <div className={c.angkaUbin} data-peringatan={peringatan || undefined}>
      <span className={c.angkaLabel}>
        {Ikon ? <Ikon size={16} aria-hidden="true" /> : <span className={c.titikStatus} data-status={titik} aria-hidden="true" />}
        {label}
      </span>
      <span className={c.angkaNilai}>{nilai === null ? <span className={c.kerangkaTeks} /> : nilai}</span>
    </div>
  );
}

function KartuJudul({ buku: b, seri, urutan, onUbah, onAlih, onHapus }) {
  const isbn = teksIsbn(b);
  const meta = [b.halaman ? `${b.halaman} hlm` : null, formatHarga(b.harga)].filter(Boolean).join(' · ');
  return (
    <motion.article
      layout
      className={c.kartu}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: Math.min(urutan, 12) * 0.035, ease: EASE } }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
    >
      <button type="button" className={c.kartuSampul} data-warna={seri?.warna || 'ungu'} onClick={onUbah} aria-label={`Ubah ${b.judul}`}>
        <span className={c.kartuSampulBuku}><Sampul buku={b} seri={seri} ukuran="bebas" /></span>
        <span className={c.chipStatus} data-status={b.terbit ? 'aman' : 'draf'}>
          <span className={c.titikStatus} data-status={b.terbit ? 'aman' : 'draf'} aria-hidden="true" />
          {b.terbit ? 'Terbit' : 'Draf'}
        </span>
        {!b.pdf_path && <span className={c.chipPeringatan}><FilePdf size={13} weight="fill" aria-hidden="true" /> Tanpa PDF</span>}
      </button>
      <div className={c.kartuBadan}>
        <p className={c.kartuSeri}>{seri ? `${seri.nama}${b.bagian ? ` · ${b.bagian}` : ''}` : 'Tanpa seri'}</p>
        <h3 className={c.kartuJudul}>{b.judul}</h3>
        <p className={c.kartuMeta}>{meta}</p>
        <p className={c.kartuIsbn} data-ada={isbn.ada || undefined}>{isbn.teks}</p>
      </div>
      <div className={c.kartuAksi}>
        <button type="button" className={c.tombolLembut} onClick={onUbah}><PencilSimple size={15} aria-hidden="true" /> Ubah</button>
        <span className={c.isi} />
        <button type="button" className={c.tombolIkon} onClick={onAlih} aria-label={b.terbit ? 'Sembunyikan dari katalog' : 'Terbitkan'} data-tip={b.terbit ? 'Sembunyikan' : 'Terbitkan'}>
          {b.terbit ? <EyeSlash size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
        <a className={c.tombolIkon} href={tautanPublik(b)} target="_blank" rel="noreferrer" aria-label={b.terbit ? 'Buka halaman buku' : 'Pratinjau halaman buku'} data-tip={b.terbit ? 'Buka halaman' : 'Pratinjau'}>
          <ArrowSquareOut size={17} aria-hidden="true" />
        </a>
        <button type="button" className={c.tombolIkon} data-bahaya onClick={onHapus} aria-label={`Hapus ${b.judul}`} data-tip="Hapus">
          <Trash size={17} aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
}
