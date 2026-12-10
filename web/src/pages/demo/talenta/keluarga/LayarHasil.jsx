import { useState } from "react";
import {
  ArrowRight, ArrowsClockwise, ChartPolar, ChatsCircle, CheckCircle, Compass, Eye, Handshake, Lightbulb, Lock, Brain, Target,
  UserCircle,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { ArahPil, JudulKartu, Kosong } from "../komponen";
import { Dumbel, DuaPeriode, Radar } from "../grafik";
import { ARAH, BIG_FIVE, SUMBU_ARAH, cariArah } from "../data/instrumen.js";
import { labelArah } from "../data/hasilContoh.js";
import { cariMisi } from "../data/misi.js";
import {
  akses, anakAktif, formatTanggal, hariMenujuUlang, hasilUntuk, ortuAktif, putaranSelesai, ulangTersedia,
} from "../keadaan.js";

const WARNA_ANAK = "var(--tl-seri-anak)";
const WARNA_ORTU = "var(--tl-seri-ortu)";

function LegendaSumber({ adaAnak }) {
  return (
    <div className="legenda">
      {adaAnak && <span><i className="bulat" style={{ "--warna": WARNA_ANAK }} />Jawaban Anak</span>}
      <span><i className="bulat" style={{ "--warna": WARNA_ORTU }} />Pengamatan Ortu</span>
    </div>
  );
}

function seriHasil(hasil) {
  const seri = [];
  if (hasil.ortu) seri.push({ id: "ortu", label: "Pengamatan Ortu", nilai: hasil.ortu, warna: WARNA_ORTU });
  if (hasil.anak) seri.push({ id: "anak", label: "Jawaban Anak", nilai: hasil.anak, warna: WARNA_ANAK });
  return seri;
}

function KartuMisi({ misi, children }) {
  return (
    <div className="kartu pad kolom rapat p-misi">
      <div className="baris atas">
        <span className="ubin ungu" aria-hidden="true"><Target size={20} weight="fill" /></span>
        <div className="isi-sisa">
          <p className="tebal">{misi.judul}</p>
          <p className="kecil redup">Fokus: {misi.fokus}</p>
        </div>
      </div>
      <p className="kecil">{misi.ringkas}</p>
      <div className="baris bungkus rapat">
        {misi.arah.map((a) => <ArahPil key={a} id={a} />)}
      </div>
      {children}
    </div>
  );
}

/** Hasil Screening: cuplikan untuk tamu, hasil lengkap sesuai paket, dan riwayat tiap putaran. */
export function HasilScreening() {
  const { k, peran, buka } = useTalenta();
  const anak = anakAktif(k);
  const selesai = putaranSelesai(k);
  const [pilihKe, setPilihKe] = useState(null);
  const [sumberUbah, setSumberUbah] = useState("anak");

  if (!selesai.length) {
    return (
      <div className="kolom longgar">
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Hasil Screening</h1>
        <Kosong ikon={ChartPolar} judul="Hasil belum tersedia" teks="Terbuka sesudah semua form dikirim.">
          <button type="button" className="tb utama" onClick={() => buka("screening")}>Buka Screening</button>
        </Kosong>
      </div>
    );
  }

  const p = selesai.find((x) => x.ke === pilihKe) || selesai[selesai.length - 1];
  const hasil = hasilUntuk(k, p.ke);
  const label = labelArah(hasil);
  const tingkat = akses(k);
  const utama = hasil.arahUtama.anak || hasil.arahUtama.ortu;
  const sisa = hariMenujuUlang(k);

  const kepala = (
    <div>
      <p className="mata">{tingkat === "tamu" ? "Cuplikan" : "Hasil lengkap"} · {formatTanggal(p.selesaiHari)}</p>
      <h1 className="p-judul" data-judul-layar tabIndex={-1}>Hasil Screening {anak.nama}</h1>
      <p className="redup">{anak.usia} tahun · {anak.labelJenjang}{anak.kelas ? ` · ${anak.kelas}` : ""}</p>
    </div>
  );

  if (tingkat === "tamu") {
    return (
      <div className="kolom longgar">
        {kepala}
        <section className="kartu kepala pad kolom">
          <span className="pil putih" style={{ alignSelf: "flex-start" }}><Eye size={14} weight="fill" aria-hidden="true" /> Satu cuplikan hasil</span>
          <p className="p-kutipan">{hasil.cuplikan}</p>
          <div className="baris bungkus rapat">
            <ArahPil id={utama} awalan="Arah yang tampak:" />
          </div>
          {label === "ortu" && <p className="kecil">Sumber: pengamatan ortu</p>}
        </section>

        <section className="kartu pad kolom">
          <div className="p-kunci-samar" aria-hidden="true">
            <Radar sumbu={SUMBU_ARAH} seri={seriHasil(hasil)} judul="" />
            <div className="p-kunci-gembok"><span className="ubin hitam besar"><Lock size={24} weight="fill" /></span></div>
          </div>
          <div className="p-kunci-isi">
            <p className="tebal">Hasil lengkap terkunci</p>
            <ul className="p-daftar">
              <li>Peta enam arah minat</li>
              <li>Kepribadian Big Five</li>
              <li>Bagian yang sejalan dan berbeda</li>
              <li>Rekomendasi kegiatan</li>
            </ul>
          </div>
        </section>

        {peran === "ortu" ? (
          <div className="p-kaki tumpuk">
            <button type="button" className="tb utama penuh" onClick={() => buka(k.akun.masuk ? "paket" : "daftar")}>
              Buka Hasil Lengkap
              <ArrowRight size={17} weight="bold" aria-hidden="true" />
            </button>
            <p className="kecil redup">Tanpa mengisi ulang.</p>
          </div>
        ) : (
          <p className="p-info"><Lock size={18} weight="fill" aria-hidden="true" /><span>Terbuka sesudah ortu memilih paket.</span></p>
        )}
      </div>
    );
  }

  const sebelum = selesai.find((x) => x.ke === p.ke - 1);
  const hasilLalu = sebelum ? hasilUntuk(k, sebelum.ke) : null;
  const sumber = hasil.anak ? sumberUbah : "ortu";
  const daftarMisi = hasil.misi.map(cariMisi).filter(Boolean);
  const fokusMisi = k.fokus ? cariMisi(k.fokus.misiId) : null;

  return (
    <div className="kolom longgar">
      {kepala}

      {selesai.length > 1 && (
        <div className="baris bungkus rapat" role="group" aria-label="Pilih putaran screening">
          {selesai.map((x) => (
            <button key={x.ke} type="button" className={`chip ${x.ke === p.ke ? "nyala" : ""}`} aria-pressed={x.ke === p.ke} onClick={() => setPilihKe(x.ke)}>
              Putaran {x.ke} · {formatTanggal(x.selesaiHari)}
            </button>
          ))}
        </div>
      )}

      <section className="kartu kepala pad kolom">
        <div className="baris antara atas">
          <span className={`pil ${label === "sejalan" ? "ok" : label === "berbeda" ? "tunggu" : "putih"}`}>
            {label === "sejalan" ? "Sejalan" : label === "berbeda" ? "Berbeda" : "Pengamatan ortu"}
          </span>
          <span className="kecil">Putaran {p.ke}</span>
        </div>
        {label === "ortu" ? (
          <p className="p-judul-2">Arah utama menurut pengamatan ortu: {cariArah(hasil.arahUtama.ortu).label}</p>
        ) : (
          <div className="p-duaarah">
            <div>
              <p className="kecil">Jawaban Anak</p>
              <p className="p-judul-2">{cariArah(hasil.arahUtama.anak).label}</p>
            </div>
            <div>
              <p className="kecil">Pengamatan Ortu</p>
              <p className="p-judul-2">{cariArah(hasil.arahUtama.ortu).label}</p>
            </div>
          </div>
        )}
        {hasil.tampakKeduanya.length > 0 && (
          <div className="baris bungkus rapat">
            <span className="kecil">Tampak pada keduanya:</span>
            {hasil.tampakKeduanya.map((a) => <ArahPil key={a} id={a} />)}
          </div>
        )}
        <p className="kecil">{hasil.cuplikan}</p>
      </section>

      <section className="kartu pad kolom">
        <JudulKartu ikon={ChartPolar} jenis="ungu" judul="Peta arah minat" sub={hasil.anak ? "Dua sudut pandang" : "Sumber: pengamatan ortu"} />
        <div className="p-radar">
          <Radar sumbu={SUMBU_ARAH} seri={seriHasil(hasil)} judul={`Peta enam arah minat ${anak.nama}`} tampilNilai />
        </div>
        <LegendaSumber adaAnak={Boolean(hasil.anak)} />
        <hr className="pisah" />
        <div className="kolom rapat">
          {hasil.ceritaAnak && (
            <p className="p-sumber"><span className="pil" style={{ color: "#fff", background: WARNA_ANAK }}>Jawaban Anak</span>{hasil.ceritaAnak}</p>
          )}
          <p className="p-sumber"><span className="pil" style={{ color: "#3B2200", background: WARNA_ORTU }}>Pengamatan Ortu</span>{hasil.ceritaOrtu}</p>
        </div>
      </section>

      <section className="kartu pad kolom">
        <JudulKartu ikon={Brain} judul="Ringkasan Big Five" sub="Skala 0 sampai 100" />
        <Dumbel baris={BIG_FIVE.map((b) => ({ id: b.id, label: b.label, a: hasil.bigFive.anak?.[b.id], b: hasil.bigFive.ortu[b.id] }))} />
        <LegendaSumber adaAnak={Boolean(hasil.bigFive.anak)} />
      </section>

      {hasilLalu && (
        <section className="kartu pad kolom">
          <JudulKartu ikon={ArrowsClockwise} jenis="hijau" judul="Perubahan dari screening lalu" sub={`${formatTanggal(sebelum.selesaiHari)} ke ${formatTanggal(p.selesaiHari)}`} />
          {hasil.anak && (
            <div className="baris rapat" role="group" aria-label="Sumber yang dibandingkan">
              <button type="button" className={`chip ${sumber === "anak" ? "nyala" : ""}`} aria-pressed={sumber === "anak"} onClick={() => setSumberUbah("anak")}>Jawaban Anak</button>
              <button type="button" className={`chip ${sumber === "ortu" ? "nyala" : ""}`} aria-pressed={sumber === "ortu"} onClick={() => setSumberUbah("ortu")}>Pengamatan Ortu</button>
            </div>
          )}
          <DuaPeriode baris={ARAH.map((a) => ({ id: a.id, label: a.label, lalu: hasilLalu[sumber][a.id], kini: hasil[sumber][a.id] }))} />
          <p className="kecil redup">Lingkaran kosong: lalu. Lingkaran penuh: terbaru.</p>
          {k.fokus && (
            <button type="button" className="tb kedua kecil" onClick={() => buka("portofolio")}>
              Lihat rekam jejak misi
            </button>
          )}
        </section>
      )}

      {hasil.bahanObrolan.length > 0 && (
        <section className="kartu pad kolom">
          <JudulKartu ikon={ChatsCircle} jenis="kuning" judul="Bahan obrolan keluarga" />
          <ul className="p-obrolan">
            {hasil.bahanObrolan.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      )}

      <section className="kolom">
        <div>
          <p className="p-seksi">Rekomendasi kegiatan tindak lanjut</p>
          <p className="kecil redup">
            {label === "berbeda"
              ? "Arah berbeda: bahas pilihannya bersama."
              : label === "sejalan"
                ? "Arah sejalan: satu misi direkomendasikan."
                : `Pilih fokusnya bersama ${anak.nama}.`}
          </p>
        </div>
        {daftarMisi.map((m) => <KartuMisi key={m.id} misi={m} />)}

        {tingkat === "screening" && (
          <div className="kartu lembut pad kolom rapat">
            <div className="baris">
              <span className="ubin putih" aria-hidden="true"><Lightbulb size={20} weight="fill" /></span>
              <p className="tebal isi-sisa">Jalankan sebagai misi</p>
            </div>
            <p className="kecil">Tambah pendampingan untuk memulai misi.</p>
            {peran === "ortu" && <button type="button" className="tb utama" onClick={() => buka("paket")}>Tambah Pendampingan</button>}
          </div>
        )}
        {tingkat === "pendampingan" && !k.fokus && (
          <button type="button" className="tb utama penuh" onClick={() => buka("sepakat")}>
            <Handshake size={18} weight="fill" aria-hidden="true" />
            {peran === "ortu" ? "Buat Kesepakatan" : "Pilih fokus bersama ortu"}
          </button>
        )}
        {tingkat === "pendampingan" && fokusMisi && (
          <div className="p-info hijau">
            <CheckCircle size={18} weight="fill" aria-hidden="true" />
            <p>Fokus yang disepakati: <strong>{fokusMisi.fokus}</strong> lewat {fokusMisi.judul}.</p>
          </div>
        )}
      </section>

      <section className="kartu pad baris atas">
        <span className="ubin biru" aria-hidden="true"><Compass size={20} weight="fill" /></span>
        <div className="isi-sisa kolom rapat">
          <p className="tebal">Screening ulang tiap enam bulan</p>
          <p className="kecil redup">
            {ulangTersedia(k)
              ? "Screening ulang sudah bisa diisi."
              : sisa !== null
                ? `${formatTanggal(k.hariKe + sisa)} · ${sisa} hari lagi`
                : "Hasil tersimpan sebagai riwayat."}
          </p>
          {ulangTersedia(k) && <button type="button" className="tb utama kecil" style={{ alignSelf: "flex-start" }} onClick={() => buka("screening")}>Isi Screening Ulang</button>}
        </div>
      </section>
    </div>
  );
}

/** Membuat Kesepakatan: anak ikut memilih, satu fokus disimpan sesudah keduanya setuju. */
export function Kesepakatan() {
  const { k, kirim, peran, buka, toast } = useTalenta();
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const selesai = putaranSelesai(k);
  const tingkat = akses(k);
  const hasil = selesai.length ? hasilUntuk(k, selesai[selesai.length - 1].ke) : null;
  const daftar = hasil ? hasil.misi.map(cariMisi).filter(Boolean) : [];
  const [pilih, setPilih] = useState(() => k.suara[peran] || k.suara.anak || k.suara.ortu || daftar[0]?.id || null);
  const [target, setTarget] = useState("");

  const judul = <h1 className="p-judul" data-judul-layar tabIndex={-1}>Membuat Kesepakatan</h1>;

  if (!hasil || tingkat === "tamu") {
    return (
      <div className="kolom longgar">
        {judul}
        <Kosong ikon={Handshake} judul="Hasil lengkap belum terbuka" teks="Buka hasil lengkap dulu.">
          <button type="button" className="tb utama" onClick={() => buka("hasil")}>Buka Hasil Screening</button>
        </Kosong>
      </div>
    );
  }

  if (k.fokus) {
    const misi = cariMisi(k.fokus.misiId);
    return (
      <div className="kolom longgar">
        {judul}
        <section className="kartu kepala pad kolom">
          <span className="ubin putih besar" aria-hidden="true"><Handshake size={26} weight="fill" /></span>
          <p className="kecil">Disepakati {formatTanggal(k.fokus.hari)}</p>
          <p className="p-judul-2">{misi.fokus}</p>
          <p className="kecil">Dijalani lewat <strong>{misi.judul}</strong>.</p>
          <div className="p-target">
            <Target size={17} weight="fill" aria-hidden="true" />
            <span>Target kecil: {k.fokus.target}</span>
          </div>
        </section>
        <button type="button" className="tb utama penuh" onClick={() => buka(peran === "anak" ? "misi" : "perkembangan")}>
          {peran === "anak" ? "Buka Misi Saya" : "Buka Perkembangan Anak"}
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </div>
    );
  }

  const label = labelArah(hasil);
  const ortuSaja = label === "ortu";
  const lain = peran === "ortu" ? "anak" : "ortu";
  const namaPeran = { anak: anak.nama, ortu: ortu.nama };
  const setuju = pilih && k.suara.anak === pilih && k.suara.ortu === pilih;
  const misiPilih = cariMisi(pilih);

  return (
    <div className="kolom longgar">
      <div>
        <p className="mata">{label === "berbeda" ? "Arah berbeda · beberapa pilihan" : label === "sejalan" ? "Arah sejalan · satu jenis misi" : "Pengamatan ortu · pilih bersama anak"}</p>
        {judul}
        <p className="redup">
          {ortuSaja
            ? `Bicarakan dengan ${anak.nama}, lalu catat di sini.`
            : "Fokus tersimpan saat keduanya memilih yang sama."}
        </p>
      </div>

      {tingkat !== "pendampingan" ? (
        <div className="kartu lembut pad kolom rapat">
          <p className="tebal">Kesepakatan fokus tersedia di paket pendampingan</p>
          <p className="kecil">Misi dijalankan lewat paket pendampingan.</p>
          {peran === "ortu" && <button type="button" className="tb utama" onClick={() => buka("paket")}>Tambah Pendampingan</button>}
        </div>
      ) : (
        <>
          <div role="radiogroup" aria-label="Pilihan fokus" className="kolom">
            {daftar.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={pilih === m.id} className={`kartu pad kolom rapat p-pilihan ${pilih === m.id ? "nyala" : ""}`} onClick={() => setPilih(m.id)}>
                <span className="baris antara atas">
                  <span>
                    <span className="tebal" style={{ display: "block" }}>{m.fokus}</span>
                    <span className="kecil redup">lewat {m.judul}</span>
                  </span>
                  <span className="p-radio" aria-hidden="true" />
                </span>
                <span className="kecil">{m.ringkas}</span>
                <span className="baris bungkus rapat">{m.arah.map((a) => <ArahPil key={a} id={a} />)}</span>
              </button>
            ))}
          </div>

          <section className="kartu pad kolom">
            <JudulKartu ikon={UserCircle} judul="Suara keluarga" />
            {["anak", "ortu"].map((siapa) => {
              const suara = k.suara[siapa];
              const cocok = suara && suara === pilih;
              return (
                <div className="baris antara" key={siapa}>
                  <div>
                    <p className="tebal">{namaPeran[siapa]}</p>
                    <p className="kecil redup">{suara ? `Memilih ${cariMisi(suara)?.judul}` : "Belum memilih"}</p>
                  </div>
                  {cocok ? (
                    <span className="pil ok"><CheckCircle size={14} weight="fill" aria-hidden="true" /> Setuju</span>
                  ) : (
                    <button type="button" className={`tb kecil ${siapa === peran ? "utama" : "kedua"}`} disabled={!pilih} onClick={() => kirim({ jenis: "suara", peran: siapa, misiId: pilih })}>
                      {siapa === peran ? (siapa === "anak" ? "Aku pilih ini" : "Saya setuju") : ortuSaja && siapa === "anak" ? "Sudah dibicarakan" : `Catat suara ${namaPeran[siapa]}`}
                    </button>
                  )}
                </div>
              );
            })}
            {!ortuSaja && !k.suara[lain] && (
              <p className="kecil redup">Suara {namaPeran[lain]} bisa dicatat di sini.</p>
            )}
          </section>

          <div className="kartu pad">
            <label className="label" htmlFor="target-kecil">Target kecil</label>
            <input id="target-kecil" className="isian" value={target} placeholder={misiPilih?.target || ""} onChange={(e) => setTarget(e.target.value)} />
          </div>

          <button
            type="button"
            className="tb utama penuh"
            disabled={!setuju}
            onClick={() => {
              kirim({ jenis: "sepakat", misiId: pilih, target: target.trim() });
              toast(`Fokus disepakati: ${misiPilih.fokus}.`);
            }}
          >
            <Handshake size={18} weight="fill" aria-hidden="true" />
            Konfirmasi fokus
          </button>
          {!setuju && <p className="kecil redup" style={{ textAlign: "center" }}>Menunggu pilihan {anak.nama} dan {ortu.nama}.</p>}
        </>
      )}
    </div>
  );
}
