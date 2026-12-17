// Komponen kecil yang dipakai bersama layar CMS nir.

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { CheckCircle, Info, UploadSimple, Warning, WarningCircle } from "@phosphor-icons/react";
import { Pilih } from "../katalogBuku/Pilih";
import c from "./nirCms.module.css";
import k from "../katalogBuku/katalog.module.css";

const IKON_NADA = { aman: CheckCircle, peringatan: Warning, bahaya: WarningCircle, ungu: Info, info: Info };

export function Kartu({ judul, sub, aksi, children, className = "" }) {
  return (
    <section className={`${c.kartu} ${className}`}>
      {(judul || aksi) && (
        <div className={c.kartuKepala}>
          <div className={c.isi}>
            {judul && <h2 className={c.kartuJudul}>{judul}</h2>}
            {sub && <p className={c.kartuSub}>{sub}</p>}
          </div>
          {aksi && <div className={c.baris}>{aksi}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pesan({ nada = "info", judul, children }) {
  const Ikon = IKON_NADA[nada] ?? Info;
  return (
    <div className={c.pesan} data-nada={nada} role={nada === "bahaya" ? "alert" : undefined}>
      <Ikon className={c.pesanIkon} size={18} weight="fill" aria-hidden="true" />
      <div className={c.isi}>
        {judul && <p className={c.tebal}>{judul}</p>}
        {children}
      </div>
    </div>
  );
}

export function Stat({ angka, label, nada }) {
  return (
    <div className={c.stat} data-nada={nada}>
      <div className={c.statAngka}>{angka}</div>
      <div className={c.statLabel}>{label}</div>
    </div>
  );
}

export function Chip({ nada, children }) {
  return <span className={c.chip} data-nada={nada}>{children}</span>;
}

const NADA_STATUS = { aktif: "aman", draf: "peringatan", arsip: undefined, terbit: "aman", menunggu_persetujuan: "peringatan", disetujui: "aman", ditolak: "bahaya", diganti: undefined };
const LABEL_STATUS = { aktif: "Aktif", draf: "Draf", arsip: "Arsip", terbit: "Terbit", menunggu_persetujuan: "Menunggu", disetujui: "Disetujui", ditolak: "Ditolak", diganti: "Diganti" };

export function ChipStatus({ status }) {
  return <Chip nada={NADA_STATUS[status]}>{LABEL_STATUS[status] ?? status}</Chip>;
}

export function Bidang({ label, bantu, children, id, judul }) {
  return (
    <div className={c.bidang} title={judul}>
      {label && <label className={c.label} htmlFor={id}>{label}</label>}
      {children}
      {bantu && <span className={c.bantu}>{bantu}</span>}
    </div>
  );
}

/** Isian teks satu baris atau beberapa baris. */
export function Isian({ label, bantu, nilai, onUbah, panjang = false, tipe = "text", ...lain }) {
  const id = useId();
  const Tag = panjang ? "textarea" : "input";
  return (
    <Bidang label={label} bantu={bantu} id={id}>
      <Tag id={id} className={c.isian} type={panjang ? undefined : tipe} value={nilai ?? ""} onChange={(e) => onUbah(e.target.value)} {...lain} />
    </Bidang>
  );
}

/**
 * Dropdown memakai komponen Pilih katalogBuku (bukan select bawaan).
 * judul: teks lengkap untuk tooltip, dipakai bila label pilihan bisa terpotong.
 */
export function PilihBidang({ label, bantu, nilai, pilihan, onUbah, judul }) {
  const id = useId();
  return (
    <Bidang label={label} bantu={bantu} id={id} judul={judul}>
      <Pilih id={id} nilai={nilai} pilihan={pilihan} onUbah={onUbah} label={label} />
    </Bidang>
  );
}

/** Kotak unggah berkas (klik atau seret). */
export function Unggah({ judul, keterangan, terima, onBerkas, jamak = false }) {
  const masukan = useRef(null);
  const ambil = (daftar) => {
    const berkas = [...(daftar ?? [])];
    if (berkas.length) onBerkas(jamak ? berkas : berkas[0]);
  };
  return (
    <label
      className={c.unggah}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); ambil(e.dataTransfer.files); }}
    >
      <UploadSimple size={22} weight="bold" aria-hidden="true" color="var(--purple-600)" />
      <span className={c.isi}>
        <span className={c.tebal}>{judul}</span>
        {keterangan && <span className={`${c.bantu}`} style={{ display: "block" }}>{keterangan}</span>}
      </span>
      <input
        ref={masukan}
        type="file"
        accept={terima}
        multiple={jamak}
        onChange={(e) => { ambil(e.target.files); e.target.value = ""; }}
      />
    </label>
  );
}

export function Centang({ label, nilai, onUbah, disabled }) {
  return (
    <label className={c.centang}>
      <input type="checkbox" checked={!!nilai} onChange={(e) => onUbah(e.target.checked)} disabled={disabled} />
      <span>{label}</span>
    </label>
  );
}

/**
 * Pilihan gelar nama kepala sekolah dan wali kelas: dua tombol bergeser (radio), dengan contoh
 * nama supaya admin melihat akibatnya sebelum memilih.
 */
export function PilihanGelar({ tanpaGelar, onUbah, catatan }) {
  const pilihan = [
    { nilai: false, label: "Tampilkan gelar", contoh: "Ratna Fiktif, S.Pd." },
    { nilai: true, label: "Hapus gelar", contoh: "Ratna Fiktif" },
  ];
  return (
    <div className={c.gelar}>
      <div>
        <p className={c.label} id="nir-pilihan-gelar">Gelar di nama</p>
        <p className={`${c.kecil} ${c.redup}`}>{catatan ?? "Berlaku untuk kepala sekolah dan wali kelas di rapor web dan PDF."}</p>
      </div>
      <div className={c.gelarPilihan} role="radiogroup" aria-labelledby="nir-pilihan-gelar">
        {pilihan.map((p) => (
          <button key={p.label} type="button" role="radio" aria-checked={tanpaGelar === p.nilai} className={c.gelarTombol}
            data-aktif={tanpaGelar === p.nilai || undefined} onClick={() => tanpaGelar !== p.nilai && onUbah(p.nilai)}>
            <span>{p.label}</span>
            <span className={c.gelarContoh}>{p.contoh}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Kosong({ children }) {
  return <div className={c.kosong}>{children}</div>;
}

/** Daftar isu {kode, pesan} dari mesin. */
export function DaftarIsu({ isu, batas = 12 }) {
  if (!isu?.length) return null;
  return (
    <ul>
      {isu.slice(0, batas).map((x, i) => <li key={`${x.kode}-${i}`}>{x.pesan ?? x.teks ?? x.kode}</li>)}
      {isu.length > batas && <li>dan {isu.length - batas} lainnya</li>}
    </ul>
  );
}

/**
 * Dialog cadangan saat clipboard ditolak: teks tampil di isian baca-saja yang langsung terpilih,
 * jadi admin cukup menekan Ctrl+C (atau tahan lalu Salin di ponsel). Lewat portal supaya posisi
 * fixed tidak ikut transform induk; kelas lapisan katalogBuku membawa variabel --kb-*.
 */
export function DialogSalinManual({ isi, onTutup }) {
  const isian = useRef(null);
  const idJudul = useId();
  useEffect(() => {
    if (!isi) return undefined;
    const kembali = document.activeElement;
    isian.current?.focus();
    isian.current?.select();
    const tombol = (e) => { if (e.key === "Escape") { e.preventDefault(); onTutup(); } };
    document.addEventListener("keydown", tombol);
    return () => { document.removeEventListener("keydown", tombol); kembali?.focus?.(); };
  }, [isi, onTutup]);
  if (!isi) return null;
  return createPortal(
    <div className={k.lapisan} onPointerDown={(e) => { if (e.target === e.currentTarget) onTutup(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby={idJudul} className={k.dialog}>
        <h2 id={idJudul} className={k.dialogJudul}>{isi.judul}</h2>
        <div className={k.dialogIsi}><p>Browser menolak menyalin otomatis. Teks di bawah sudah terpilih; tekan Ctrl+C, atau tahan lalu pilih Salin di ponsel.</p></div>
        <input ref={isian} className={c.isian} readOnly value={isi.teks} aria-label={isi.judul} onFocus={(e) => e.target.select()} onClick={(e) => e.target.select()} style={{ marginTop: 8 }} />
        <div className={c.baris} style={{ marginTop: 18, justifyContent: "flex-end" }}>
          <button type="button" className={c.tombolUtama} onClick={onTutup}>Tutup</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
