import { useState } from "react";
import s from "./buku.module.css";
import { warnaSeri } from "./bukuAlat";
import { urlBerkas } from "./bukuData";

/**
 * Sampul buku: gambar sampul bila ada, selain itu sampul buatan dari warna seri. Dipakai katalog
 * publik dan Admin CMS > Katalog Buku (pratinjau langsung), jadi tampilannya selalu sama.
 * `urlGambar` menimpa sampul tersimpan, misalnya gambar yang baru dipilih admin dan belum diunggah.
 * Ukuran "bebas" mengikuti lebar wadahnya.
 */
export function Sampul({ buku, seri, ukuran = "sedang", urlGambar }) {
  const warna = warnaSeri(seri);
  const url = urlGambar || urlBerkas(buku.cover_path, buku.updated_at);
  const [gagal, setGagal] = useState(null);
  return (
    <div className={`${s.sampul} ${s[`sampul_${ukuran}`]} ${s[`warna_${warna}`]}`}>
      {url && gagal !== url ? (
        <img src={url} alt="" className={s.sampulGambar} loading="lazy" onError={() => setGagal(url)} />
      ) : (
        <>
          <span className={s.sampulPunggung} />
          <span className={s.sampulAtas}>
            <img src="/favicon-512.png" alt="" className={s.sampulLogo} />
            {buku.bagian ? <span>Bagian {buku.bagian}</span> : null}
          </span>
          <span className={s.sampulBawah}>
            {seri?.nama && <span className={s.sampulSeri}>{seri.nama}</span>}
            <span className={s.sampulJudul}>{buku.judul}</span>
          </span>
        </>
      )}
    </div>
  );
}
