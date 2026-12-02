import { useRef, useState } from "react";
import { Ikon } from "../komponen";
import { AdeganKantin, AdeganRumah, AdeganSesudah } from "./AdeganGim";
import { Penjaga } from "./GambarGim";
import { BUKTI_MIN, PENJAGA } from "./gimData";
import { kerumunanSesudah, penolongTuntas } from "./gimAturan";

/**
 * Misi Penolong, satu skenario dari SKENARIO (kantin untuk remaja, rumah untuk orang tua). Pemain
 * selalu jadi penolong: bukan korban, bukan pelaku. Langkahnya: catatan isi, kejadian tiga panel,
 * pilih langkah dengan dua syarat yang terlihat, suara korban dan pemulihan, lalu refleksi pribadi.
 * Pilihan tidak aman tetap tampil dan hanya dijelaskan, tidak menghanguskan apa pun. Tombol aksi
 * tiap langkah menempel di bawah layar supaya selalu terlihat tanpa menggulir.
 */
export default function GimPenolong({ skenario: sk, hadiah, onTutup, onSelesai, onLapor, guruBk }) {
  const [langkah, setLangkah] = useState("catatan");
  const [panel, setPanel] = useState(0);
  const [pilihan, setPilihan] = useState({});
  const [terakhir, setTerakhir] = useState(null);
  const [pesan, setPesan] = useState({ dari: "teduh", teks: sk.cekAman });
  const [refleksi, setRefleksi] = useState("");
  const panggung = useRef(null);

  /** Pilihan tidak aman: panggung bergoyang pendek, tanpa mengulang animasi tokoh. */
  function goyang() {
    panggung.current?.animate?.(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }],
      { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" },
    );
  }
  const tuntas = penolongTuntas(pilihan, sk.aturan);
  const rumah = sk.adegan === "rumah";
  const nPilih = Object.keys(pilihan).length;

  function pilih(l) {
    const baru = { ...pilihan, [l.id]: true };
    setPilihan(baru);
    setTerakhir(l);
    let teks = sk.akibat[l.id];
    if (penolongTuntas(baru, sk.aturan)) teks += rumah ? " Ibu sudah membantu Kirana dengan tepat." : " Kamu udah nolong Nia dengan aman.";
    else if (!sk.aturan.wajib.every((j) => baru[j])) teks += ` ${sk.petunjuk.kurangWajib}`;
    else teks += ` ${sk.petunjuk.kurangSalahSatu}`;
    setPesan({ dari: l.penjaga, teks });
  }

  const adegan = (p, t) =>
    rumah ? (
      <AdeganRumah pilihan={p} terakhir={t} contoh={t?.contoh} />
    ) : (
      <AdeganKantin pilihan={p} kerumunan={kerumunanSesudah(p)} terakhir={t} contoh={t?.contoh} />
    );

  const akhirKejadian = panel >= sk.kejadian.length - 1;

  return (
    <div className="gp-penolong" role="dialog" aria-modal="true" aria-label={sk.judul}>
      <header className="gp-kepala">
        <button type="button" className="gp-ikonb" onClick={onTutup} aria-label="Tutup Misi Penolong">
          <Ikon nama="tutup" size={20} />
        </button>
        <b className="gp-judul">{sk.judul}</b>
      </header>

      <div className="gp-gulir">
        {langkah === "catatan" && (
          <div className="gp-isi gp-tengah">
            <Penjaga id="teduh" tingkat={3} ukuran={80} label="Teduh" />
            <h2 className="gp-judulbesar">{rumah ? "Ibu jadi penolong pertama Kirana" : "Kamu jadi penolong"}</h2>
            <p className="gp-paragraf">{rumah ? "Bukan menghakimi, bukan memarahi. Pilih langkah yang membuat Kirana berani cerita lagi." : "Kamu nggak perlu jadi pahlawan. Pilih cara nolong yang aman."}</p>
            <p className="gp-catatanisi">{sk.catatanIsi}</p>
          </div>
        )}

        {langkah === "kejadian" && (
          <div className="gp-isi">
            <div className="gp-panggungadegan">{adegan({}, null)}</div>
            <div className="gp-titikbaris kiri" aria-label={`Bagian ${panel + 1} dari ${sk.kejadian.length}`}>
              {sk.kejadian.map((k, i) => (
                <i key={k} className={i === panel ? "on" : ""} />
              ))}
            </div>
            <p className="gp-proloteks kiri" key={panel}>
              {sk.kejadian[panel]}
            </p>
          </div>
        )}

        {langkah === "pilih" && (
          <div className="gp-isi">
            {/* Panggung menempel di atas saat daftar jurus digulir, jadi reaksi tiap jurus selalu terlihat. */}
            <div className="gp-panggunglekat">
            <div className="gp-panggungadegan" ref={panggung}>{adegan(pilihan, terakhir)}</div>
            <ul className="gp-syaratmisi" aria-label="Syarat misi">
              {sk.syarat.map((s) => {
                const beres = s.ids.some((id) => pilihan[id]);
                return (
                  <li key={s.label} className={beres ? "beres" : ""}>
                    <Ikon nama={beres ? "centang" : "jam"} size={16} />
                    {s.label}
                  </li>
                );
              })}
            </ul>
            <div className={`gp-pesan${pesan.peringatan ? " peringatan" : ""}`} aria-live="polite" key={pesan.teks}>
              <Penjaga id={pesan.dari} tingkat={3} ukuran={36} />
              <span className="gp-teks">
                <b>{PENJAGA[pesan.dari].nama}</b>
                <span>{pesan.teks}</span>
              </span>
            </div>
            </div>
            <div className="gp-judulbaris">
              <h3 className="gp-bagian">{sk.judulLangkah}</h3>
              <span className="gp-ket">{`${nPilih} dipilih`}</span>
            </div>
            <p className="gp-petunjukketuk">
              <Ikon nama="ceklis" size={16} />
              {sk.petunjukPilih}
            </p>
            <div className="gp-jurus">
              {sk.langkah.map((l) => {
                const on = Boolean(pilihan[l.id]);
                return (
                  <button key={l.id} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => pilih(l)}>
                    <Penjaga id={l.penjaga} tingkat={3} ukuran={32} />
                    <span className="gp-teks">
                      <b>{l.nama}</b>
                      <span>{l.contoh}</span>
                    </span>
                    <span className="gp-pakai" aria-hidden="true">
                      {on ? <Ikon nama="centang" size={16} /> : <Ikon nama="tambah" size={16} />}
                      {on ? "Dipakai" : "Pakai"}
                    </span>
                  </button>
                );
              })}
            </div>
            <h3 className="gp-bagian">Pilihan lain</h3>
            <div className="gp-jurus lain">
              {sk.tidakAman.map((p) => (
                <button key={p.id} type="button" onClick={() => {
                    setPesan({ dari: "teduh", teks: `${p.alasan} Coba langkah lain.`, peringatan: true });
                    goyang();
                  }}>
                  <span className="gp-teks">
                    <b>{p.label}</b>
                  </span>
                  <Ikon nama="info" size={16} />
                </button>
              ))}
            </div>
          </div>
        )}

        {langkah === "suara" && (
          <div className="gp-isi">
            <div className="gp-panggungadegan">
              <AdeganSesudah adegan={sk.adegan} />
            </div>
            <div className="gp-kutipan besar">
              <span className="gp-label">{sk.korban}</span>
              <q>{sk.suaraKorban}</q>
            </div>
            <div className="gp-kartuputih">
              <span className="gp-label">Belakangan</span>
              <p className="gp-paragraf kiri">{sk.pemulihan}</p>
            </div>
          </div>
        )}

        {langkah === "refleksi" && (
          <div className="gp-isi">
            <label className="gp-judulkartu" htmlFor="gp-refleksi">
              {sk.refleksi}
            </label>
            <textarea
              id="gp-refleksi"
              className="gp-input"
              rows={3}
              value={refleksi}
              onChange={(e) => setRefleksi(e.target.value)}
              placeholder={rumah ? "Hanya Ibu yang bisa membaca ini." : "Cuma kamu yang bisa baca."}
            />
          </div>
        )}

        <button type="button" className="gp-kalauterjadi" onClick={onLapor}>
          <Ikon nama="perisaiCentang" size={18} />
          {rumah ? `Kalau ini terjadi pada Kirana, kabari ${guruBk} lewat Lapor Aman` : `Kalau ini terjadi padamu, cerita ke ${guruBk} lewat Lapor Aman`}
        </button>
      </div>

      <footer className="gp-kaki">
        {langkah === "catatan" && (
          <div className="gp-duatombol">
            <button type="button" className="gp-tombol lembut" onClick={onTutup}>
              Lewati
            </button>
            <button type="button" className="gp-tombol" onClick={() => setLangkah("kejadian")}>
              Mulai adegan
            </button>
          </div>
        )}
        {langkah === "kejadian" && (
          <button type="button" className="gp-tombol" onClick={() => (akhirKejadian ? setLangkah("pilih") : setPanel(panel + 1))}>
            {akhirKejadian ? (rumah ? "Apa yang Ibu lakukan?" : "Kamu lihat ini. Terus?") : "Lanjut"}
          </button>
        )}
        {langkah === "pilih" && (
          <button type="button" className="gp-tombol" disabled={!tuntas} onClick={() => setLangkah("suara")}>
            {tuntas ? "Lihat hasilnya" : sk.tombolLanjut}
          </button>
        )}
        {langkah === "suara" && (
          <button type="button" className="gp-tombol" onClick={() => setLangkah("refleksi")}>
            Lanjut
          </button>
        )}
        {langkah === "refleksi" && (
          <button type="button" className="gp-tombol" disabled={refleksi.trim().length < BUKTI_MIN} onClick={onSelesai}>
            {`Selesai · ${hadiah}`}
          </button>
        )}
      </footer>
    </div>
  );
}
