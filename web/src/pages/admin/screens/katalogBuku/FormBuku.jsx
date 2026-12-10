import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft, CircleNotch, CloudArrowDown, Eye, EyeSlash, Gift, HourglassMedium, LockSimple, Sparkle, Tag,
} from '@phosphor-icons/react';
import { supabase } from '../../../../lib/supabase';
import { useCms } from '../../store/CmsStore';
import { BUCKET_BUKU, formatHarga, slugDariJudul } from '../../../buku/bukuAlat';
import { Sampul } from '../../../buku/Sampul';
import c from './katalog.module.css';
import { Pilih } from './Pilih';
import { KotakBerkas } from './KotakBerkas';
import {
  LABEL_ANGKA, MAKS_PDF, MAKS_SAMPUL, TIPE_SAMPUL, diStorage, modeHargaDari, pathBaru, pesanGalat, ukuranMb, urlPublik,
} from './alat';

/**
 * Formulir tambah/ubah judul. Kiri: isian per bagian. Kanan: panel menempel berisi pratinjau
 * sampul, status terbit, ringkasan, dan tombol simpan (pola dua kolom acuan pemilik produk).
 *
 * Berkas diunggah ke path baru tiap kali (slug + penanda waktu), tidak pernah menimpa: unggahan
 * yang gagal disimpan tidak merusak berkas judul lain, dan berkas lama baru dihapus SESUDAH baris
 * tabel menunjuk ke berkas baru.
 */

const HARGA = [
  { id: 'gratis', label: 'Gratis', ket: 'Bisa dibaca tanpa biaya', Ikon: Gift },
  { id: 'berbayar', label: 'Berbayar', ket: 'Tampilkan harga', Ikon: Tag },
  { id: 'menyusul', label: 'Menyusul', ket: 'Harga belum ditetapkan', Ikon: HourglassMedium },
];

const STATUS = [
  { nilai: false, label: 'Draf', ket: 'Hanya terlihat oleh Admin Fammi', Ikon: EyeSlash },
  { nilai: true, label: 'Terbit', ket: 'Tampil di fammi.id/buku', Ikon: Eye },
];

const masuk = (i) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.42, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] },
});

function angka(v, { boleh0 = true } = {}) {
  if (String(v).trim() === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || (!boleh0 && n === 0)) return NaN;
  return n;
}

export function FormBuku({ awal, seri, tanya, onBatal, onTersimpan }) {
  const { showToast } = useCms();
  const baru = !awal.id;
  const [f, setF] = useState(awal);
  const [slugManual, setSlugManual] = useState(!baru);
  const [modeHarga, setModeHarga] = useState(() => modeHargaDari(awal.harga));
  const [pdf, setPdf] = useState(null);
  const [sampul, setSampul] = useState(null);
  const [membaca, setMembaca] = useState(false);
  const [galat, setGalat] = useState({ teks: '', kolom: '' });
  const [proses, setProses] = useState('');
  const formRef = useRef(null);

  const sibuk = Boolean(proses);
  const berubah = Boolean(pdf || sampul) || JSON.stringify(f) !== JSON.stringify(awal);
  const seriAktif = seri.find((s) => s.kode === f.seri_kode);
  const urlSampulBaru = useMemo(() => (sampul ? URL.createObjectURL(sampul) : null), [sampul]);
  useEffect(() => () => { if (urlSampulBaru) URL.revokeObjectURL(urlSampulBaru); }, [urlSampulBaru]);

  // Ctrl/Cmd + S menyimpan tanpa mencari tombol.
  useEffect(() => {
    const tombol = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); formRef.current?.requestSubmit(); }
    };
    window.addEventListener('keydown', tombol);
    return () => window.removeEventListener('keydown', tombol);
  }, []);

  const salah = (teks, kolom = '') => setGalat({ teks, kolom });
  const set = (kunci, nilai) => setF((lama) => {
    const lanjut = { ...lama, [kunci]: nilai };
    if (kunci === 'judul' && !slugManual) lanjut.slug = slugDariJudul(nilai);
    return lanjut;
  });
  const ubah = (kunci) => (e) => set(kunci, e.target.type === 'checkbox' ? e.target.checked : e.target.value);

  async function pilihPdf(file) {
    salah('');
    if (file.type !== 'application/pdf') { salah('Berkas ini bukan PDF. Pilih berkas berakhiran .pdf.', 'pdf'); return; }
    if (file.size > MAKS_PDF) { salah(`PDF ini ${ukuranMb(file.size)}, melebihi batas 100 MB. Perkecil dulu, misalnya dengan kompres PDF.`, 'pdf'); return; }
    setMembaca(true);
    // Isi jumlah halaman dari PDF-nya sendiri supaya tidak salah ketik.
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const { default: workerUrl } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      const tugas = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
      const doc = await tugas.promise;
      setF((lama) => ({ ...lama, halaman: String(doc.numPages) }));
      tugas.destroy();
      setPdf(file);
    } catch {
      salah('PDF ini tidak bisa dibuka. Mungkin berkasnya rusak atau dikunci kata sandi. Simpan ulang tanpa kata sandi, lalu pilih lagi.', 'pdf');
    } finally {
      setMembaca(false);
    }
  }

  function pilihSampul(file) {
    salah('');
    if (!TIPE_SAMPUL[file.type]) { salah('Sampul harus berupa gambar PNG, JPG, atau WebP.', 'sampul'); return; }
    if (file.size > MAKS_SAMPUL) { salah(`Sampul ini ${ukuranMb(file.size)}, melebihi batas 5 MB. Perkecil ukurannya dulu.`, 'sampul'); return; }
    setSampul(file);
  }

  function gantiModeHarga(mode) {
    setModeHarga(mode);
    if (mode === 'gratis') set('harga', '0');
    else if (mode === 'menyusul') set('harga', '');
    else if (modeHargaDari(f.harga) !== 'berbayar') set('harga', '');
  }

  async function batal() {
    if (berubah && !sibuk) {
      const ya = await tanya({ judul: 'Buang perubahan?', isi: 'Isian dan berkas yang belum disimpan akan hilang.', aksi: 'Buang perubahan', batal: 'Lanjut mengisi', bahaya: true });
      if (!ya) return;
    }
    onBatal();
  }

  async function simpan(e) {
    e.preventDefault();
    if (sibuk || membaca) return;
    salah('');
    const slug = f.slug.trim();
    if (!f.judul.trim()) { salah('Isi judul buku dulu.', 'judul'); return; }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) { salah('Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung, misalnya pubertas-adalah-fase.', 'slug'); return; }
    if (modeHarga === 'berbayar' && String(f.harga).trim() === '') { salah('Isi harganya, atau pilih Gratis atau Menyusul.', 'harga'); return; }
    const nilai = {
      bagian: angka(f.bagian, { boleh0: false }), halaman: angka(f.halaman, { boleh0: false }),
      harga: modeHarga === 'gratis' ? 0 : modeHarga === 'menyusul' ? null : angka(f.harga, { boleh0: false }),
      tahun_terbit: angka(f.tahun_terbit, { boleh0: false }), urutan: angka(f.urutan) ?? 0,
    };
    const keliru = Object.entries(nilai).find(([, v]) => Number.isNaN(v));
    if (keliru) { salah(`${LABEL_ANGKA[keliru[0]]} harus berupa angka bulat. Kosongkan bila belum ada.`, keliru[0]); return; }
    if (!baru && awal.terbit && slug !== awal.slug) {
      const ya = await tanya({
        judul: `Ganti slug ke "${slug}"?`,
        isi: `Tautan lama fammi.id/buku/${awal.slug} akan berhenti bekerja.\nJangan lakukan ini bila tautan itu sudah dipakai untuk pengajuan ISBN atau sudah dibagikan.`,
        aksi: 'Ganti slug', bahaya: true,
      });
      if (!ya) return;
    }
    if (f.terbit && !f.pdf_path && !pdf) {
      const ya = await tanya({ judul: 'Terbitkan tanpa PDF?', isi: 'Di katalog, tombol Baca diganti tulisan "PDF menyusul" sampai PDF diunggah.', aksi: 'Tetap terbitkan' });
      if (!ya) return;
    }

    let { pdf_path: pdfPath, cover_path: coverPath } = f;
    const diunggah = [];   // berkas baru; dihapus lagi bila penyimpanan gagal
    const digantikan = []; // berkas lama; dihapus hanya sesudah baris tersimpan
    try {
      // Cek slug dulu: jangan mengunggah apa pun untuk slug yang sudah dipakai judul lain.
      setProses('Memeriksa slug…');
      let cek = supabase.from('buku').select('id').eq('slug', slug);
      if (!baru) cek = cek.neq('id', f.id);
      const { data: kembar, error: galatCek } = await cek.limit(1);
      if (galatCek) throw galatCek;
      if (kembar?.length) { salah('Slug ini sudah dipakai judul lain. Pakai slug yang berbeda.', 'slug'); return; }

      if (pdf) {
        setProses(`Mengunggah PDF (${ukuranMb(pdf.size)})…`);
        const path = pathBaru('pdf', slug, 'pdf');
        const { error } = await supabase.storage.from(BUCKET_BUKU).upload(path, pdf, { upsert: false, contentType: 'application/pdf', cacheControl: '31536000' });
        if (error) throw error;
        diunggah.push(path);
        if (diStorage(pdfPath)) digantikan.push(pdfPath);
        pdfPath = path;
      }
      if (sampul) {
        setProses('Mengunggah sampul…');
        const path = pathBaru('sampul', slug, TIPE_SAMPUL[sampul.type]);
        const { error } = await supabase.storage.from(BUCKET_BUKU).upload(path, sampul, { upsert: false, contentType: sampul.type, cacheControl: '31536000' });
        if (error) throw error;
        diunggah.push(path);
        if (diStorage(coverPath)) digantikan.push(coverPath);
        coverPath = path;
      }
      setProses('Menyimpan…');
      const baris = {
        slug, judul: f.judul.trim(), seri_kode: f.seri_kode || null, sinopsis: f.sinopsis.trim() || null,
        penulis: f.penulis.trim() || 'Tim Fammi', format: f.format.trim() || 'Ebook PDF',
        isbn: f.isbn.trim() || null, status_isbn: f.status_isbn.trim() || null,
        cover_path: coverPath, pdf_path: pdfPath, boleh_unduh: f.boleh_unduh, terbit: f.terbit, ...nilai,
      };
      const { error } = baru
        ? await supabase.from('buku').insert(baris)
        : await supabase.from('buku').update(baris).eq('id', f.id);
      if (error) throw error;
      // Baris sudah menunjuk berkas baru; berkas lama aman dibuang. Gagal membuang tidak merusak apa pun.
      if (digantikan.length) await supabase.storage.from(BUCKET_BUKU).remove(digantikan).catch(() => {});
      showToast(baru ? `"${f.judul.trim()}" ditambahkan.` : 'Perubahan tersimpan.', 'safe');
      onTersimpan();
    } catch (err) {
      if (diunggah.length) await supabase.storage.from(BUCKET_BUKU).remove(diunggah).catch(() => {});
      salah(pesanGalat(err, 'Perubahan belum tersimpan. Periksa koneksi internet, lalu coba lagi.'));
    } finally {
      setProses('');
    }
  }

  const opsiSeri = [
    { nilai: '', label: 'Tanpa seri', keterangan: 'Judul lepas' },
    ...seri.map((s) => ({ nilai: s.kode, label: s.nama, warna: s.warna, keterangan: s.deskripsi || undefined })),
  ];
  const bukuPratinjau = { judul: f.judul.trim() || 'Judul buku', bagian: f.bagian, cover_path: f.cover_path, updated_at: f.updated_at };
  const hargaTampil = modeHarga === 'gratis' ? formatHarga(0) : modeHarga === 'menyusul' ? formatHarga(null) : (String(f.harga).trim() && !Number.isNaN(Number(f.harga)) ? formatHarga(Number(f.harga)) : 'Belum diisi');
  const g = (kolom) => (galat.kolom === kolom ? true : undefined);

  return (
    <div className={c.editor}>
      <div className={c.editorKepala}>
        <button type="button" className={c.kembali} onClick={batal} disabled={sibuk}>
          <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Katalog
        </button>
        <div className={c.editorJudulBlok}>
          <p className={c.eyebrow}>{baru ? 'Judul baru' : 'Ubah judul'}</p>
          <h1 className={c.judulLayar}>{f.judul.trim() || 'Tanpa judul'}</h1>
        </div>
        {berubah && !sibuk && <span className={c.belumDisimpan}><span className={c.titikBerdenyut} aria-hidden="true" /> Belum disimpan</span>}
      </div>

      <form ref={formRef} className={c.editorBadan} onSubmit={simpan} noValidate>
        <div className={c.editorKiri}>
          <motion.section className={c.bagian} {...masuk(0)}>
            <BagianKepala judul="Identitas" ket="Judul dan tautan tetap halaman buku." />
            <Kolom id="bk-judul" label="Judul" galat={g('judul')}>
              <input id="bk-judul" className={`${c.isian} ${c.isianBesar}`} value={f.judul} onChange={ubah('judul')} maxLength={200} placeholder="Mis. Mengenal Emosi Anak" autoFocus={baru} />
            </Kolom>
            <Kolom id="bk-slug" label="Slug" bantu="Jangan diubah setelah dipakai untuk pengajuan ISBN." galat={g('slug')}
              kanan={!slugManual && f.slug ? <span className={c.lencana}><Sparkle size={12} weight="fill" aria-hidden="true" /> Dari judul</span> : null}>
              <div className={c.isianAwalan}>
                <span className={c.awalan}>fammi.id/buku/</span>
                <input
                  id="bk-slug" className={`${c.isianPolos} ${c.mono}`} value={f.slug} maxLength={80} spellCheck={false}
                  onChange={(e) => { setSlugManual(true); setF((l) => ({ ...l, slug: e.target.value.toLowerCase() })); }}
                />
              </div>
            </Kolom>
          </motion.section>

          <motion.section className={c.bagian} {...masuk(1)}>
            <BagianKepala judul="Seri dan urutan" ket="Seri menentukan warna sampul otomatis dan pengelompokan di katalog." />
            <div className={c.grid3}>
              <Kolom id="bk-seri" label="Seri">
                <Pilih id="bk-seri" label="Seri" nilai={f.seri_kode} pilihan={opsiSeri} onUbah={(v) => set('seri_kode', v)} />
              </Kolom>
              <Kolom id="bk-bagian" label="Nomor bagian" galat={g('bagian')}>
                <input id="bk-bagian" className={c.isian} inputMode="numeric" value={f.bagian} onChange={ubah('bagian')} placeholder="1" />
              </Kolom>
              <Kolom id="bk-urutan" label="Urutan tampil" galat={g('urutan')}>
                <input id="bk-urutan" className={c.isian} inputMode="numeric" value={f.urutan} onChange={ubah('urutan')} />
              </Kolom>
            </div>
          </motion.section>

          <motion.section className={c.bagian} {...masuk(2)}>
            <BagianKepala judul="Sinopsis" ket="Satu paragraf pendek yang tampil di kartu dan halaman buku." />
            <Kolom id="bk-sinopsis" label="Sinopsis" tersembunyi kanan={<span className={c.hitung}>{f.sinopsis.length}/1200</span>}>
              <textarea id="bk-sinopsis" className={`${c.isian} ${c.isianPanjang}`} rows={4} value={f.sinopsis} onChange={ubah('sinopsis')} maxLength={1200} placeholder="Apa yang dibahas buku ini, dan untuk siapa." />
            </Kolom>
          </motion.section>

          <motion.section className={c.bagian} {...masuk(3)}>
            <BagianKepala judul="Berkas" ket="Seret berkas ke kotak, atau klik untuk memilih." />
            <div className={c.grid2}>
              <Kolom id="bk-pdf" label="PDF buku" tersembunyi galat={g('pdf')}>
                <KotakBerkas id="bk-pdf" jenis="pdf" berkas={pdf} pathSekarang={f.pdf_path} onPilih={pilihPdf} onBatal={() => setPdf(null)} membaca={membaca} disabled={sibuk} />
              </Kolom>
              <Kolom id="bk-sampul" label="Sampul" tersembunyi galat={g('sampul')}>
                <KotakBerkas id="bk-sampul" jenis="sampul" berkas={sampul} pathSekarang={f.cover_path} urlSekarang={urlPublik(f.cover_path, f.updated_at)} onPilih={pilihSampul} onBatal={() => setSampul(null)} disabled={sibuk} />
              </Kolom>
            </div>
          </motion.section>

          <motion.section className={c.bagian} {...masuk(4)}>
            <BagianKepala judul="Rincian terbitan" />
            <div className={c.grid4}>
              <Kolom id="bk-penulis" label="Penulis">
                <input id="bk-penulis" className={c.isian} value={f.penulis} onChange={ubah('penulis')} />
              </Kolom>
              <Kolom id="bk-format" label="Format">
                <input id="bk-format" className={c.isian} value={f.format} onChange={ubah('format')} />
              </Kolom>
              <Kolom id="bk-halaman" label="Halaman" galat={g('halaman')} kanan={pdf ? <span className={c.lencana}>dari PDF</span> : null}>
                <input id="bk-halaman" className={`${c.isian} ${c.angka}`} inputMode="numeric" value={f.halaman} onChange={ubah('halaman')} />
              </Kolom>
              <Kolom id="bk-tahun" label="Tahun terbit" galat={g('tahun_terbit')}>
                <input id="bk-tahun" className={`${c.isian} ${c.angka}`} inputMode="numeric" value={f.tahun_terbit} onChange={ubah('tahun_terbit')} />
              </Kolom>
            </div>
          </motion.section>

          <motion.section className={c.bagian} {...masuk(5)}>
            <BagianKepala judul="Harga" />
            <div className={c.ubinGrup} role="radiogroup" aria-label="Harga">
              {HARGA.map(({ id, label, ket, Ikon }) => (
                <label key={id} className={c.ubin} data-pilih={modeHarga === id || undefined}>
                  <input type="radio" name="bk-mode-harga" className={c.sr} checked={modeHarga === id} onChange={() => gantiModeHarga(id)} />
                  <Ikon size={20} weight={modeHarga === id ? 'fill' : 'regular'} aria-hidden="true" />
                  <span className={c.ubinLabel}>{label}</span>
                  <span className={c.ubinKet}>{ket}</span>
                </label>
              ))}
            </div>
            {modeHarga === 'berbayar' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className={c.lipat}>
                <Kolom id="bk-harga" label="Harga" galat={g('harga')}>
                  <div className={c.isianAwalan}>
                    <span className={c.awalan}>Rp</span>
                    <input id="bk-harga" className={`${c.isianPolos} ${c.angka}`} inputMode="numeric" value={f.harga} onChange={ubah('harga')} placeholder="45000" autoFocus />
                  </div>
                </Kolom>
              </motion.div>
            )}
          </motion.section>

          <motion.section className={c.bagian} {...masuk(6)}>
            <BagianKepala judul="ISBN" ket="Kosongkan nomor ISBN selama pengajuan masih berjalan." />
            <div className={c.grid2}>
              <Kolom id="bk-isbn" label="Nomor ISBN">
                <input id="bk-isbn" className={`${c.isian} ${c.mono}`} value={f.isbn} onChange={ubah('isbn')} placeholder="978-623-…" />
              </Kolom>
              <Kolom id="bk-status-isbn" label="Tulisan saat ISBN belum ada">
                <input id="bk-status-isbn" className={c.isian} value={f.status_isbn} onChange={ubah('status_isbn')} />
              </Kolom>
            </div>
          </motion.section>
        </div>

        <aside className={c.editorKanan} aria-label="Pratinjau dan simpan">
          <motion.div className={c.panel} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <p className={c.panelJudul}>Pratinjau di katalog</p>
            <div className={c.pratinjau}>
              <div className={c.pratinjauSampul}>
                <Sampul buku={bukuPratinjau} seri={seriAktif} ukuran="bebas" urlGambar={urlSampulBaru} />
              </div>
              <div className={c.pratinjauTeks}>
                <span className={c.pratinjauSeri}>
                  {seriAktif ? <><span className={c.titikWarna} data-warna={seriAktif.warna} aria-hidden="true" />{seriAktif.nama}{f.bagian ? ` · Bagian ${f.bagian}` : ''}</> : 'Tanpa seri'}
                </span>
                <span className={c.pratinjauJudul}>{bukuPratinjau.judul}</span>
                <span className={c.pratinjauSlug}>/buku/{f.slug || '…'}</span>
              </div>
            </div>

            <p className={c.panelJudul}>Status</p>
            <div className={c.statusGrup} role="radiogroup" aria-label="Status terbit">
              {STATUS.map(({ nilai, label, ket, Ikon }) => (
                <label key={label} className={c.kartuPilih} data-pilih={f.terbit === nilai || undefined}>
                  <input type="radio" name="bk-terbit" className={c.sr} checked={f.terbit === nilai} onChange={() => set('terbit', nilai)} />
                  <span className={c.radio} aria-hidden="true" />
                  <span className={c.kartuPilihTeks}>
                    <span className={c.kartuPilihLabel}>{label}</span>
                    <span className={c.kartuPilihKet}>{ket}</span>
                  </span>
                  <Ikon size={18} className={c.kartuPilihIkon} aria-hidden="true" />
                </label>
              ))}
            </div>

            <label className={c.sakelarBaris}>
              <CloudArrowDown size={18} aria-hidden="true" className={c.sakelarIkon} />
              <span className={c.kartuPilihTeks}>
                <span className={c.kartuPilihLabel}>Simpan offline</span>
                <span className={c.kartuPilihKet}>Pembaca bisa menyimpan buku di perangkatnya</span>
              </span>
              <input type="checkbox" role="switch" className={c.sakelar} checked={f.boleh_unduh} onChange={ubah('boleh_unduh')} />
            </label>

            <dl className={c.ringkas}>
              <div><dt>Halaman</dt><dd>{f.halaman || '–'}</dd></div>
              <div><dt>Harga</dt><dd>{hargaTampil}</dd></div>
              <div><dt>ISBN</dt><dd>{f.isbn.trim() || f.status_isbn.trim() || '–'}</dd></div>
            </dl>

            <div className={c.panelKaki}>
            {galat.teks && (
              <motion.p role="alert" className={c.galat} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} key={galat.teks}>
                {galat.teks}
              </motion.p>
            )}

            <div className={c.panelAksi}>
              <button type="button" className={c.tombolAbu} onClick={batal} disabled={sibuk}>Batal</button>
              <button type="submit" className={c.tombolUtama} disabled={sibuk || membaca} data-sibuk={sibuk || undefined}>
                {sibuk && <CircleNotch size={16} weight="bold" className={c.putar} aria-hidden="true" />}
                {sibuk ? proses : baru ? 'Simpan judul' : 'Simpan perubahan'}
              </button>
            </div>
            {sibuk && <div className={c.progres} aria-hidden="true"><span /></div>}
            <p className={c.catatan}>
              <LockSimple size={14} aria-hidden="true" />
              PDF disimpan di penyimpanan publik: siapa pun yang memegang tautannya bisa membukanya.
            </p>
            </div>
          </motion.div>
        </aside>
      </form>
    </div>
  );
}

function BagianKepala({ judul, ket }) {
  return (
    <div className={c.bagianKepala}>
      <h2 className={c.bagianJudul}>{judul}</h2>
      {ket && <p className={c.bagianKet}>{ket}</p>}
    </div>
  );
}

function Kolom({ id, label, bantu, kanan, galat, tersembunyi = false, children }) {
  return (
    <div className={c.kolom} data-galat={galat}>
      <div className={tersembunyi && !kanan ? c.sr : c.kolomKepala}>
        <label htmlFor={id} className={tersembunyi ? c.sr : c.label}>{label}</label>
        {kanan}
      </div>
      {children}
      {bantu && <p className={c.bantu}>{bantu}</p>}
    </div>
  );
}
