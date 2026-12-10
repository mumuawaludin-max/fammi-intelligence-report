import { useState } from "react";
import {
  ArrowRight, ArrowsClockwise, BookOpen, CalendarCheck, ChartBar, ChartPolar, CheckCircle, Clock, FolderOpen, HandHeart,
  Lock, Plus, Quotes, SealCheck, Target, UsersThree, VideoCamera,
} from "@phosphor-icons/react";
import { useTalenta } from "../konteks";
import { Bukti, JudulKartu, Kosong, Lembar } from "../komponen";
import { BatangHarian, Cincin } from "../grafik";
import { isiNama, langkahAktif } from "../data/misi.js";
import { AGENDA, CATATAN_JADWAL, MATERI, SESI_CONTOH, cariMateri } from "../data/psikoedukasi.js";
import {
  akses, aktivitasHarian, anakAktif, catatanProyek, formatTanggal, formatTanggalPendek, hariMenujuUlang, misiAktif,
  ortuAktif, progresMisi, statusPerjalanan, tahapPanduan, tanggalHari, tindakanUtama, ulangTersedia,
} from "../keadaan.js";
import { FormKegiatan, KartuTindakan, LangkahRingkas } from "./LayarAnak";

const PAKET_PENDEK = (paket) => (!paket ? "Belum ada paket" : paket.jenis === "screening" ? "Screening" : `Pendampingan ${paket.durasi === 12 ? "1 thn" : `${paket.durasi} bln`}`);

export function BerandaOrtu() {
  const { k, buka } = useTalenta();
  const anak = anakAktif(k);
  const ortu = ortuAktif(k);
  const misi = misiAktif(k);
  const progres = progresMisi(k);
  const sisa = hariMenujuUlang(k);
  const tingkat = akses(k);
  const tindakan = k.paket
    ? tindakanUtama(k, "ortu")
    : { judul: "Pilih paket untuk memulai", teks: "Screening terbuka sesudah bayar.", tombol: "Pilih Paket", layar: "paket" };
  const pintasan = [
    { id: "hasil", label: "Hasil screening", ikon: ChartPolar },
    { id: "portofolio", label: "Portofolio", ikon: FolderOpen },
    { id: "belajar", label: "Materi dan Zoom", ikon: BookOpen },
    { id: "paket", label: "Paket", ikon: SealCheck },
  ];

  return (
    <div className="kolom longgar">
      <h1 className="p-sapa" data-judul-layar tabIndex={-1}>Halo, {ortu.nama}</h1>

      <section className="kartu kepala pad kolom">
        <div className="baris">
          <span className="p-avatar besar anak" aria-hidden="true">{anak.inisial}</span>
          <div className="isi-sisa">
            <p className="p-judul-2">{anak.nama}</p>
            <p className="kecil">{anak.usia} tahun · {anak.kelas || anak.labelJenjang}</p>
          </div>
          <span className="pil putih">{PAKET_PENDEK(k.paket)}</span>
        </div>
        <LangkahRingkas status={statusPerjalanan(k)} />
      </section>

      <KartuTindakan tindakan={tindakan} onBuka={buka} />

      {misi && (
        <button type="button" className="kartu pad baris" onClick={() => buka("perkembangan")}>
          <Cincin persen={progres.persen} ukuran={70} tebal={8} label="Progres misi" />
          <span className="isi-sisa kolom rapat">
            <span className="kecil redup">Fokus yang disepakati</span>
            <span className="tebal">{misi.fokus}</span>
            <span className="kecil redup">{misi.judul} · {progres.checkpoint} checkpoint</span>
          </span>
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>
      )}

      <section className="kolom">
        <p className="p-seksi">Pintasan</p>
        <div className="h-pintasan">
          {pintasan.map((x) => (
            <button key={x.id} type="button" onClick={() => buka(x.id)}>
              <span className="ubin" aria-hidden="true"><x.ikon size={20} weight="fill" /></span>
              {x.label}
            </button>
          ))}
        </div>
      </section>

      {sisa !== null && (
        <section className="kartu pad baris atas">
          <span className={`ubin ${ulangTersedia(k) ? "kuning" : "biru"}`} aria-hidden="true"><ArrowsClockwise size={20} weight="bold" /></span>
          <div className="isi-sisa kolom rapat">
            <p className="tebal">{ulangTersedia(k) ? "Saatnya screening ulang" : "Screening ulang berikutnya"}</p>
            <p className="kecil redup">
              {ulangTersedia(k) ? "Sudah enam bulan sejak screening terakhir." : `${formatTanggal(k.hariKe + sisa)} · ${sisa} hari lagi`}
            </p>
            {ulangTersedia(k) && <button type="button" className="tb utama kecil" style={{ alignSelf: "flex-start" }} onClick={() => buka("screening")}>Isi Screening Ulang</button>}
          </div>
        </section>
      )}

      {tingkat === "screening" && (
        <section className="kartu lembut pad kolom rapat">
          <p className="tebal">Lanjutkan ke pendampingan</p>
          <p className="kecil">{anak.nama} menjalani misi, Anda mendapat panduan.</p>
          <button type="button" className="tb utama" onClick={() => buka("paket")}>Tambah Pendampingan</button>
        </section>
      )}
    </div>
  );
}

function PerluPendampingan({ judul }) {
  const { k, buka } = useTalenta();
  const anak = anakAktif(k);
  const tingkat = akses(k);
  return (
    <div className="kolom longgar">
      <h1 className="p-judul" data-judul-layar tabIndex={-1}>{judul}</h1>
      {tingkat !== "pendampingan" ? (
        <Kosong ikon={Lock} judul="Tersedia di paket pendampingan" teks="Buka dengan paket pendampingan.">
          <button type="button" className="tb utama" onClick={() => buka("paket")}>Lihat paket</button>
        </Kosong>
      ) : (
        <Kosong ikon={Target} judul="Belum ada misi aktif" teks={`Sepakati satu fokus bersama ${anak.nama} untuk memulai.`}>
          <button type="button" className="tb utama" onClick={() => buka("sepakat")}>Buat Kesepakatan</button>
        </Kosong>
      )}
    </div>
  );
}

/**
 * Perkembangan Anak: fokus, misi aktif, capaian, grafik aktivitas harian, satu tindakan ortu
 * sesuai tahap misi, karya yang dibagikan, dan misi tambahan dari ortu.
 */
export function PerkembanganAnak() {
  const { k, kirim, buka, toast } = useTalenta();
  const [catat, setCatat] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [tambah, setTambah] = useState(false);
  const misi = misiAktif(k);
  const anak = anakAktif(k);

  if (!misi) return <PerluPendampingan judul="Perkembangan Anak" />;

  const progres = progresMisi(k);
  const proyek = catatanProyek(k);
  const aktif = langkahAktif(misi, proyek);
  const tahap = tahapPanduan(k);
  const panduan = misi.panduanOrtu[tahap];
  const sudah = k.dukungan.filter((d) => d.tahap === tahap);
  const data = aktivitasHarian(k, 14).map((d) => ({ ...d, label: String(tanggalHari(d.hari).getDate()) }));
  const dariOrtu = k.misiTambahan.filter((m) => m.sumber === "ortu");

  return (
    <div className="kolom longgar">
      <div>
        <p className="mata">{anak.nama} · {misi.judul}</p>
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Perkembangan Anak</h1>
      </div>

      <section className="kartu kepala pad baris">
        <div className="isi-sisa kolom rapat">
          <p className="kecil">Fokus yang disepakati</p>
          <p className="p-judul-2">{misi.fokus}</p>
          <p className="kecil">
            {proyek.tersimpanHari !== null
              ? `Proyek ${misi.proyek.judul} selesai.`
              : aktif
                ? `Sedang di langkah: ${aktif.judul}.`
                : "Semua langkah selesai, menunggu catatan proyek."}
          </p>
        </div>
        <Cincin persen={progres.persen} label="Progres misi" />
      </section>

      <div className="p-angka">
        <div className="kartu pad"><p className="angka">{progres.checkpoint}</p><p className="kecil redup">Checkpoint tercatat</p></div>
        <div className="kartu pad"><p className="angka">{progres.langkah}/{progres.totalLangkah}</p><p className="kecil redup">Langkah proyek</p></div>
        <div className="kartu pad"><p className="angka">{k.dukungan.length}</p><p className="kecil redup">Dukungan Anda</p></div>
      </div>

      {panduan && (
        <section className="kartu pad kolom p-panduan">
          <JudulKartu ikon={HandHeart} jenis="ungu" judul="Untuk Anda hari ini" />
          <p className="p-judul-2">{isiNama(panduan.judul, anak.nama)}</p>
          <blockquote className="p-kalimat">
            <Quotes size={18} weight="fill" aria-hidden="true" />
            <p>“{panduan.kalimat}”</p>
          </blockquote>
          <p className="kecil redup">{isiNama(panduan.alasan, anak.nama)}</p>
          {sudah.length > 0 && (
            <p className="kecil baris rapat" style={{ color: "var(--tl-hijau)" }}>
              <CheckCircle size={16} weight="fill" aria-hidden="true" /> Sudah dilakukan {formatTanggalPendek(sudah[sudah.length - 1].hari)}
            </p>
          )}
          {catat ? (
            <div className="kolom rapat">
              <label className="label" htmlFor="catatan-dukungan">Catatan (opsional)</label>
              <textarea id="catatan-dukungan" className="isian" value={catatan} placeholder="Apa yang terjadi saat Anda mencobanya?" onChange={(e) => setCatatan(e.target.value)} />
              <div className="baris">
                <button type="button" className="tb kedua" onClick={() => setCatat(false)}>Batal</button>
                <button
                  type="button"
                  className="tb utama isi-sisa"
                  onClick={() => {
                    kirim({ jenis: "catat-dukungan", tahap, judul: isiNama(panduan.judul, anak.nama), catatan });
                    toast("Dukungan tercatat.");
                    setCatat(false);
                    setCatatan("");
                  }}
                >
                  Simpan dukungan
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className={`tb ${sudah.length ? "kedua" : "utama"}`} onClick={() => setCatat(true)}>
              <CheckCircle size={17} weight="fill" aria-hidden="true" />
              {sudah.length ? "Catat lagi" : "Tandai sudah dilakukan"}
            </button>
          )}
        </section>
      )}

      <section className="kartu pad kolom">
        <JudulKartu ikon={ChartBar} judul="Aktivitas harian" sub={`${data.length} hari terakhir`} />
        {progres.checkpoint === 0 && progres.langkah === 0 ? (
          <p className="kecil redup">Belum ada catatan.</p>
        ) : (
          <>
            <BatangHarian data={data} />
            <div className="legenda">
              <span><i style={{ "--warna": "var(--tl-ungu)" }} />Checkpoint</span>
              <span><i style={{ "--warna": "var(--tl-jingga)", transform: "rotate(45deg) scale(0.8)" }} />Langkah proyek selesai</span>
            </div>
          </>
        )}
        <p className="kecil redup">Isi refleksi tetap pribadi milik {anak.nama}.</p>
      </section>

      <section className="kolom">
        <p className="p-seksi">Karya yang dibagikan</p>
        {proyek.dibagikan ? (
          <div className="kartu pad kolom">
            <div className="baris antara atas">
              <div>
                <p className="tebal">{misi.proyek.judul}</p>
                <p className="kecil redup">Dibagikan {anak.nama}</p>
              </div>
              <span className="pil ok">Dibagikan</span>
            </div>
            <Bukti misi={misi} versi="revisi" teks={proyek.isi.revisi} />
            <button type="button" className="tb kedua" onClick={() => buka("proyek", { dari: "perkembangan" })}>
              Buka proyek <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="kecil redup">Belum ada karya yang dibagikan.</p>
        )}
      </section>

      <section className="kolom">
        <div className="baris antara">
          <p className="p-seksi">Misi dari Anda</p>
          <button type="button" className="tb teks kecil" onClick={() => setTambah(true)}><Plus size={15} weight="bold" aria-hidden="true" /> Tambah misi</button>
        </div>
        {dariOrtu.length === 0 && <p className="kecil redup">Usulkan kegiatan sesuai fokus {anak.nama}.</p>}
        {dariOrtu.map((m) => (
          <div className="kartu pad kolom rapat" key={m.id}>
            <div className="baris antara atas">
              <p className="tebal">{m.judul}</p>
              <span className={`pil ${m.selesaiHari !== null ? "ok" : "tunggu"}`}>{m.selesaiHari !== null ? "Selesai" : "Dikirim"}</span>
            </div>
            {m.deskripsi && <p className="kecil">{m.deskripsi}</p>}
            <p className="kecil redup">Ditambahkan {formatTanggalPendek(m.hari)}</p>
          </div>
        ))}
      </section>

      <div className="kolom rapat">
        <button type="button" className="kartu pad baris" onClick={() => buka("portofolio")}>
          <span className="ubin" aria-hidden="true"><FolderOpen size={20} weight="fill" /></span>
          <span className="isi-sisa">
            <span className="tebal" style={{ display: "block" }}>Refleksi & Portofolio</span>
            <span className="kecil redup">Rekap misi, karya, dan dukungan Anda</span>
          </span>
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>
        <button type="button" className="kartu pad baris" onClick={() => buka("belajar")}>
          <span className="ubin" aria-hidden="true"><BookOpen size={20} weight="fill" /></span>
          <span className="isi-sisa">
            <span className="tebal" style={{ display: "block" }}>Psikoedukasi & Zoom Bulanan</span>
            <span className="kecil redup">Materi dan agenda</span>
          </span>
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>

      {tambah && (
        <FormKegiatan
          judul={`Tambah misi untuk ${anak.nama}`}
          usul={misi.usulOrtu}
          onTutup={() => setTambah(false)}
          onSimpan={(isi) => {
            kirim({ jenis: "tambah-misi", sumber: "ortu", ...isi });
            toast(`Misi dikirim ke Misi Saya ${anak.nama}.`);
            setTambah(false);
          }}
        />
      )}
    </div>
  );
}

/** Psikoedukasi & Zoom Bulanan: materi sesuai kondisi anak, agenda, dan contoh sesi interaktif. */
export function Psikoedukasi() {
  const { k, kirim, toast } = useTalenta();
  const [materiId, setMateriId] = useState(null);
  const [sesi, setSesi] = useState(false);
  const misi = misiAktif(k);
  const materi = cariMateri(materiId);

  if (!misi) return <PerluPendampingan judul="Psikoedukasi & Zoom Bulanan" />;

  const agenda = AGENDA.map((a) => ({ ...a, lewat: a.hari < k.hariKe }));
  const berikut = agenda.find((a) => !a.lewat);

  return (
    <div className="kolom longgar">
      <div>
        <p className="mata">Pembekalan untuk ortu</p>
        <h1 className="p-judul" data-judul-layar tabIndex={-1}>Psikoedukasi & Zoom Bulanan</h1>
      </div>

      <section className="kolom">
        <p className="p-seksi">Materi inti</p>
        {MATERI.map((m) => {
          const dibaca = k.materiDibaca.includes(m.id);
          return (
            <button key={m.id} type="button" className="kartu pad baris atas" onClick={() => setMateriId(m.id)}>
              <span className={`ubin ${dibaca ? "hijau" : ""}`} aria-hidden="true">{dibaca ? <CheckCircle size={20} weight="fill" /> : <BookOpen size={20} weight="fill" />}</span>
              <span className="isi-sisa kolom rapat">
                <span className="tebal">{m.judul}</span>
                <span className="baris rapat bungkus">
                  <span className="pil">{m.tahap}</span>
                  <span className="pil netral"><Clock size={13} weight="fill" aria-hidden="true" /> {m.menit} menit</span>
                  {dibaca && <span className="pil ok">Sudah dibaca</span>}
                </span>
              </span>
            </button>
          );
        })}
      </section>

      <section className="kolom">
        <p className="p-seksi">Agenda Zoom</p>
        {agenda.map((a) => {
          const daftar = k.zoomDaftar.includes(a.id);
          return (
            <div key={a.id} className={`kartu pad kolom rapat ${a.lewat ? "p-lewat" : ""}`}>
              <div className="baris atas">
                <div className="p-tgl" aria-hidden="true">
                  <strong>{tanggalHari(a.hari).getDate()}</strong>
                  <span>{formatTanggalPendek(a.hari).split(" ")[1]}</span>
                </div>
                <div className="isi-sisa">
                  <p className="tebal">{a.judul}</p>
                  <p className="kecil redup">{formatTanggal(a.hari)} · {a.jam} · {a.pemateri}</p>
                </div>
              </div>
              <p className="kecil">{a.ringkas}</p>
              <div className="baris bungkus">
                {a.lewat ? (
                  <span className="pil netral">Sudah berlangsung</span>
                ) : (
                  <button
                    type="button"
                    className={`tb kecil ${daftar ? "kedua" : "utama"}`}
                    onClick={() => {
                      kirim({ jenis: "daftar-zoom", id: a.id });
                      toast(daftar ? "Pendaftaran dibatalkan." : "Anda terdaftar di sesi ini.");
                    }}
                  >
                    {daftar ? <><CalendarCheck size={16} weight="fill" aria-hidden="true" /> Terdaftar</> : "Daftar sesi"}
                  </button>
                )}
                {a.id === (berikut?.id || agenda[0].id) && (
                  <button type="button" className="tb garis kecil" onClick={() => setSesi(true)}>
                    <VideoCamera size={16} weight="fill" aria-hidden="true" /> Buka contoh sesi
                  </button>
                )}
              </div>
            </div>
          );
        })}
        <p className="kecil redup">{CATATAN_JADWAL}</p>
      </section>

      {materi && (
        <Lembar judul={materi.judul} onTutup={() => setMateriId(null)}>
          <div className="kolom">
            <p>{materi.pembuka}</p>
            <ol className="p-butir">
              {materi.isi.map((t) => <li key={t}>{t}</li>)}
            </ol>
            <div className="kartu lembut pad kolom rapat">
              <p className="tebal">Coba di rumah</p>
              <ul className="p-daftar">
                {materi.coba.map((t) => <li key={t}><CheckCircle size={15} weight="fill" aria-hidden="true" />{t}</li>)}
              </ul>
            </div>
            <button
              type="button"
              className="tb utama penuh"
              onClick={() => {
                kirim({ jenis: "baca-materi", id: materi.id });
                setMateriId(null);
                toast("Materi ditandai sudah dibaca.");
              }}
            >
              {k.materiDibaca.includes(materi.id) ? "Tutup" : "Tandai sudah dibaca"}
            </button>
          </div>
        </Lembar>
      )}

      {sesi && (
        <Lembar judul={SESI_CONTOH.judul} onTutup={() => setSesi(false)}>
          <div className="kolom">
            <p className="kecil redup baris rapat"><UsersThree size={16} weight="fill" aria-hidden="true" /> {SESI_CONTOH.durasi}</p>
            <ol className="p-sesi">
              {SESI_CONTOH.bagian.map((b) => (
                <li key={b.judul}>
                  <span className="pil netral">{b.menit}</span>
                  <p className="tebal">{b.judul}</p>
                  <p className="kecil">{b.isi}</p>
                </li>
              ))}
            </ol>
            <div className="kartu lembut pad kolom rapat">
              <p className="tebal">Polling peserta</p>
              <p className="kecil">{SESI_CONTOH.polling.tanya}</p>
              {SESI_CONTOH.polling.pilihan.map((p) => (
                <div key={p.label} className="kolom rapat">
                  <div className="baris antara kecil"><span>{p.label}</span><strong>{p.persen}%</strong></div>
                  <div className="bilah" role="img" aria-label={`${p.label} ${p.persen}%`}><span style={{ width: `${p.persen}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </Lembar>
      )}
    </div>
  );
}
