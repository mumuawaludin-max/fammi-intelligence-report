// Dashboard wali kelas modul nir (arsitektur 9.4), responsif penuh: tabel di laptop, daftar kartu
// di ponsel dan tablet. Semua label dari salinan template periode; angka ringkasan dari kolom
// ringkasan kelas; badge dan warna bar dari data siswa (tidak dihitung ulang).

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Ikon from "../bersama/Ikon.jsx";
import { BarPersen, IkonKotak, KeadaanPesan, Kerangka, Lencana, Pemilih, Tombol } from "../bersama/Ui.jsx";
import tokens from "../nirTokens.module.css";
import { logoAman, tautanRapor } from "../bersama/tautan.js";
import { daftarWaliKelas, teksWaliKelas, waliKelasUtama } from "../lib/teks.js";
import { varNir } from "../bersama/warna.js";
import { formatPersen } from "../lib/tampil.js";
import { useNirWalas } from "./useNirWalas.js";
import { PDF_TERSEDIA, unduhCetakKelas, unduhPdfSiswa, unduhZipKelas } from "./pdfAksi.js";
import { LABEL_LENCANA, bolehBagikan, bolehPdf, lencanaSiswa, potongHalaman, saringSiswa, teksAlasanTahan, warnaNilai } from "./walasAlat.js";
import ModalWhatsApp from "./ModalWhatsApp.jsx";
import DialogTautan from "./DialogTautan.jsx";
import DialogTtd from "./DialogTtd.jsx";
import DialogNama from "./DialogNama.jsx";
import css from "./walas.module.css";

const PESAN_PDF_BELUM = "Pembuat PDF belum tersedia di versi ini.";

function useToast() {
  const [teks, setTeks] = useState("");
  const waktu = useRef(null);
  const tampil = useCallback((t) => {
    setTeks(t);
    clearTimeout(waktu.current);
    waktu.current = setTimeout(() => setTeks(""), 3200);
  }, []);
  useEffect(() => () => clearTimeout(waktu.current), []);
  return [teks, tampil];
}

async function salinTeks(teks) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(teks);
    return;
  }
  const t = document.createElement("textarea");
  t.value = teks;
  t.setAttribute("readonly", "");
  t.style.position = "fixed";
  t.style.opacity = "0";
  document.body.appendChild(t);
  t.select();
  document.execCommand("copy");
  t.remove();
}

export function Kepala({ periode, nama, peranLabel = "Wali Kelas", onKeluar, onTtd, onNama }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef(null);
  const logo = logoAman(periode?.identitas?.logo_url);
  const [logoGagal, setLogoGagal] = useState(false);

  useEffect(() => {
    if (!buka) return undefined;
    const tutup = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setBuka(false);
    };
    document.addEventListener("pointerdown", tutup);
    document.addEventListener("keydown", tutup);
    return () => {
      document.removeEventListener("pointerdown", tutup);
      document.removeEventListener("keydown", tutup);
    };
  }, [buka]);

  return (
    <div className={`${css.kotak} ${css.merek}`} ref={ref}>
      <button type="button" className={css.tombolMenu} aria-expanded={buka} aria-haspopup="true" onClick={() => setBuka((b) => !b)}>
        <Ikon nama="menu" ukuran={22} judul="Menu" />
      </button>
      {logo && !logoGagal ? (
        <img className={css.logo} src={logo} alt="" referrerPolicy="no-referrer" onError={() => setLogoGagal(true)} />
      ) : (
        <Ikon nama="school" ukuran={22} warna={varNir("ungu")} />
      )}
      <span className={css.sekolah}>{periode?.identitas?.sekolah_nama ?? ""}</span>
      {buka && (
        <div className={css.menu} role="menu">
          <span className={css.menuNama}>{nama ?? ""}</span>
          <span className={css.menuKet}>{peranLabel}</span>
          {onNama && (
            <Tombol gaya="garis" ikon="edit" role="menuitem" onClick={() => { setBuka(false); onNama(); }}>Ubah Nama</Tombol>
          )}
          {onTtd && (
            <Tombol gaya="garis" ikon="draw" role="menuitem" onClick={() => { setBuka(false); onTtd(); }}>Tanda Tangan Digital</Tombol>
          )}
          {onKeluar && (
            <Tombol gaya="garis" ikon="arrow_back" role="menuitem" onClick={onKeluar}>Keluar</Tombol>
          )}
        </div>
      )}
    </div>
  );
}

// Dua versi Download All (permintaan pemilik produk 2026-12-17): cetak untuk dicetak sekolah,
// kirim untuk dibagikan ke tiap orang tua.
const PILIHAN_UNDUH = [
  { id: "cetak", ikon: "print", judul: "Versi Cetak", ket: "1 PDF berisi semua siswa, siap dicetak" },
  { id: "kirim", ikon: "send", judul: "Versi Kirim ke Orang Tua", ket: "1 PDF per siswa, dalam satu ZIP" },
];

function UnduhSemua({ disabled, title, kemajuan, onPilih }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef(null);
  const opsi = useRef([]);

  useEffect(() => {
    if (!buka) return undefined;
    opsi.current[0]?.focus();
    const tutup = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setBuka(false);
    };
    document.addEventListener("pointerdown", tutup);
    document.addEventListener("keydown", tutup);
    return () => {
      document.removeEventListener("pointerdown", tutup);
      document.removeEventListener("keydown", tutup);
    };
  }, [buka]);

  const geser = (e, i) => {
    const n = PILIHAN_UNDUH.length;
    const ke = e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (ke === null) return;
    e.preventDefault();
    opsi.current[ke]?.focus();
  };

  return (
    <div className={css.unduhSemuaWadah} ref={ref}>
      <Tombol gaya="isi" ikon="download" className={css.unduhSemua} aria-haspopup="menu" aria-expanded={buka}
        onClick={() => setBuka((b) => !b)} disabled={disabled} title={title}>
        {kemajuan ? (
          <span className={css.kemajuan}>{kemajuan.selesai}/{kemajuan.total}</span>
        ) : (
          <>
            <span>Download All</span>
            <Ikon nama="expand_more" ukuran={20} />
          </>
        )}
      </Tombol>
      {buka && (
        <div className={css.menuUnduh} role="menu" aria-label="Pilih versi Download All">
          {PILIHAN_UNDUH.map((p, i) => (
            <button key={p.id} ref={(el) => { opsi.current[i] = el; }} type="button" role="menuitem" className={css.menuUnduhOpsi}
              onKeyDown={(e) => geser(e, i)} onClick={() => { setBuka(false); onPilih(p.id); }}>
              <IkonKotak nama={p.ikon} nada="lembut" />
              <span className={css.menuUnduhTeks}>
                <span className={css.menuUnduhJudul}>{p.judul}</span>
                <span className={css.menuUnduhKet}>{p.ket}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ ikon, label, nilai }) {
  return (
    <div className={css.stat}>
      <IkonKotak nama={ikon} nada="lembut" />
      <div>
        <dt>{label}</dt>
        <dd>{nilai}</dd>
      </div>
    </div>
  );
}

function SelNilai({ s, l, aturan }) {
  const persen = s.data?.nilai_akhir_persen;
  const ada = typeof persen === "number";
  const warna = warnaNilai(s.data);
  return (
    <div>
      <span className={css.nilaiTeks} style={{ color: ada ? varNir(warna === "hijau" ? "hijau-tua" : "merah") : varNir("tinta-2") }}>
        {ada
          ? `${l.pencapaian_dashboard ?? "Pencapaian"} ${formatPersen(persen, aturan.pembulatan)}`
          : l.nilai_belum_dinilai ?? "Belum Dinilai"}
      </span>
      <div className={css.nilaiBar}>
        <BarPersen persen={ada ? persen : null} warna={varNir(warna)} tebal="tipis" />
      </div>
    </div>
  );
}

function SelLencana({ s, l }) {
  const daftar = lencanaSiswa(s.data);
  // Pengisi sel kosong hanya untuk tabel; di tata letak kartu sel ini disembunyikan (kKetKosong).
  if (!daftar.length) return <span className={css.catatanBaris}>–</span>;
  return (
    <div className={css.ket}>
      {daftar.map((k) => (
        <Lencana key={k} jenis={k}>{l[LABEL_LENCANA[k]] ?? k}</Lencana>
      ))}
    </div>
  );
}

function SelAksi({ s, l, sibuk, onWa, onTautan, onSalin, onPdf }) {
  const idAlasan = useId();
  if (!bolehBagikan(s)) {
    return <span className={css.catatanBaris}>Tautan dipegang wali kelas periode terbaru.</span>;
  }
  // Nama aksesibel memuat nama siswa supaya tombol yang berulang tiap baris bisa dibedakan pembaca
  // layar; teks yang terlihat tetap ada di awal nama (WCAG 2.5.3).
  const teksTahan = l.pdf_ditahan ?? "PDF Ditahan";
  // Alasan penahanan tampil sebagai teks, bukan tooltip: layar sentuh tidak punya hover dan tombol
  // disabled tidak bisa difokus, jadi title saja tidak pernah terbaca di ponsel.
  const alasan = s.pdf_ditahan ? teksAlasanTahan(s.alasan_tahan, l) : null;
  return (
    <div className={css.aksiKolom}>
      <div className={css.aksi}>
        <Tombol gaya="garis" ikon="chat" onClick={() => onWa(s)} aria-label={`Kirim via WhatsApp, rapor ${s.nama}`}>Kirim via WhatsApp</Tombol>
        <Tombol ikon="link" ikonSaja onClick={() => onSalin(s)} title="Salin tautan rapor">Salin tautan rapor {s.nama}</Tombol>
        <Tombol ikon="info" ikonSaja onClick={() => onTautan(s)} title="Kelola tautan">Kelola tautan rapor {s.nama}</Tombol>
        {s.pdf_ditahan ? (
          <Tombol gaya="tahan" ikon="block" disabled aria-label={`${teksTahan}, rapor ${s.nama}`} aria-describedby={alasan ? idAlasan : undefined}>{teksTahan}</Tombol>
        ) : (
          <Tombol gaya="isi" ikon="download" onClick={() => onPdf(s)} disabled={sibuk || !bolehPdf(s)} title={PDF_TERSEDIA ? undefined : PESAN_PDF_BELUM} aria-label={`Unduh PDF rapor ${s.nama}`}>
            PDF
          </Tombol>
        )}
      </div>
      {alasan && <p id={idAlasan} className={css.alasanTahan}>{alasan}</p>}
    </div>
  );
}

/**
 * @param {{ klien: object, session: object, onKeluar?: () => void }} props
 */
export default function DashboardWalas({ klien, session, onKeluar }) {
  const [pilihan, setPilihan] = useState({ periodeId: null, kelasId: null });
  const d = useNirWalas(klien, session, pilihan);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [wa, setWa] = useState(null);
  const [tautan, setTautan] = useState(null);
  const [bukaTtd, setBukaTtd] = useState(false);
  const [bukaNama, setBukaNama] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [kemajuan, setKemajuan] = useState(null);
  const [toast, tampilToast] = useToast();

  const p = d.periodeObj;
  const tt = p?.template ?? {};
  const l = tt.tampilan?.label ?? {};
  const aturan = { pembulatan: tt.aturan?.pembulatan ?? {}, per: tt.aturan?.per_halaman_dashboard };
  const ringkasan = d.kelasObj?.ringkasan ?? {};

  // Nama akun ini sebagai wali kelas: nama pertama di kolom wali kelas kelas terpilih.
  const namaSaya = waliKelasUtama(d.kelasObj?.wali_kelas_nama) || session?.nama || "";

  const tersaring = useMemo(() => saringSiswa(d.siswa, cari), [d.siswa, cari]);
  const potong = potongHalaman(tersaring, halaman, aturan.per ?? tersaring.length);

  const gantiPeriode = (id) => {
    setPilihan({ periodeId: id, kelasId: null });
    setHalaman(1);
  };
  const gantiKelas = (id) => {
    setPilihan((x) => ({ ...x, kelasId: id }));
    setHalaman(1);
  };

  const salin = async (s) => {
    try {
      await salinTeks(tautanRapor(s.token));
      tampilToast(`Tautan rapor ${s.nama} tersalin.`);
    } catch {
      tampilToast("Tautan belum tersalin. Salin lewat tombol Kelola tautan.");
    }
  };

  const pdf = async (s) => {
    if (!PDF_TERSEDIA) {
      tampilToast(PESAN_PDF_BELUM);
      return;
    }
    setSibuk(true);
    try {
      const h = await unduhPdfSiswa({ periode: p, kelas: d.kelasObj, siswa: s, tindakLanjut: d.tindakLanjut, ttd: d.ttd.gambar, ttdKepsek: d.ttdKepsek });
      if (!h?.ok) tampilToast(h?.kode === "pdf_ditahan" ? "PDF siswa ini ditahan admin." : "Siswa ini belum punya tautan rapor.");
      else if (h.luber?.length) tampilToast("PDF terunduh, tetapi sebagian teks terpotong. Laporkan ke admin.");
    } catch {
      tampilToast("PDF belum bisa dibuat. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  };

  const unduhSemua = async (versi) => {
    if (!PDF_TERSEDIA) {
      tampilToast(PESAN_PDF_BELUM);
      return;
    }
    const cetak = versi === "cetak";
    setSibuk(true);
    try {
      const h = await (cetak ? unduhCetakKelas : unduhZipKelas)(
        { periode: p, kelas: d.kelasObj, siswa: d.siswa, tindakLanjut: d.tindakLanjut, ttd: d.ttd.gambar, ttdKepsek: d.ttdKepsek },
        (k) => setKemajuan({ selesai: k.selesai, total: k.total }),
      );
      if (h?.ok) {
        const lewat = h.dilewati?.length ? ` ${h.dilewati.length} siswa dilewati (PDF ditahan atau tanpa tautan).` : "";
        tampilToast(cetak ? `${h.jumlah} siswa terunduh dalam satu PDF siap cetak.${lewat}` : `${h.jumlah} PDF terunduh dalam satu ZIP.${lewat}`);
      } else tampilToast("Tidak ada PDF yang bisa diunduh.");
    } catch {
      tampilToast(cetak ? "PDF cetak belum bisa dibuat. Coba lagi." : "ZIP belum bisa dibuat. Coba lagi.");
    } finally {
      setSibuk(false);
      setKemajuan(null);
    }
  };

  const isiUtama = () => {
    if (d.status === "galat") {
      return (
        <KeadaanPesan ikon="error" nada="merah" judul="Data Belum Bisa Dimuat" peran="alert"
          aksi={<Tombol gaya="garis" onClick={d.muatUlang}>Coba Lagi</Tombol>}>
          Periksa koneksi lalu coba lagi.
        </KeadaanPesan>
      );
    }
    if (d.status === "kosong") {
      return (
        <KeadaanPesan ikon="info" judul="Belum Ada Rapor">
          Belum ada periode rapor yang terbit untuk kelas Anda.
        </KeadaanPesan>
      );
    }
    return null;
  };

  const pesanKhusus = isiUtama();
  const memuat = d.status === "memuat" || d.status === "memuat_siswa";

  return (
    <div className={`${tokens.scope} ${css.halaman}`}>
      <main className={css.bungkus}>
        <div className={css.atas}>
          <Kepala periode={p} nama={namaSaya} onKeluar={onKeluar} onTtd={() => setBukaTtd(true)} onNama={() => setBukaNama(true)} />
          {d.periode.length > 0 && (
            <div className={css.pemilihGrup}>
              <div className={css.kotak}>
                <Pemilih
                  id="nir-periode"
                  judul="Periode"
                  ikon="description"
                  nilai={d.periodeAktif ?? ""}
                  onGanti={gantiPeriode}
                  pilihan={d.periode.map((x) => ({ nilai: x.id, label: x.label }))}
                />
              </div>
              {d.kelas.length > 0 && (
                <div className={css.kotak}>
                  <Pemilih
                    id="nir-kelas"
                    judul="Kelas"
                    ikon="groups"
                    nilai={d.kelasAktif ?? ""}
                    onGanti={gantiKelas}
                    pilihan={d.kelas.map((k) => ({ nilai: k.id, label: k.label }))}
                    keterangan={d.kelasObj?.wali_kelas_nama ? `${l.ttd_wali_kelas ?? "Wali Kelas"}: ${teksWaliKelas(d.kelasObj.wali_kelas_nama)}` : undefined}
                  />
                  <button type="button" className={css.ubahNama} onClick={() => setBukaNama(true)} aria-haspopup="dialog" title="Ubah nama wali kelas">
                    <Ikon nama="edit" ukuran={18} judul="Ubah nama wali kelas" />
                  </button>
                </div>
              )}
              <button type="button" className={`${css.kotak} ${css.ttdKotak}`} onClick={() => setBukaTtd(true)} aria-haspopup="dialog">
                {d.ttd.gambar ? (
                  <span className={css.ttdMini}><img src={d.ttd.gambar} alt="" /></span>
                ) : (
                  <IkonKotak nama="draw" nada="lembut" />
                )}
                <span className={css.ttdKotakTeks}>
                  <span className={css.ttdKotakJudul}>Tanda Tangan</span>
                  <span className={css.ttdKotakStatus} data-ada={d.ttd.gambar ? "ya" : undefined}>
                    {d.ttd.status === "memuat" ? "Memuat…" : d.ttd.gambar ? "Tercetak di PDF" : "Belum ada, unggah"}
                  </span>
                </span>
              </button>
            </div>
          )}
        </div>

        {pesanKhusus ?? (
          <section className={css.panel} aria-labelledby="nir-judul-daftar">
            <div className={css.panelKepala}>
              <h1 id="nir-judul-daftar" className={css.panelJudul}>
                <IkonKotak nama="ballot" nada="ungu" />
                Daftar Siswa
              </h1>
              <div className={css.alat}>
                <label className={css.cari}>
                  <Ikon nama="search" ukuran={20} />
                  <input
                    type="search"
                    placeholder="Cari nama siswa"
                    aria-label="Cari nama siswa"
                    value={cari}
                    onChange={(e) => {
                      setCari(e.target.value);
                      setHalaman(1);
                    }}
                  />
                  {cari && (
                    <button type="button" className={css.hapusCari} onClick={() => { setCari(""); setHalaman(1); }}>
                      <Ikon nama="close" ukuran={18} judul="Hapus pencarian" />
                    </button>
                  )}
                </label>
                <Tombol ikon="arrow_back" ikonSaja disabled={potong.awal} onClick={() => setHalaman(potong.halaman - 1)}>Halaman sebelumnya</Tombol>
                <Tombol ikon="arrow_forward" ikonSaja disabled={potong.akhir} onClick={() => setHalaman(potong.halaman + 1)}>Halaman berikutnya</Tombol>
                <UnduhSemua onPilih={unduhSemua} disabled={sibuk || memuat || d.jumlahPdf === 0} kemajuan={kemajuan}
                  title={PDF_TERSEDIA ? `${d.jumlahPdf} PDF` : PESAN_PDF_BELUM} />
              </div>
            </div>

            <dl className={css.statistik}>
              <Stat ikon="groups" label={l.total_siswa ?? "Total Siswa"} nilai={memuat ? "…" : ringkasan.total_siswa ?? "–"} />
              <Stat
                ikon="fact_check"
                label={l.rata_rata ?? "Rata-Rata Nilai"}
                nilai={memuat ? "…" : typeof ringkasan.rata_rata_persen === "number"
                  ? formatPersen(ringkasan.rata_rata_persen, aturan.pembulatan, aturan.pembulatan.desimal_rata_kelas ?? 2)
                  : "–"}
              />
              <Stat ikon="bookmark" label="Halaman" nilai={`${potong.halaman} dari ${potong.totalHalaman}`} />
              <Stat ikon="person" label="Menampilkan" nilai={`${potong.isi.length} dari ${tersaring.length} Siswa`} />
            </dl>

            <div className={css.tabel} role="table" aria-label="Daftar siswa" aria-busy={memuat || undefined}>
              <div className={`${css.baris} ${css.barisKepala}`} role="row">
                <span role="columnheader">No</span>
                <span role="columnheader">Nama</span>
                <span role="columnheader">Nilai</span>
                <span role="columnheader">Keterangan</span>
                <span role="columnheader">Aksi</span>
              </div>
              {memuat && (
                <div className={css.kerangkaBaris}>
                  <Kerangka tinggi={40} />
                  <Kerangka tinggi={40} />
                  <Kerangka tinggi={40} />
                </div>
              )}
              {!memuat && potong.isi.length === 0 && (
                <div className={css.kosong} role="row">
                  <span role="cell">{cari ? `Tidak ada siswa bernama "${cari}".` : "Belum ada siswa di kelas ini."}</span>
                </div>
              )}
              {!memuat && potong.isi.map((s) => (
                <div key={s.murid_id} className={css.baris} role="row">
                  <span className={css.kNo} role="cell">{s.no}</span>
                  <span className={css.kNama} role="cell">
                    <span className={css.nama}>
                      <Ikon nama="person" ukuran={18} warna={varNir("ungu")} />
                      <span className={css.namaTeks}>{s.nama}</span>
                    </span>
                  </span>
                  <span className={css.kNilai} role="cell"><SelNilai s={s} l={l} aturan={aturan} /></span>
                  <span className={`${css.kKet} ${lencanaSiswa(s.data).length ? "" : css.kKetKosong}`} role="cell"><SelLencana s={s} l={l} /></span>
                  <span className={css.kAksi} role="cell">
                    <SelAksi s={s} l={l} sibuk={sibuk} onWa={setWa} onTautan={setTautan} onSalin={salin} onPdf={pdf} />
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {wa && (
        <ModalWhatsApp
          siswa={wa}
          templateWa={d.templateWa}
          wajib={tt.placeholder_wa_wajib}
          onSimpan={d.simpanTemplateWa}
          onTutup={() => setWa(null)}
          onToast={tampilToast}
        />
      )}
      {tautan && (
        <DialogTautan
          siswa={d.siswa.find((x) => x.murid_id === tautan.murid_id) ?? tautan}
          onSalin={salin}
          onGanti={d.gantiToken}
          onTutup={() => setTautan(null)}
          onToast={tampilToast}
        />
      )}
      {bukaTtd && (
        <DialogTtd
          ttd={d.ttd}
          label={l.ttd_wali_kelas ?? "Wali Kelas"}
          nama={namaSaya}
          duaWaliKelas={daftarWaliKelas(d.kelasObj?.wali_kelas_nama).length > 1}
          onSimpan={d.simpanTtd}
          onHapus={d.hapusTtd}
          onTutup={() => setBukaTtd(false)}
          onToast={tampilToast}
        />
      )}
      {bukaNama && (
        <DialogNama
          namaAwal={namaSaya}
          label={`Nama ${l.ttd_wali_kelas ?? "Wali Kelas"}`}
          keterangan={daftarWaliKelas(d.kelasObj?.wali_kelas_nama).length > 1
            ? "Tercetak di kolom wali kelas pertama pada rapor web dan PDF semua kelas Anda. Nama wali kelas kedua tidak berubah."
            : "Tercetak di kolom wali kelas pada rapor web dan PDF semua kelas Anda."}
          onSimpan={d.ubahNama}
          onTutup={() => setBukaNama(false)}
          onToast={tampilToast}
        />
      )}
      <div className={css.toast} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
