import { useEffect, useMemo, useState } from 'react';
import { ArrowsClockwise, CircleNotch, FilePdf, ImageSquare, UploadSimple, X } from '@phosphor-icons/react';
import c from './katalog.module.css';
import { namaBerkas, ukuranMb } from './alat';

/**
 * Kotak unggah seret-lepas, pengganti tombol "Choose File" bawaan browser.
 * Seluruh kotak adalah <label> untuk input berkas yang tersembunyi secara visual, jadi klik dan
 * keyboard (Tab lalu Enter/Spasi) tetap membuka pemilih berkas bawaan.
 */
export function KotakBerkas({ id, jenis, berkas, pathSekarang, urlSekarang, onPilih, onBatal, membaca, disabled }) {
  const [diatas, setDiatas] = useState(false);
  const pdf = jenis === 'pdf';
  const Ikon = pdf ? FilePdf : ImageSquare;
  const urlBaru = useMemo(() => (berkas && !pdf ? URL.createObjectURL(berkas) : null), [berkas, pdf]);
  useEffect(() => () => { if (urlBaru) URL.revokeObjectURL(urlBaru); }, [urlBaru]);
  const gambar = urlBaru || (!pdf ? urlSekarang : null);

  function lepas(e) {
    e.preventDefault();
    setDiatas(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onPilih(file);
  }

  let judul; let ket;
  if (membaca) { judul = 'Membaca PDF…'; ket = 'Menghitung jumlah halaman'; }
  else if (berkas) { judul = berkas.name; ket = `${ukuranMb(berkas.size)} · diunggah saat disimpan`; }
  else if (pathSekarang) { judul = namaBerkas(pathSekarang); ket = 'Tersimpan. Seret berkas baru untuk mengganti.'; }
  else { judul = pdf ? 'Seret PDF ke sini' : 'Seret gambar sampul ke sini'; ket = pdf ? 'atau klik untuk memilih · maks. 100 MB' : 'PNG, JPG, atau WebP · rasio A5 · maks. 5 MB'; }

  return (
    <div className={c.kotakBerkas} data-diatas={diatas || undefined} data-terisi={(berkas || pathSekarang) ? true : undefined} data-mati={disabled || undefined}>
      <input
        id={id}
        type="file"
        className={c.sr}
        accept={pdf ? 'application/pdf' : 'image/png,image/jpeg,image/webp'}
        disabled={disabled}
        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) onPilih(file); }}
      />
      <label
        htmlFor={id}
        className={c.kotakBerkasIsi}
        onDragEnter={(e) => { e.preventDefault(); if (!disabled) setDiatas(true); }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDiatas(false); }}
        onDrop={lepas}
      >
        {gambar ? (
          <img src={gambar} alt="" className={c.kotakBerkasGambar} />
        ) : (
          <span className={c.kotakBerkasIkon} data-jenis={jenis}>
            {membaca ? <CircleNotch size={22} className={c.putar} aria-hidden="true" /> : <Ikon size={22} weight="duotone" aria-hidden="true" />}
          </span>
        )}
        <span className={c.kotakBerkasTeks}>
          <span className={c.kotakBerkasJudul}>{judul}</span>
          <span className={c.kotakBerkasKet}>{ket}</span>
        </span>
        <span className={c.kotakBerkasAksi} aria-hidden="true">
          {berkas || pathSekarang ? <ArrowsClockwise size={16} weight="bold" /> : <UploadSimple size={16} weight="bold" />}
        </span>
      </label>
      {berkas && !disabled && (
        <button type="button" className={c.kotakBerkasBatal} onClick={onBatal} aria-label={`Batalkan ${pdf ? 'PDF' : 'sampul'} yang dipilih`}>
          <X size={14} weight="bold" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
