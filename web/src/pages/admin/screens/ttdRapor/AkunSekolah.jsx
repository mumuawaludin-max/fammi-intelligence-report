import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CircleNotch, Copy, Key, ShieldWarning, Trash, UserPlus, Users, X } from '@phosphor-icons/react';
import lg from '../../../login/loginTokens.module.css';
import c from '../katalogBuku/katalog.module.css';
import t from './ttdRapor.module.css';
import { detailGalatFungsi } from '../nir/data.js';
import { PERAN_TTD, pilihUsername, rapikanNamaSekolah, sekolahSudahAda, teksKirim, calonUsername } from './akunTtd.js';

/**
 * Admin CMS > Tempel TTD Rapor > Akun sekolah. Satu akun per sekolah berperan OperatorTtd
 * (migration 20261217130000), dibuat lewat Edge Function create-user. PIN 6 angka hanya tampil
 * sekali di laci ini dan tidak disimpan di mana pun; bila hilang, admin mereset PIN.
 *
 * @param {{ klien: any, tanya: Function }} props
 */
export function TombolAkunSekolah({ klien, tanya }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button type="button" className={c.tombolLembut} onClick={() => setBuka(true)}>
        <Users size={16} weight="bold" aria-hidden="true" /> Akun sekolah
      </button>
      <LaciAkun buka={buka} onTutup={() => setBuka(false)} klien={klien} tanya={tanya} />
    </>
  );
}

function LaciAkun({ buka, onTutup, klien, tanya }) {
  const laci = useRef(null);
  const [akun, setAkun] = useState({ status: 'memuat', baris: [] });
  const [nama, setNama] = useState('');
  const [sibuk, setSibuk] = useState(null); // 'buat' | id akun
  const [galat, setGalat] = useState(null);
  const [pin, setPin] = useState(null); // { nama, username, pin }
  const [tersalin, setTersalin] = useState(false);

  const muat = useCallback(async () => {
    const { data, error } = await klien.from('profiles').select('id, username, nama').eq('peran', PERAN_TTD).order('nama');
    setAkun(error ? { status: 'galat', baris: [] } : { status: 'siap', baris: data ?? [] });
  }, [klien]);

  // Muat daftar setiap kali laci dibuka; hasilnya diabaikan bila laci sudah ditutup lagi.
  useEffect(() => {
    if (!buka) return undefined;
    let batal = false;
    Promise.resolve(klien.from('profiles').select('id, username, nama').eq('peran', PERAN_TTD).order('nama'))
      .then(({ data, error }) => {
        if (!batal) setAkun(error ? { status: 'galat', baris: [] } : { status: 'siap', baris: data ?? [] });
      }, () => !batal && setAkun({ status: 'galat', baris: [] }));
    return () => { batal = true; };
  }, [buka, klien]);

  useEffect(() => {
    if (!buka) return undefined;
    laci.current?.focus();
    const tombol = (e) => { if (e.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) onTutup(); };
    window.addEventListener('keydown', tombol);
    return () => window.removeEventListener('keydown', tombol);
  }, [buka, onTutup]);

  const namaRapi = rapikanNamaSekolah(nama);
  const kembar = sekolahSudahAda(namaRapi, akun.baris);

  async function buat() {
    if (!namaRapi || sibuk) return;
    setGalat(null);
    setSibuk('buat');
    try {
      const calon = calonUsername(namaRapi);
      const { data: ada, error: adaErr } = await klien.from('profiles').select('username').in('username', calon);
      if (adaErr) throw new Error(adaErr.message);
      const username = pilihUsername(namaRapi, (ada ?? []).map((p) => p.username));
      if (!username) throw new Error('Username untuk sekolah ini sudah habis. Ubah sedikit nama sekolahnya.');
      const { data, error } = await klien.functions.invoke('create-user', {
        body: { users: [{ nama: namaRapi, username, peran: PERAN_TTD }] },
      });
      if (error) throw new Error(await detailGalatFungsi(error, 'create-user gagal dipanggil.'));
      const h = data?.results?.[0];
      if (!h?.ok) throw new Error(h?.error ?? 'Akun belum dibuat.');
      setPin({ nama: namaRapi, username: h.username, pin: h.password });
      setTersalin(false);
      setNama('');
      await muat();
    } catch (e) {
      setGalat(pesanAkun(e));
    } finally {
      setSibuk(null);
    }
  }

  async function reset(a) {
    const ok = await tanya({ judul: `Reset PIN ${a.nama}?`, isi: 'PIN lama langsung tidak berlaku. PIN baru tampil sekali di laci ini.', aksi: 'Reset PIN', batal: 'Batal', bahaya: true });
    if (!ok) return;
    setGalat(null);
    setSibuk(a.id);
    try {
      const { data, error } = await klien.functions.invoke('create-user', { body: { reset_users: [{ user_id: a.id, username: a.username }] } });
      if (error) throw new Error(await detailGalatFungsi(error, 'create-user gagal dipanggil.'));
      const h = data?.results?.[0];
      if (!h?.ok) throw new Error(h?.error ?? 'PIN belum direset.');
      setPin({ nama: a.nama, username: a.username, pin: h.password });
      setTersalin(false);
    } catch (e) {
      setGalat(pesanAkun(e));
    } finally {
      setSibuk(null);
    }
  }

  async function hapus(a) {
    const ok = await tanya({ judul: `Hapus akun ${a.nama}?`, isi: `${a.username} tidak bisa masuk lagi. Sekolah perlu akun baru bila ingin memakai Tempel TTD lagi.`, aksi: 'Hapus akun', batal: 'Batal', bahaya: true });
    if (!ok) return;
    setGalat(null);
    setSibuk(a.id);
    try {
      const { data, error } = await klien.functions.invoke('create-user', { body: { delete_user_id: a.id } });
      if (error) throw new Error(await detailGalatFungsi(error, 'create-user gagal dipanggil.'));
      if (data?.ok === false) throw new Error(data.error ?? 'Akun belum dihapus.');
      if (pin?.username === a.username) setPin(null);
      await muat();
    } catch (e) {
      setGalat(pesanAkun(e));
    } finally {
      setSibuk(null);
    }
  }

  async function salin() {
    if (!pin) return;
    try {
      await navigator.clipboard.writeText(teksKirim({ ...pin, alamat: window.location.origin }));
      setTersalin(true);
    } catch {
      setGalat('Gagal menyalin. Salin username dan PIN secara manual.');
    }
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
            aria-labelledby="ttd-akun-judul"
            className={c.laci}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
          >
            <div className={c.laciKepala}>
              <div>
                <h2 id="ttd-akun-judul" className={c.laciJudul}>Akun sekolah</h2>
                <p className={c.bagianKet}>Satu akun per sekolah. Akun ini hanya membuka Tempel TTD Rapor dan tidak membaca data siswa.</p>
              </div>
              <button type="button" className={c.tombolIkon} onClick={onTutup} aria-label="Tutup"><X size={18} weight="bold" /></button>
            </div>

            {pin && (
              <div className={t.pinKartu} role="status">
                <p className={t.pinJudul}><ShieldWarning size={16} weight="fill" aria-hidden="true" /> PIN hanya tampil sekali</p>
                <p className={t.pinSekolah}>{pin.nama}</p>
                <dl className={t.pinData}>
                  <dt>Username</dt><dd className={c.mono}>{pin.username}</dd>
                  <dt>PIN</dt><dd className={`${c.mono} ${t.pinAngka}`}>{pin.pin}</dd>
                </dl>
                <div className={t.pinAksi}>
                  <button type="button" className={c.tombolUtama} onClick={salin}>
                    <Copy size={16} weight="bold" aria-hidden="true" /> {tersalin ? 'Tersalin' : 'Salin untuk dikirim'}
                  </button>
                  <button type="button" className={c.tombolAbu} onClick={() => setPin(null)}>Selesai</button>
                </div>
              </div>
            )}

            <div className={c.laciForm}>
              <label className={c.label} htmlFor="ttd-akun-nama">Nama sekolah</label>
              <input
                id="ttd-akun-nama"
                className={c.isian}
                value={nama}
                maxLength={120}
                placeholder="Contoh: SD Telkom Makassar"
                onChange={(e) => setNama(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') buat(); }}
                disabled={!!sibuk}
              />
              {namaRapi && (
                <p className={c.bantu}>
                  Username: <span className={c.mono}>{pilihUsername(namaRapi, akun.baris.map((a) => a.username)) ?? '-'}</span>
                  {kembar && ' · Sekolah ini sudah punya akun.'}
                </p>
              )}
              <div className={c.laciAksi}>
                <button type="button" className={c.tombolUtama} onClick={buat} disabled={!namaRapi || !!sibuk}>
                  {sibuk === 'buat' ? <CircleNotch size={16} className={c.putar} aria-hidden="true" /> : <UserPlus size={16} weight="bold" aria-hidden="true" />}
                  Buat akun
                </button>
              </div>
            </div>

            <div className={t.akunBagian}>
              {galat && <p className={t.peringatan} role="alert"><ShieldWarning size={15} weight="fill" aria-hidden="true" /><span>{galat}</span></p>}
              {akun.status === 'siap' && akun.baris.length > 0 && <p className={t.akunJudul}>{akun.baris.length} akun</p>}
              {akun.status === 'memuat' && <p className={c.bantu}>Memuat akun…</p>}
              {akun.status === 'galat' && <p className={c.bantu}>Daftar akun belum bisa dibaca. Muat ulang halaman.</p>}
              {akun.status === 'siap' && akun.baris.length === 0 && <p className={c.bantu}>Belum ada akun sekolah.</p>}
              {akun.status === 'siap' && akun.baris.length > 0 && (
                <ul className={t.akunDaftar}>
                  {akun.baris.map((a) => (
                    <li key={a.id} className={t.akunBaris}>
                      <span className={t.akunTeks}>
                        <span className={t.akunNama}>{a.nama}</span>
                        <span className={`${c.mono} ${t.akunUsername}`}>{a.username}</span>
                      </span>
                      {sibuk === a.id ? (
                        <CircleNotch size={18} className={c.putar} aria-label="Memproses" />
                      ) : (
                        <span className={t.akunAksi}>
                          <button type="button" className={c.tombolIkon} onClick={() => reset(a)} disabled={!!sibuk} aria-label={`Reset PIN ${a.nama}`} title="Reset PIN">
                            <Key size={16} aria-hidden="true" />
                          </button>
                          <button type="button" className={c.tombolIkon} onClick={() => hapus(a)} disabled={!!sibuk} aria-label={`Hapus akun ${a.nama}`} title="Hapus akun">
                            <Trash size={16} aria-hidden="true" />
                          </button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function pesanAkun(e) {
  const m = String(e?.message ?? e);
  if (/peran harus salah satu/i.test(m)) return 'Edge Function create-user belum diperbarui. Deploy ulang create-user lalu coba lagi.';
  if (/profiles_peran_check/i.test(m)) return 'Migration 20261217130000_ttd_operator.sql belum dijalankan di SQL Editor.';
  if (/already|registered|exists/i.test(m)) return 'Username itu sudah dipakai akun lain.';
  return m;
}
