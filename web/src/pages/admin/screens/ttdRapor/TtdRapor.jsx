import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowCounterClockwise, CaretLeft, CaretRight, CheckCircle, CircleNotch, DownloadSimple, FilePdf, FileZip, Printer,
  Info, PencilSimple, ShieldCheck, Signature, Trash, UploadSimple, WarningCircle, X,
} from '@phosphor-icons/react';
import c from '../katalogBuku/katalog.module.css';
import t from './ttdRapor.module.css';
import { useKonfirmasi } from '../katalogBuku/Konfirmasi';
import { PESAN_TTD, siapkanTtd } from '../../../nir/walas/ttdAlat.js';
import {
  MAKS_BERKAS, MAKS_UKURAN_PDF, PESAN_STATUS, hitungSudahAda, lengkapiPerkiraan, namaPerSlot, periksaNip, slotKolom, rencanaTempel, saringMasukan, slotTerpakai,
} from './ttdRaporAlat.js';
import { muatPdfjs } from './pdfjsBrowser.js';
import { TombolAkunSekolah } from './AkunSekolah.jsx';

/**
 * Admin CMS > Tempel TTD Rapor. Layar yang sama dibuka akun sekolah berperan OperatorTtd
 * (TtdSekolahApp.jsx); di Admin CMS ada tambahan tombol Akun sekolah untuk membuat akun itu.
 *
 * Admin memilih PDF rapor satu kelas (paling banyak 40) yang sudah jadi, mengunggah gambar tanda
 * tangan wali kelas dan kepala sekolah, lalu mengunduh PDF yang sama dengan tanda tangan di
 * kolomnya. Isi PDF tidak diubah: yang ditambahkan hanya gambar, dan nama atau NIP baru bila admin menggantinya (nama lama ditutup kotak putih). Kolom dicari dari tulisan
 * "Wali Kelas" dan "Kepala Sekolah" di halaman (ttdRaporAlat.js), jadi tinggi kartu yang berbeda
 * per siswa tidak masalah. Semua proses di browser ini: PDF dan tanda tangan tidak dikirim ke
 * server dan hilang saat halaman ditutup.
 */

const SLOT = [
  { id: 'walas', label: 'Wali Kelas' },
  { id: 'walas2', label: 'Wali Kelas kedua' },
  { id: 'kepsek', label: 'Kepala Sekolah' },
];
const ATUR_AWAL = { skala: 1, geserX: 0, geserY: 0 };
const BISA_DITEMPEL = new Set(['siap', 'perkiraan']);

let nomor = 0;
const idBaru = () => `b${++nomor}`;
const ukuranMb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/**
 * @param {{ klienAkun?: any, namaSekolah?: string }} props
 *   klienAkun: klien Supabase untuk mengelola akun sekolah (hanya diberikan di Admin CMS).
 *   namaSekolah: diisi saat dibuka akun sekolah (peran OperatorTtd), mengganti judul kepala.
 */
export function TtdRapor({ klienAkun = null, namaSekolah = null } = {}) {
  const [berkas, setBerkas] = useState([]);
  const [ttd, setTtd] = useState({ walas: null, walas2: null, kepsek: null });
  const [ttdSibuk, setTtdSibuk] = useState(null);
  const [ttdGalat, setTtdGalat] = useState({});
  const [atur, setAtur] = useState({ walas: ATUR_AWAL, walas2: ATUR_AWAL, kepsek: ATUR_AWAL });
  // Ganti nama / tambah NIP per slot; null = tidak diubah.
  const [isian, setIsian] = useState({ walas: null, walas2: null, kepsek: null });
  const [huruf, setHuruf] = useState(null); // { font, ukur } dimuat saat isian nama pertama dibuka
  const [hurufGalat, setHurufGalat] = useState(false);
  const [pilih, setPilih] = useState(null);
  const [pesan, setPesan] = useState(null); // { jenis: 'galat'|'info', teks }
  const [unduh, setUnduh] = useState(null); // { jenis, selesai, total }
  const [tanya, dialog] = useKonfirmasi();
  const antre = useRef(Promise.resolve());

  const daftar = useMemo(() => lengkapiPerkiraan(berkas), [berkas]);
  const slotAda = useMemo(() => slotTerpakai(daftar), [daftar]);
  // Slot yang masih punya kolom kosong di salah satu PDF; kolom yang sudah bertanda tangan dilewati.
  const slotPerlu = useMemo(() => {
    const s = new Set();
    for (const d of daftar) for (const h of d.halaman ?? []) for (const k of h.kolom) if (!k.sudahAda) s.add(slotKolom(k));
    return s;
  }, [daftar]);
  const sudahAda = useMemo(() => hitungSudahAda(daftar), [daftar]);
  const namaSlot = useMemo(() => namaPerSlot(daftar), [daftar]);
  const duaWalas = slotAda.has('walas2') || !!ttd.walas2;
  const ukuranTtd = useMemo(() => Object.fromEntries(SLOT.map((s) => [s.id, ttd[s.id] ? { lebar: ttd[s.id].lebar, tinggi: ttd[s.id].tinggi } : null])), [ttd]);
  const adaIsian = SLOT.some((s) => isian[s.id]);
  useEffect(() => {
    if (!adaIsian || huruf) return undefined;
    let batal = false;
    (async () => {
      const [{ buatPengukur }, { muatFontPdf }] = await Promise.all([import('./tempelPdf.js'), import('../../../nir/pdf/fontPdf.js')]);
      const font = (await muatFontPdf())[600];
      const ukur = await buatPengukur(font);
      if (!batal) setHuruf({ font, ukur });
    })().catch(() => { if (!batal) setHurufGalat(true); });
    return () => { batal = true; };
  }, [adaIsian, huruf]);
  const namaBaru = useMemo(() => ({ isian, ukur: huruf?.ukur }), [isian, huruf]);
  const rencana = useMemo(() => new Map(daftar.map((d) => [d.id, BISA_DITEMPEL.has(d.status) ? rencanaTempel(d, ukuranTtd, atur, namaBaru) : []])), [daftar, ukuranTtd, atur, namaBaru]);
  const siapUnduh = daftar.filter((d) => (rencana.get(d.id) ?? []).length > 0);
  const membaca = daftar.some((d) => d.status === 'membaca');
  const terpilih = daftar.find((d) => d.id === pilih) ?? daftar.find((d) => BISA_DITEMPEL.has(d.status)) ?? null;

  // ---------- Berkas PDF ----------
  const tambahBerkas = useCallback(async (files) => {
    setPesan(null);
    const { diterima, ditolak } = saringMasukan([...files], berkas.map((b) => b.nama));
    if (ditolak.length) {
      const penuh = ditolak.filter((d) => d.alasan === 'penuh').length;
      const kembar = ditolak.filter((d) => d.alasan === 'kembar').length;
      const bukan = ditolak.filter((d) => d.alasan === 'bukan_pdf').length;
      const bagian = [
        penuh && `${penuh} berkas melewati batas ${MAKS_BERKAS} berkas`,
        kembar && `${kembar} berkas sudah ada di daftar`,
        bukan && `${bukan} berkas bukan PDF`,
      ].filter(Boolean);
      setPesan({ jenis: 'galat', teks: `Tidak ditambahkan: ${bagian.join(', ')}.` });
    }
    const baru = diterima.map((f) => ({ id: idBaru(), nama: f.name, ukuranByte: f.size, file: f, status: f.size > MAKS_UKURAN_PDF ? 'besar' : 'membaca', halaman: [], ukuran: null }));
    if (!baru.length) return;
    setBerkas((lama) => [...lama, ...baru.map(({ file: _file, ...b }) => b)]);
    // Dibaca satu per satu supaya 40 PDF tidak dibuka bersamaan.
    for (const b of baru) {
      if (b.status !== 'membaca') continue;
      antre.current = antre.current.then(async () => {
        let hasil;
        let data = null;
        try {
          data = new Uint8Array(await b.file.arrayBuffer());
          const pdfjs = await muatPdfjs();
          const { pindaiPdf } = await import('./bacaPdf.js');
          hasil = await pindaiPdf(pdfjs, data);
        } catch {
          hasil = { status: 'rusak', halaman: [], ukuran: null, jumlahHalaman: 0 };
        }
        setBerkas((lama) => lama.map((x) => (x.id === b.id ? { ...x, ...hasil, data } : x)));
      });
    }
  }, [berkas]);

  async function hapusSemua() {
    const ya = await tanya({ judul: 'Kosongkan daftar?', isi: `${berkas.length} PDF akan dikeluarkan dari daftar. Berkas di komputer Anda tidak terhapus.`, aksi: 'Kosongkan', batal: 'Batal', bahaya: true });
    if (!ya) return;
    setBerkas([]);
    setPilih(null);
    setPesan(null);
  }

  // ---------- Tanda tangan ----------
  async function pilihTtd(slot, file) {
    setTtdGalat((g) => ({ ...g, [slot]: '' }));
    setTtdSibuk(slot);
    const hasil = await siapkanTtd(file);
    setTtdSibuk(null);
    if (!hasil.ok) {
      setTtdGalat((g) => ({ ...g, [slot]: PESAN_TTD[hasil.kode] }));
      return;
    }
    setTtd((x) => ({ ...x, [slot]: { gambar: hasil.gambar, lebar: hasil.lebar, tinggi: hasil.tinggi } }));
  }

  const ubahAtur = useCallback((slot, patch) => setAtur((a) => ({ ...a, [slot]: { ...a[slot], ...patch } })), []);

  // ---------- Unduh ----------
  async function siapkanUnduh(jenis) {
    if (!siapUnduh.length) return null;
    const lewat = daftar.length - siapUnduh.length;
    const kosong = SLOT.filter((s) => slotPerlu.has(s.id) && !ttd[s.id]).map((s) => s.label);
    const catatan = [
      lewat > 0 && `${lewat} PDF tidak ikut diunduh karena tidak ada kolom yang bisa ditempeli (sudah bertanda tangan atau tidak terbaca).`,
      kosong.length > 0 && `Kolom ${kosong.join(' dan ')} dibiarkan kosong karena gambarnya belum diunggah.`,
    ].filter(Boolean);
    if (catatan.length) {
      const ya = await tanya({ judul: 'Lanjut mengunduh?', isi: catatan.join(' '), aksi: jenis === 'zip' ? 'Unduh ZIP' : 'Unduh PDF', batal: 'Periksa dulu' });
      if (!ya) return null;
    }
    const [{ tempelTtd, gabungkanPdf }, { bytesTtd, simpanBerkas }] = await Promise.all([import('./tempelPdf.js'), import('../../../nir/pdf/index.js')]);
    const png = Object.fromEntries(SLOT.map((s) => [s.id, ttd[s.id] ? bytesTtd(ttd[s.id].gambar) : null]));
    const hasil = [];
    setUnduh({ jenis, selesai: 0, total: siapUnduh.length });
    for (const d of siapUnduh) {
      hasil.push({ nama: d.nama, isi: await tempelTtd(d.data, rencana.get(d.id), png, { font: huruf?.font }) });
      setUnduh((u) => ({ ...u, selesai: u.selesai + 1 }));
    }
    return { hasil, gabungkanPdf, simpanBerkas };
  }

  async function unduhZip() {
    try {
      const siap = await siapkanUnduh('zip');
      if (!siap) return;
      const { buatZip } = await import('../../../nir/pdf/zip.js');
      siap.simpanBerkas(await buatZip(siap.hasil), 'Rapor bertanda tangan.zip');
      setPesan({ jenis: 'info', teks: `${siap.hasil.length} PDF bertanda tangan diunduh dalam satu ZIP.` });
    } catch {
      setPesan({ jenis: 'galat', teks: 'Unduhan gagal dibuat. Coba lagi, atau keluarkan PDF yang bermasalah dari daftar.' });
    } finally {
      setUnduh(null);
    }
  }

  async function unduhGabungan() {
    try {
      const siap = await siapkanUnduh('cetak');
      if (!siap) return;
      const pdf = await siap.gabungkanPdf(siap.hasil.map((h) => h.isi));
      siap.simpanBerkas(new Blob([pdf], { type: 'application/pdf' }), 'Rapor bertanda tangan (cetak).pdf');
      setPesan({ jenis: 'info', teks: `${siap.hasil.length} rapor bertanda tangan digabung jadi satu PDF.` });
    } catch {
      setPesan({ jenis: 'galat', teks: 'Unduhan gagal dibuat. Coba lagi, atau keluarkan PDF yang bermasalah dari daftar.' });
    } finally {
      setUnduh(null);
    }
  }

  async function unduhSatu(d) {
    const [{ tempelTtd }, { bytesTtd, simpanBerkas }] = await Promise.all([import('./tempelPdf.js'), import('../../../nir/pdf/index.js')]);
    const png = Object.fromEntries(SLOT.map((s) => [s.id, ttd[s.id] ? bytesTtd(ttd[s.id].gambar) : null]));
    try {
      const pdf = await tempelTtd(d.data, rencana.get(d.id), png, { font: huruf?.font });
      simpanBerkas(new Blob([pdf], { type: 'application/pdf' }), d.nama);
    } catch {
      setPesan({ jenis: 'galat', teks: `${d.nama} gagal ditempeli tanda tangan.` });
    }
  }

  const adaTtd = SLOT.some((s) => ttd[s.id]);
  const sibuk = !!unduh;
  const indeksPilih = terpilih ? daftar.findIndex((d) => d.id === terpilih.id) : -1;
  const bisaDilihat = daftar.filter((d) => BISA_DITEMPEL.has(d.status));
  const geserPilih = (arah) => {
    const i = bisaDilihat.findIndex((d) => d.id === terpilih?.id);
    const n = bisaDilihat[(i + arah + bisaDilihat.length) % bisaDilihat.length];
    if (n) setPilih(n.id);
  };

  return (
    <div className={`${c.akar} ${t.akar}`}>
      <header className={c.kepala}>
        <div>
          <p className={c.eyebrow}>{namaSekolah || 'Rapor'}</p>
          <h1 className={c.judulLayar}>Tempel TTD Rapor</h1>
          <p className={c.subjudul}>Pilih PDF rapor satu kelas, unggah tanda tangan wali kelas dan kepala sekolah, lalu unduh lagi. Isi PDF tidak berubah. Yang ditambahkan hanya tanda tangan, dan nama atau NIP bila Anda menggantinya.</p>
        </div>
        <div className={t.kepalaKanan}>
          <p className={t.privasi}><ShieldCheck size={16} weight="fill" aria-hidden="true" /> Diproses di browser ini. Tidak ada yang disimpan di server.</p>
          {klienAkun && <TombolAkunSekolah klien={klienAkun} tanya={tanya} />}
        </div>
      </header>

      <div className={t.tata}>
        <div className={t.kiri}>
          {/* ---------- 1. PDF ---------- */}
          <section className={t.kartu} aria-labelledby="ttd-pdf-judul">
            <div className={t.kartuKepala}>
              <span className={t.nomor}>1</span>
              <div className={c.isi}>
                <h2 id="ttd-pdf-judul" className={t.kartuJudul}>PDF rapor</h2>
                <p className={t.kartuKet}>Paling banyak {MAKS_BERKAS} berkas. Kolom tanda tangan dicari dari tulisan &ldquo;Wali Kelas&rdquo; dan &ldquo;Kepala Sekolah&rdquo;.</p>
              </div>
              {berkas.length > 0 && (
                <button type="button" className={c.tombolLembut} onClick={hapusSemua} disabled={sibuk}>
                  <Trash size={15} weight="bold" aria-hidden="true" /> Kosongkan
                </button>
              )}
            </div>

            <KotakPdf onPilih={tambahBerkas} jumlah={berkas.length} disabled={sibuk || berkas.length >= MAKS_BERKAS} />

            {pesan && (
              <p className={pesan.jenis === 'galat' ? c.galat : t.info} role={pesan.jenis === 'galat' ? 'alert' : 'status'}>{pesan.teks}</p>
            )}

            {daftar.length > 0 && (
              <ul className={t.daftar} aria-label="Daftar PDF">
                <AnimatePresence initial={false}>
                  {daftar.map((d) => (
                    <motion.li
                      key={d.id}
                      layout="position"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.2 }}
                      className={t.baris}
                      data-pilih={terpilih?.id === d.id || undefined}
                    >
                      <button type="button" className={t.barisPilih} onClick={() => setPilih(d.id)} disabled={!BISA_DITEMPEL.has(d.status)} aria-current={terpilih?.id === d.id || undefined}>
                        <FilePdf size={20} weight="duotone" className={t.barisIkon} aria-hidden="true" />
                        <span className={t.barisTeks}>
                          <span className={t.barisNama}>{d.nama}</span>
                          <span className={t.barisMeta}>{ukuranMb(d.ukuranByte)}{d.jumlahHalaman > 1 ? ` · ${d.jumlahHalaman} halaman` : ''}</span>
                        </span>
                        <Status d={d} />
                      </button>
                      <button type="button" className={c.tombolIkon} data-tip="Unduh PDF ini" aria-label={`Unduh ${d.nama}`} onClick={() => unduhSatu(d)} disabled={!(rencana.get(d.id) ?? []).length || sibuk}>
                        <DownloadSimple size={17} weight="bold" aria-hidden="true" />
                      </button>
                      <button type="button" className={c.tombolIkon} data-bahaya="" data-tip="Keluarkan" aria-label={`Keluarkan ${d.nama}`} onClick={() => setBerkas((l) => l.filter((x) => x.id !== d.id))} disabled={sibuk || d.status === 'membaca'}>
                        <X size={17} weight="bold" aria-hidden="true" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </section>

          {/* ---------- 2. Tanda tangan ---------- */}
          <section className={t.kartu} aria-labelledby="ttd-gambar-judul">
            <div className={t.kartuKepala}>
              <span className={t.nomor}>2</span>
              <div className={c.isi}>
                <h2 id="ttd-gambar-judul" className={t.kartuJudul}>Tanda tangan</h2>
                <p className={t.kartuKet}>Foto tanda tangan di kertas putih atau PNG berlatar bening. Latar kertas dibuang otomatis.</p>
              </div>
            </div>
            <div className={t.slotGrid}>
              {SLOT.filter((s) => s.id !== 'walas2' || duaWalas).map((s) => (
                <SlotTtd
                  key={s.id}
                  slot={duaWalas && s.id !== 'kepsek' ? { ...s, label: s.id === 'walas' ? 'Wali Kelas 1' : 'Wali Kelas 2' } : s}
                  nama={namaSlot[s.id] ?? []}
                  isian={isian[s.id]}
                  hurufGalat={hurufGalat}
                  onIsian={(v) => setIsian((x) => ({ ...x, [s.id]: v }))}
                  terisiSemua={!slotPerlu.has(s.id) && !!sudahAda[s.id]}
                  isi={ttd[s.id]}
                  sibuk={ttdSibuk === s.id}
                  galat={ttdGalat[s.id]}
                  disabled={sibuk}
                  onPilih={(f) => pilihTtd(s.id, f)}
                  onHapus={() => setTtd((x) => ({ ...x, [s.id]: null }))}
                />
              ))}
            </div>
          </section>
        </div>

        {/* ---------- 3. Pratinjau dan unduh ---------- */}
        <aside className={t.kanan} aria-labelledby="ttd-pratinjau-judul">
          <div className={t.panel}>
            <div className={t.panelKepala}>
              <span className={t.nomor}>3</span>
              <h2 id="ttd-pratinjau-judul" className={t.kartuJudul}>Periksa lalu unduh</h2>
            </div>

            {terpilih ? (
              <>
                <div className={t.navPratinjau}>
                  <button type="button" className={c.tombolIkon} aria-label="PDF sebelumnya" onClick={() => geserPilih(-1)} disabled={bisaDilihat.length < 2}><CaretLeft size={16} weight="bold" aria-hidden="true" /></button>
                  <span className={t.navNama} title={terpilih.nama}>{terpilih.nama}</span>
                  <span className={t.navHitung}>{indeksPilih + 1}/{daftar.length}</span>
                  <button type="button" className={c.tombolIkon} aria-label="PDF berikutnya" onClick={() => geserPilih(1)} disabled={bisaDilihat.length < 2}><CaretRight size={16} weight="bold" aria-hidden="true" /></button>
                </div>
                <Pratinjau berkas={terpilih} rencana={rencana.get(terpilih.id) ?? []} ttd={ttd} atur={atur} onAtur={ubahAtur} />
                {adaTtd ? (
                  <div className={t.aturGrup}>
                    <p className={c.bantu}>Seret tanda tangan di pratinjau untuk menggeser. Geser dan ukuran berlaku untuk semua PDF.</p>
                    {SLOT.filter((s) => ttd[s.id] && slotPerlu.has(s.id)).map((s) => (
                      <label key={s.id} className={t.aturBaris}>
                        <span className={t.aturLabel}>{s.label}</span>
                        <input type="range" min="50" max="150" step="5" value={Math.round(atur[s.id].skala * 100)} onChange={(e) => ubahAtur(s.id, { skala: Number(e.target.value) / 100 })} aria-label={`Ukuran tanda tangan ${s.label}`} />
                        <span className={t.aturNilai}>{Math.round(atur[s.id].skala * 100)}%</span>
                      </label>
                    ))}
                    <button type="button" className={t.tombolTeks} onClick={() => setAtur({ walas: ATUR_AWAL, walas2: ATUR_AWAL, kepsek: ATUR_AWAL })}>
                      <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" /> Kembalikan posisi otomatis
                    </button>
                  </div>
                ) : (
                  <p className={c.bantu}>Unggah tanda tangan untuk melihat letaknya di rapor.</p>
                )}
              </>
            ) : (
              <div className={t.kosong}>
                <Signature size={36} weight="duotone" aria-hidden="true" />
                <p>{membaca ? 'Membaca PDF…' : 'Pratinjau muncul setelah PDF rapor dipilih.'}</p>
              </div>
            )}

            {Object.keys(sudahAda).length > 0 && (
              <p className={t.catatan}>
                <Info size={15} weight="fill" aria-hidden="true" />
                <span>{SLOT.filter((s) => sudahAda[s.id]).map((s) => `Kolom ${s.label} di ${sudahAda[s.id]} halaman`).join(' dan ')} sudah bertanda tangan, jadi dilewati.</span>
              </p>
            )}

            <div className={t.unduh}>
              <button type="button" className={c.tombolUtama} onClick={unduhZip} disabled={!siapUnduh.length || sibuk || membaca} data-sibuk={unduh?.jenis === 'zip' || undefined}>
                {unduh?.jenis === 'zip' ? <CircleNotch size={17} weight="bold" className={c.putar} aria-hidden="true" /> : <FileZip size={17} weight="bold" aria-hidden="true" />}
                {unduh?.jenis === 'zip' ? `Menempel ${unduh.selesai}/${unduh.total}` : `Unduh ZIP (${siapUnduh.length} PDF)`}
              </button>
              <button type="button" className={c.tombolAbu} onClick={unduhGabungan} disabled={!siapUnduh.length || sibuk || membaca}>
                {unduh?.jenis === 'cetak' ? <CircleNotch size={17} weight="bold" className={c.putar} aria-hidden="true" /> : <Printer size={17} weight="bold" aria-hidden="true" />}
                {unduh?.jenis === 'cetak' ? `Menempel ${unduh.selesai}/${unduh.total}` : 'Satu PDF untuk cetak'}
              </button>
              {!adaTtd && daftar.length > 0 && <p className={c.bantu}>Unggah minimal satu tanda tangan dulu.</p>}
            </div>
          </div>
        </aside>
      </div>
      {dialog}
    </div>
  );
}

function Status({ d }) {
  if (d.status === 'membaca') return <span className={t.status} data-jenis="baca"><CircleNotch size={14} weight="bold" className={c.putar} aria-hidden="true" />{PESAN_STATUS.membaca}</span>;
  if (d.status === 'siap') {
    const semua = d.halaman.flatMap((h) => h.kolom);
    const kosong = semua.filter((k) => !k.sudahAda).length;
    const terisi = semua.length - kosong;
    const teks = terisi ? (kosong ? `${kosong} kolom kosong · ${terisi} terisi` : 'Sudah bertanda tangan') : `${kosong} kolom`;
    return <span className={t.status} data-jenis={kosong ? 'siap' : 'baca'} title={terisi ? 'Kolom yang sudah berisi tanda tangan dilewati' : undefined}><CheckCircle size={14} weight="fill" aria-hidden="true" />{teks}</span>;
  }
  if (d.status === 'perkiraan') return <span className={t.status} data-jenis="kira"><WarningCircle size={14} weight="fill" aria-hidden="true" />Perkiraan</span>;
  return <span className={t.status} data-jenis="gagal" title={PESAN_STATUS[d.status]}><WarningCircle size={14} weight="fill" aria-hidden="true" />{PESAN_STATUS[d.status] ?? 'Tidak bisa dibaca'}</span>;
}

/** Kotak seret-lepas banyak PDF sekaligus. */
function KotakPdf({ onPilih, jumlah, disabled }) {
  const [diatas, setDiatas] = useState(false);
  return (
    <div className={c.kotakBerkas} data-diatas={diatas || undefined} data-mati={disabled || undefined}>
      <input
        id="ttd-rapor-pdf"
        type="file"
        multiple
        accept="application/pdf,.pdf"
        className={c.sr}
        disabled={disabled}
        onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onPilih(f); }}
      />
      <label
        htmlFor="ttd-rapor-pdf"
        className={c.kotakBerkasIsi}
        onDragEnter={(e) => { e.preventDefault(); if (!disabled) setDiatas(true); }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDiatas(false); }}
        onDrop={(e) => { e.preventDefault(); setDiatas(false); if (!disabled && e.dataTransfer.files?.length) onPilih([...e.dataTransfer.files]); }}
      >
        <span className={c.kotakBerkasIkon} data-jenis="pdf"><FilePdf size={22} weight="duotone" aria-hidden="true" /></span>
        <span className={c.kotakBerkasTeks}>
          <span className={c.kotakBerkasJudul}>{jumlah ? 'Tambah PDF lagi' : 'Seret PDF rapor ke sini'}</span>
          <span className={c.kotakBerkasKet}>{jumlah ? `${jumlah} dari ${MAKS_BERKAS} berkas` : `atau klik untuk memilih · bisa banyak sekaligus · maks. ${MAKS_BERKAS}`}</span>
        </span>
        <span className={c.kotakBerkasAksi} aria-hidden="true"><UploadSimple size={16} weight="bold" /></span>
      </label>
    </div>
  );
}

/** Satu slot gambar tanda tangan. */
function SlotTtd({ slot, nama, isian, hurufGalat, onIsian, isi, sibuk, galat, disabled, terisiSemua, onPilih, onHapus }) {
  const [diatas, setDiatas] = useState(false);
  const id = `ttd-rapor-${slot.id}`;
  return (
    <div className={t.slot}>
      <div className={t.slotKepala}>
        <span className={t.slotLabel}>{slot.label}</span>
        {nama.length > 0 && (
          <span
            className={t.slotNama}
            title={nama.length > 1 ? `Nama berbeda di PDF yang dipilih:\n${nama.join('\n')}` : nama[0]}
            data-campur={nama.length > 1 || undefined}
          >
            {nama[0]}{nama.length > 1 && ` · +${nama.length - 1} nama lain`}
          </span>
        )}
      </div>
      <div className={t.slotKotak} data-diatas={diatas || undefined} data-terisi={isi ? true : undefined}>
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className={c.sr}
          disabled={disabled || sibuk}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPilih(f); }}
        />
        <label
          htmlFor={id}
          className={t.slotIsi}
          onDragEnter={(e) => { e.preventDefault(); setDiatas(true); }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDiatas(false); }}
          onDrop={(e) => { e.preventDefault(); setDiatas(false); const f = e.dataTransfer.files?.[0]; if (f && !disabled) onPilih(f); }}
        >
          {sibuk ? (
            <CircleNotch size={22} weight="bold" className={c.putar} aria-hidden="true" />
          ) : isi ? (
            <img src={isi.gambar} alt={`Tanda tangan ${slot.label}`} className={t.slotGambar} />
          ) : (
            <>
              <Signature size={24} weight="duotone" aria-hidden="true" />
              <span className={t.slotAjak}>Pilih gambar</span>
            </>
          )}
        </label>
        {isi && !disabled && (
          <button type="button" className={c.kotakBerkasBatal} onClick={onHapus} aria-label={`Hapus tanda tangan ${slot.label}`}>
            <X size={14} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>
      {galat && <p className={t.slotGalat} role="alert">{galat}</p>}
      {terisiSemua && !galat && <p className={t.slotKet}>Sudah tercetak di semua PDF, tidak perlu diunggah.</p>}
      <IsianNama slot={slot} namaPdf={nama[0] ?? ''} isian={isian} hurufGalat={hurufGalat} disabled={disabled} onIsian={onIsian} />
    </div>
  );
}

/** Ganti nama di bawah kolom dan tambah NIP. Bila NIP diisi, nama digaris bawahi di PDF. */
function IsianNama({ slot, namaPdf, isian, hurufGalat, disabled, onIsian }) {
  if (!isian) {
    return (
      <button type="button" className={t.tombolTeks} onClick={() => onIsian({ nama: '', nip: '' })} disabled={disabled}>
        <PencilSimple size={14} weight="bold" aria-hidden="true" /> Ganti nama atau tambah NIP
      </button>
    );
  }
  const galatNip = periksaNip(isian.nip);
  const id = `ttd-nama-${slot.id}`;
  return (
    <div className={t.namaIsian}>
      <label className={t.namaBidang} htmlFor={`${id}-nama`}>
        <span className={c.label}>Nama baru <span className={t.opsional}>(kosongkan bila tetap)</span></span>
        <input
          id={`${id}-nama`}
          className={c.isian}
          value={isian.nama}
          placeholder={namaPdf || 'Nama lengkap dan gelar'}
          maxLength={120}
          disabled={disabled}
          onChange={(e) => onIsian({ ...isian, nama: e.target.value })}
        />
      </label>
      <label className={t.namaBidang} htmlFor={`${id}-nip`}>
        <span className={c.label}>NIP <span className={t.opsional}>(boleh kosong)</span></span>
        <input
          id={`${id}-nip`}
          className={c.isian}
          value={isian.nip}
          inputMode="numeric"
          placeholder="Contoh: 09860074"
          maxLength={40}
          disabled={disabled}
          aria-invalid={galatNip ? true : undefined}
          onChange={(e) => onIsian({ ...isian, nip: e.target.value })}
        />
      </label>
      {galatNip ? (
        <p className={t.slotGalat} role="alert">{galatNip}</p>
      ) : hurufGalat ? (
        <p className={t.slotGalat} role="alert">Huruf rapor gagal dimuat. Muat ulang halaman lalu coba lagi.</p>
      ) : (
        <p className={t.slotKet}>
          {isian.nama.trim() ? 'Nama di semua PDF diganti nama ini.' : 'Nama dari tiap PDF tetap dipakai.'} Bila NIP diisi, nama digaris bawahi.
        </p>
      )}
      <button type="button" className={t.tombolTeks} onClick={() => onIsian(null)} disabled={disabled}>
        <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" /> Batalkan perubahan nama
      </button>
    </div>
  );
}

/**
 * Halaman PDF yang dirender pdf.js, dengan gambar tanda tangan ditumpuk di atasnya pada letak
 * yang sama persis dengan hasil unduhan. Gambar bisa diseret (mouse/sentuh) atau digeser dengan
 * tombol panah.
 */
function Pratinjau({ berkas, rencana, ttd, atur, onAtur }) {
  const wadah = useRef(null);
  const kanvas = useRef(null);
  const [lebar, setLebar] = useState(0);
  // Kunci render yang sudah selesai; pratinjau siap bila sama dengan kunci saat ini.
  const [selesai, setSelesai] = useState('');
  const indeks = berkas.halaman.find((h) => h.kolom.length)?.indeks ?? 0;
  const halaman = berkas.halaman[indeks];
  const kotakHal = halaman?.kotak ?? (berkas.ukuran ? { x0: 0, y0: 0, lebar: berkas.ukuran.lebar, tinggi: berkas.ukuran.tinggi } : null);
  const skala = kotakHal && lebar ? lebar / kotakHal.lebar : 0;
  const kunci = `${berkas.id}:${indeks}:${lebar}`;
  const siap = selesai === kunci;

  useEffect(() => {
    const el = wadah.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setLebar(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!lebar || !berkas.data) return undefined;
    let batal = false;
    let tugas = null;
    let render = null;
    (async () => {
      const pdfjs = await muatPdfjs();
      tugas = pdfjs.getDocument({ data: berkas.data.slice(), isEvalSupported: false });
      const doc = await tugas.promise;
      if (batal) return;
      const page = await doc.getPage(indeks + 1);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const viewport = page.getViewport({ scale: (lebar / (page.view[2] - page.view[0])) * dpr });
      // pdf.js 6 tidak mengatur ukuran kanvas sendiri.
      const sementara = document.createElement('canvas');
      sementara.width = Math.floor(viewport.width);
      sementara.height = Math.floor(viewport.height);
      render = page.render({ canvas: sementara, viewport });
      await render.promise;
      if (batal || !kanvas.current) return;
      const k = kanvas.current;
      k.width = sementara.width;
      k.height = sementara.height;
      k.getContext('2d').drawImage(sementara, 0, 0);
      setSelesai(kunci);
    })().catch(() => {});
    return () => {
      batal = true;
      render?.cancel?.();
      tugas?.destroy();
    };
  }, [berkas.data, indeks, lebar, kunci]);

  const seret = useRef(null);
  function mulaiSeret(e, slot) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    seret.current = { slot, x: e.clientX, y: e.clientY, awal: atur[slot] };
  }
  function gerak(e) {
    const s = seret.current;
    if (!s || !skala) return;
    onAtur(s.slot, { geserX: s.awal.geserX + (e.clientX - s.x) / skala, geserY: s.awal.geserY - (e.clientY - s.y) / skala });
  }
  function tombol(e, slot) {
    const langkah = e.shiftKey ? 5 : 1;
    const arah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!arah) return;
    e.preventDefault();
    onAtur(slot, { geserX: atur[slot].geserX + arah[0] * langkah, geserY: atur[slot].geserY + arah[1] * langkah });
  }

  const tinggi = kotakHal && skala ? kotakHal.tinggi * skala : 0;
  return (
    <div className={t.pratinjau} ref={wadah}>
      <div className={t.halaman} style={{ height: tinggi || undefined }} data-siap={siap || undefined}>
        <canvas ref={kanvas} className={t.kanvas} aria-label={`Pratinjau ${berkas.nama}`} role="img" />
        {!siap && <span className={t.halamanMuat}><CircleNotch size={22} weight="bold" className={c.putar} aria-hidden="true" /></span>}
        {siap && skala > 0 && rencana.some((r) => r.halaman === indeks && r.nama) && (
          // Nama baru digambar dalam satuan PDF, jadi letak dan lebarnya sama dengan hasil unduhan.
          <svg className={t.lapisNama} viewBox={`0 0 ${kotakHal.lebar} ${kotakHal.tinggi}`} aria-hidden="true">
            {rencana.filter((r) => r.halaman === indeks && r.nama).map(({ slot, nama: s }) => {
              const y = (v) => kotakHal.y0 + kotakHal.tinggi - v;
              return (
                <g key={slot}>
                  {s.tutup && <rect x={s.tutup.x - kotakHal.x0} y={y(s.tutup.y + s.tutup.h)} width={s.tutup.w} height={s.tutup.h} fill="#fff" />}
                  {s.baris.map((b, i) => (
                    <g key={i}>
                      <text x={b.x - kotakHal.x0} y={y(b.y)} fontSize={s.ukuran} textLength={b.w} lengthAdjust="spacingAndGlyphs">{b.teks}</text>
                      {b.garisBawah && <rect x={b.x - kotakHal.x0} y={y(b.y - s.ukuran * 0.16)} width={b.w} height={Math.max(0.5, s.ukuran * 0.07)} />}
                    </g>
                  ))}
                </g>
              );
            })}
          </svg>
        )}
        {siap && skala > 0 && rencana.filter((r) => r.halaman === indeks && r.kotak).map((r) => (
          <img
            key={r.slot}
            src={ttd[r.slot]?.gambar}
            alt=""
            draggable={false}
            tabIndex={0}
            role="button"
            aria-label={`Tanda tangan ${SLOT.find((s) => s.id === r.slot)?.label}. Geser dengan tombol panah.`}
            className={t.tumpuk}
            style={{
              left: (r.kotak.x - kotakHal.x0) * skala,
              top: (kotakHal.y0 + kotakHal.tinggi - r.kotak.y - r.kotak.h) * skala,
              width: r.kotak.w * skala,
              height: r.kotak.h * skala,
            }}
            onPointerDown={(e) => mulaiSeret(e, r.slot)}
            onPointerMove={gerak}
            onPointerUp={() => { seret.current = null; }}
            onPointerCancel={() => { seret.current = null; }}
            onKeyDown={(e) => tombol(e, r.slot)}
          />
        ))}
      </div>
      {berkas.status === 'perkiraan' && (
        <p className={t.peringatan}><WarningCircle size={15} weight="fill" aria-hidden="true" /> Kolom di PDF ini tidak terbaca. Letaknya dipinjam dari PDF lain, pastikan pas sebelum mengunduh.</p>
      )}
    </div>
  );
}
