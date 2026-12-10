import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Trash, X } from '@phosphor-icons/react';
import { supabase } from '../../../../lib/supabase';
import { useCms } from '../../store/CmsStore';
import { WARNA_SERI } from '../../../buku/bukuAlat';
import lg from '../../../login/loginTokens.module.css';
import c from './katalog.module.css';
import { LABEL_WARNA, pesanGalat } from './alat';

const KOSONG_SERI = { kode: '', nama: '', deskripsi: '', warna: 'ungu', urutan: '0', lama: null };

/**
 * Laci samping untuk mengelola seri (lini terbitan): daftar seri di atas, formulir di bawah.
 * Lewat portal ke body; palet --lg-* dipasang di akar laci untuk titik warna seri.
 */
export function LaciSeri({ buka, onTutup, seri, jumlahPerSeri, tanya, onBerubah }) {
  const { showToast } = useCms();
  const [f, setF] = useState(KOSONG_SERI);
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState(false);
  const laci = useRef(null);
  const kodeRef = useRef(null);

  useEffect(() => {
    if (!buka) return undefined;
    const kembali = document.activeElement;
    laci.current?.focus();
    const tombol = (e) => { if (e.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) onTutup(); };
    document.addEventListener('keydown', tombol);
    return () => { document.removeEventListener('keydown', tombol); kembali?.focus?.(); };
  }, [buka, onTutup]);

  function mulai(s) {
    setGalat('');
    setF(s ? { kode: s.kode, nama: s.nama, deskripsi: s.deskripsi || '', warna: s.warna, urutan: String(s.urutan ?? 0), lama: s.kode } : KOSONG_SERI);
    requestAnimationFrame(() => kodeRef.current?.focus());
  }

  async function simpan(e) {
    e.preventDefault();
    setGalat('');
    const kode = f.kode.trim().toLowerCase();
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(kode)) { setGalat('Kode seri hanya boleh berisi huruf kecil, angka, dan tanda hubung, misalnya emosi.'); return; }
    if (!f.nama.trim()) { setGalat('Isi nama seri dulu.'); return; }
    const baris = { kode, nama: f.nama.trim(), deskripsi: f.deskripsi.trim() || null, warna: f.warna, urutan: Number(f.urutan) || 0 };
    setProses(true);
    const { error } = f.lama
      ? await supabase.from('buku_seri').update(baris).eq('kode', f.lama)
      : await supabase.from('buku_seri').insert(baris);
    setProses(false);
    if (error) { setGalat(pesanGalat(error, 'Seri belum tersimpan. Coba lagi.')); return; }
    showToast(f.lama ? 'Seri diperbarui.' : 'Seri ditambahkan.', 'safe');
    setF(KOSONG_SERI);
    onBerubah();
  }

  async function hapusSeri() {
    const s = seri.find((x) => x.kode === f.lama);
    if (!s) return;
    const n = jumlahPerSeri[s.kode] || 0;
    const ya = await tanya({
      judul: `Hapus "${s.nama}"?`,
      isi: n ? `${n} judul di seri ini tidak ikut terhapus. Judul itu pindah ke "Tanpa seri" dan tetap tampil di katalog.` : 'Belum ada judul di seri ini.',
      aksi: 'Hapus seri', bahaya: true,
    });
    if (!ya) return;
    const { error } = await supabase.from('buku_seri').delete().eq('kode', s.kode);
    if (error) { setGalat(pesanGalat(error, 'Seri belum terhapus. Coba lagi.')); return; }
    showToast(`"${s.nama}" dihapus.`, 'safe');
    setF(KOSONG_SERI);
    onBerubah();
  }

  return createPortal(
    <AnimatePresence>
      {buka && (
        <motion.div
          className={`${lg.scope} ${c.akarPortal} ${c.lapisan} ${c.lapisanLaci}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onPointerDown={(e) => { if (e.target === e.currentTarget) onTutup(); }}
        >
          <motion.aside
            ref={laci}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="kb-laci-judul"
            className={c.laci}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
          >
            <div className={c.laciKepala}>
              <div>
                <h2 id="kb-laci-judul" className={c.laciJudul}>Seri</h2>
                <p className={c.bagianKet}>Lini terbitan. Warnanya dipakai sampul otomatis dan ubin seri di katalog.</p>
              </div>
              <button type="button" className={c.tombolIkon} onClick={onTutup} aria-label="Tutup"><X size={18} weight="bold" /></button>
            </div>

            <ul className={c.daftarSeri}>
              {seri.map((s) => (
                <li key={s.kode}>
                  <button type="button" className={c.barisSeri} data-pilih={f.lama === s.kode || undefined} onClick={() => mulai(s)}>
                    <span className={c.ubinWarna} data-warna={s.warna} aria-hidden="true" />
                    <span className={c.barisSeriTeks}>
                      <span className={c.kartuPilihLabel}>{s.nama}</span>
                      <span className={`${c.kartuPilihKet} ${c.mono}`}>{s.kode}</span>
                    </span>
                    <span className={c.hitungJudul}>{jumlahPerSeri[s.kode] || 0} judul</span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className={c.barisSeri} data-pilih={(!f.lama && (f.kode || f.nama)) || undefined} onClick={() => mulai(null)}>
                  <span className={c.ubinTambah} aria-hidden="true"><Plus size={16} weight="bold" /></span>
                  <span className={c.kartuPilihLabel}>Seri baru</span>
                </button>
              </li>
            </ul>

            <form className={c.laciForm} onSubmit={simpan} noValidate>
              <p className={c.panelJudul}>{f.lama ? 'Ubah seri' : 'Seri baru'}</p>
              <div className={c.grid2}>
                <div className={c.kolom}>
                  <label htmlFor="sr-kode" className={c.label}>Kode</label>
                  <input ref={kodeRef} id="sr-kode" className={`${c.isian} ${c.mono}`} value={f.kode} onChange={(e) => setF({ ...f, kode: e.target.value })} placeholder="emosi" spellCheck={false} />
                </div>
                <div className={c.kolom}>
                  <label htmlFor="sr-urutan" className={c.label}>Urutan</label>
                  <input id="sr-urutan" className={`${c.isian} ${c.angka}`} inputMode="numeric" value={f.urutan} onChange={(e) => setF({ ...f, urutan: e.target.value })} />
                </div>
              </div>
              <div className={c.kolom}>
                <label htmlFor="sr-nama" className={c.label}>Nama</label>
                <input id="sr-nama" className={c.isian} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Seri Emosi" />
              </div>
              <div className={c.kolom}>
                <span className={c.label} id="sr-warna-label">Warna</span>
                <div className={c.palet} role="radiogroup" aria-labelledby="sr-warna-label">
                  {WARNA_SERI.map((w) => (
                    <label key={w} className={c.paletUbin} data-warna={w} data-pilih={f.warna === w || undefined} title={LABEL_WARNA[w]}>
                      <input type="radio" name="sr-warna" className={c.sr} checked={f.warna === w} onChange={() => setF({ ...f, warna: w })} aria-label={LABEL_WARNA[w]} />
                      <Check size={16} weight="bold" aria-hidden="true" />
                    </label>
                  ))}
                </div>
              </div>
              <div className={c.kolom}>
                <label htmlFor="sr-deskripsi" className={c.label}>Deskripsi</label>
                <textarea id="sr-deskripsi" className={`${c.isian} ${c.isianPanjang}`} rows={2} value={f.deskripsi} onChange={(e) => setF({ ...f, deskripsi: e.target.value })} maxLength={300} placeholder="Satu kalimat tentang isi seri ini." />
              </div>
              {galat && <p role="alert" className={c.galat}>{galat}</p>}
              <div className={c.laciAksi}>
                {f.lama && (
                  <button type="button" className={c.tombolTeksBahaya} onClick={hapusSeri}>
                    <Trash size={16} aria-hidden="true" /> Hapus seri
                  </button>
                )}
                <span className={c.isi} />
                {(f.lama || f.kode || f.nama) && <button type="button" className={c.tombolAbu} onClick={() => mulai(null)}>Batal</button>}
                <button type="submit" className={c.tombolUtama} disabled={proses}>{f.lama ? 'Simpan seri' : 'Tambah seri'}</button>
              </div>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
