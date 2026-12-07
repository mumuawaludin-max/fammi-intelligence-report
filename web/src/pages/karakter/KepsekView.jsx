import { useEffect, useState } from "react";
import SectionHeading from "../../components/SectionHeading";
import {
  KarakterStateBox, BelumAdaState, AskMascot, AspekBarList, ScoreBarList, GoodEmptyState, Donut,
  VoiceBento, SourceSwitch, TrendChart, TrendModeSwitch, useSummaryTrend, useKarakterPekanTrend, labelTitikPekan,
} from "./KarakterShared";
import { StatCardMini, StatCardLandscape, AllGoodBanner, SiswaKelasList, splitByClassify, scrollToId } from "./KarakterViewParts";
import KebijakanGoals from "./KebijakanGoals";
import DetailDialog from "./DetailDialog";
import MuridDetailPanel from "./MuridDetailPanel";
import RingkasanKelasDialog from "./RingkasanKelasDialog";
import FollowupRibbon from "../../components/FollowupRibbon";
import { useKarakterKepsek, useKarakterKelasMurid, kelasKey } from "./useKarakterData";
import {
  pct, ringkasanAspekValue, parseTop5Pair, parseTop5Indikator, deltaVsPrevious,
  classifyPencapaian, periodeLabel, aspekIcon, avgAspek, nilaiGuruSekolah, persen, isKebijakanReady, SECTION_ICON,
  judulSectionSuara, REFLEKSI_META, REFLEKSI_SUMBER_URUTAN, resolveSummaryKey, titikSetahunAjaran,
} from "./karakterMeta";
import { KARAKTER_PENGUATAN_CUTOFF } from "../../lib/cutoffs";
import styles from "./KarakterViews.module.css";

/**
 * Label kepala kartu penilai (JenjangPieGrid) dan label pendek untuk subtitle dialog jenjang.
 * Teks guru dan orang tua disalin persis dari yang sudah tampil sekarang. Teks siswa sengaja
 * "Penilaian Diri Siswa" (bukan sekadar "Penilaian Siswa") karena siswa melaporkan dirinya
 * sendiri, beda dari guru/orang tua yang menilai pihak ketiga.
 */
const PENILAI_HEAD_LABEL = {
  guru: "👨‍🏫 Penilaian Guru",
  orangtua: "👪 Penilaian Orang Tua",
  siswa: "🧑‍🎓 Penilaian Diri Siswa",
};
const PENILAI_SHORT_LABEL = { guru: "guru", orangtua: "orang tua", siswa: "siswa" };

/** Sumber refleksi dianggap punya data jenjang kalau salah satu kandidat summaryKeys pencapaian
 * atau rataPencapaian-nya benar-benar ada di ringkasan jenjang ini (lewat resolveSummaryKey). */
function sumberAdaDiRingkasanJenjang(rk, sumber) {
  const meta = REFLEKSI_META[sumber];
  if (!meta) return false;
  return resolveSummaryKey(rk, meta.summaryKeys.pencapaian) !== null
    || resolveSummaryKey(rk, meta.summaryKeys.rataPencapaian) !== null;
}

/**
 * Daftar penilai satu jenjang: guru selalu pertama (skema lama, tak berubah), lalu tiap sumber
 * refleksi urut REFLEKSI_SUMBER_URUTAN yang datanya benar-benar ada di ringkasan jenjang ini.
 * Sumber yang kuncinya tidak ada di ringkasan sama sekali tidak masuk daftar -- sekolah varian A
 * (cuma refleksi orang tua) selalu dapat persis dua penilai seperti sebelum perubahan ini.
 */
function penilaiJenjangList(rk, aspek) {
  const list = [{
    key: "guru",
    headLabel: PENILAI_HEAD_LABEL.guru,
    shortLabel: PENILAI_SHORT_LABEL.guru,
    bagian: pct(rk?.pencapaian_guru),
    // Pakai angka rata-rata jenjang yang SUDAH final dari ringkasan (kalau sheet-nya
    // menyediakan field itu langsung, sama seperti level sekolah), baru fallback ke
    // avgAspek (rata-rata dari skor per aspek yang masing-masing sudah dibulatkan
    // sendiri-sendiri). Dua rute ini bisa beda 1pp karena pembulatan bertingkat --
    // FIR tidak boleh menghitung ulang kalau angka finalnya sudah tersedia (CLAUDE.md).
    rata: pct(rk?.rata_pencapaian_guru) ?? avgAspek(rk, aspek, "rata_input_guru_"),
  }];
  REFLEKSI_SUMBER_URUTAN.forEach((sumber) => {
    if (!sumberAdaDiRingkasanJenjang(rk, sumber)) return;
    const meta = REFLEKSI_META[sumber];
    list.push({
      key: sumber,
      headLabel: PENILAI_HEAD_LABEL[sumber] || `${meta.icon} Penilaian ${meta.label}`,
      shortLabel: PENILAI_SHORT_LABEL[sumber] || meta.satuan,
      bagian: pct(resolveSummaryKey(rk, meta.summaryKeys.pencapaian)),
      rata: pct(resolveSummaryKey(rk, meta.summaryKeys.rataPencapaian)) ?? avgAspek(rk, aspek, meta.summaryKeys.rataAspekPrefix),
    });
  });
  return list;
}

/** Satu pie/donut per jenjang: berapa persen dinilai + rata-rata karakter, per penilai yang tersedia. */
function JenjangPieGrid({ rows, aspekUntukJenjang, onSelect }) {
  if (!rows.length) return null;
  return (
    <div className={styles.jenjangGrid}>
      {rows.map((r) => {
        // Kerangka karakter diambil per jenjang, bukan satu daftar sekolah-wide: di sekolah yang
        // tiap jenjangnya berbeda, satu daftar berarti rata-rata jenjang dihitung dari kode aspek
        // milik jenjang lain.
        const penilaiList = penilaiJenjangList(r.ringkasan, aspekUntukJenjang(r.scope_id));
        const donutVal = penilaiList.find((p) => p.rata != null)?.rata ?? null;
        return (
          <button type="button" key={r.scope_id} className={styles.jenjangCard} onClick={() => onSelect(r)}>
            <p className={styles.jenjangName}>{r.scope_id}</p>
            <Donut value={donutVal} label="Rata-rata karakter" />
            <div className={styles.jenjangStats}>
              {penilaiList.map((p) => (
                <div className={styles.jenjangAssessor} key={p.key}>
                  <p className={styles.jenjangAssessorHead}>{p.headLabel}</p>
                  <div className={styles.jenjangMetricRow}>
                    <span className={styles.jenjangMetricLabel}>Jumlah murid yang dinilai</span>
                    <span className={styles.jenjangMetricVal}>{persen(p.bagian)}</span>
                  </div>
                  <div className={styles.jenjangMetricRow}>
                    <span className={styles.jenjangMetricLabel}>Rata-rata karakter</span>
                    <span className={styles.jenjangMetricVal}>{persen(p.rata)}</span>
                  </div>
                </div>
              ))}
            </div>
            <span className={styles.jenjangDetailHint}>Klik untuk detail ›</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * "guru dan orang tua" / "guru, orang tua, dan siswa" dst, dipakai di subtitle section
 * "Perkembangan Karakter per Jenjang". Guru selalu disebut (skema lama, tak berubah); sumber
 * refleksi lain menyusul sesuai sumberRefleksi periode ini. Untuk sumberRefleksi ['orangtua']
 * hasilnya WAJIB "guru dan orang tua" persis seperti string lama.
 */
function frasaPenilaiJenjang(sumberRefleksi = []) {
  const labelSumber = REFLEKSI_SUMBER_URUTAN
    .filter((s) => sumberRefleksi.includes(s))
    .map((s) => PENILAI_SHORT_LABEL[s] || REFLEKSI_META[s]?.satuan)
    .filter(Boolean);
  const semua = ["guru", ...labelSumber];
  if (semua.length <= 2) return semua.join(" dan ");
  return `${semua.slice(0, -1).join(", ")}, dan ${semua[semua.length - 1]}`;
}

/**
 * "orang tua" / "orang tua dan siswa" / "siswa", dipakai di kalimat narasi (bukan judul) yang
 * menyebut sumber refleksi. Untuk sumberRefleksi ['orangtua'] WAJIB "orang tua" persis seperti
 * string lama.
 */
function frasaSumberRefleksi(sumberRefleksi = []) {
  return REFLEKSI_SUMBER_URUTAN
    .filter((s) => sumberRefleksi.includes(s))
    .map((s) => REFLEKSI_META[s]?.satuan)
    .filter(Boolean)
    .join(" dan ");
}

/**
 * Daftar kelas master-detail: kelas yang lolos filter jenjang/kelas, dipecah Sudah Baik/Perlu
 * Perhatian, lalu baris yang tampil di tab aktif (urut nilai tertinggi). Dipisah jadi fungsi murni
 * karena dipakai dua kali: sebelum early return, untuk menentukan kelas yang siswanya dimuat, dan
 * saat render daftar. Keduanya wajib sepakat soal kelas mana yang sedang dibuka.
 */
function susunKelasTab(kelas, { filterJenjang, filterKelas, kelasTab }) {
  const kelasFiltered = kelas.filter((k) => {
    if (filterJenjang && k.ringkasan?.jenjang !== filterJenjang) return false;
    if (filterKelas && k.scope_id !== filterKelas) return false;
    return true;
  });
  const kelasSplit = splitByClassify(kelasFiltered, (k) => k.ringkasan?.rata_rata_pencapaian_guru);
  const kelasTabRows = (
    kelasTab === "baik" ? kelasSplit.baik :
    kelasTab === "perhatian" ? kelasSplit.perhatian :
    kelasFiltered
  )
    .map((k) => ({ ...k, nilai: pct(k.ringkasan?.rata_rata_pencapaian_guru) }))
    .sort((a, b) => (b.nilai ?? -1) - (a.nilai ?? -1));
  return { kelasFiltered, kelasSplit, kelasTabRows };
}

export default function KepsekView({ session, periodeId, pekan = null }) {
  const { loading, error, data } = useKarakterKepsek(session, periodeId, pekan);
  const { points: trendPoints } = useSummaryTrend({
    sekolahId: session.school_id, scope: "sekolah", scopeId: session.school_id,
  });
  const { points: pekanPoints } = useKarakterPekanTrend({ sekolahId: session.school_id });
  // Tampilan grafik tren: per bulan (bawaan) atau per pekan.
  const [trenMode, setTrenMode] = useState("bulan");
  const [activeCategory, setActiveCategory] = useState("kualitas");
  const [filterJenjang, setFilterJenjang] = useState(null);
  const [filterKelas, setFilterKelas] = useState(null);
  const [kelasTab, setKelasTab] = useState("semua");
  const [selectedKelasId, setSelectedKelasId] = useState(null);
  const [selectedMuridId, setSelectedMuridId] = useState(null);
  const [ringkasanBuka, setRingkasanBuka] = useState(false);
  const [selectedJenjangDialog, setSelectedJenjangDialog] = useState(null);
  // Sumber refleksi dipilih lewat SourceSwitch di section Suara. null di awal, nilai efektif
  // dihitung saat render (sumberEfektif di bawah) supaya selalu jatuh ke elemen pertama
  // sumberRefleksi kalau sumberAktif belum dipilih atau sudah tidak ada lagi di periode ini.
  const [sumberAktif, setSumberAktif] = useState(null);

  // Filter kelas/jenjang dan kelas terpilih di panel detail jadi tidak relevan lagi begitu
  // periode berganti (kelas yang sama belum tentu ada/cocok di periode lain).
  useEffect(() => {
    setFilterJenjang(null);
    setFilterKelas(null);
    setSelectedKelasId(null);
    setSelectedMuridId(null);
    setRingkasanBuka(false);
    setKelasTab("semua");
  }, [periodeId, pekan]);

  // Kelas yang tampil di panel detail: pilihan kepala sekolah kalau masih ada di tab/filter aktif,
  // selain itu baris pertama. Daftar siswa wajib mengikuti kelas yang SAMA; dulu ia mengikuti
  // selectedKelasId mentah, jadi saat halaman dibuka (belum ada klik) panel menampilkan kelas
  // teratas tapi daftar siswanya bilang "Belum ada data siswa".
  const { kelasFiltered, kelasSplit, kelasTabRows } = susunKelasTab(data?.kelas || [], { filterJenjang, filterKelas, kelasTab });
  const activeKelasRow = kelasTabRows.find((k) => k.scope_id === selectedKelasId) || kelasTabRows[0] || null;

  // Skor per murid kelas yang sedang dibuka. Ditarik terpisah dari hook utama (lihat catatannya
  // di useKarakterKelasMurid): halaman ini mencakup seluruh sekolah, dan baris indikator setiap
  // murid sekaligus terlalu besar untuk ditarik di muka.
  const muridKelas = useKarakterKelasMurid({
    sekolahId: session.school_id,
    kelasId: activeKelasRow?.scope_id || null,
    periode: data?.periode || null,
    pekan: data?.pekanAktif ? pekan : null,
  });

  if (loading || error) return <KarakterStateBox loading={loading} error={error} />;

  const { periode, pekanAktif, aspek, aspekUntukJenjang, perJenjang, indeksSekolah, indeksTrend, indikatorByKelas, labelIndikator, indikatorError, sekolah, jenjang, kelas, pernyataanBySumber, sumberRefleksi, tindakLanjut } = data;

  // Anak yang sedang dibuka di lapis ketiga (sekolah → kelas → anak). Sengaja dicari di daftar
  // murid kelas yang SEDANG dimuat: begitu kepala sekolah pindah kelas, daftarnya berganti dan
  // panel anak menutup sendiri, tanpa perlu effect yang mereset pilihan.
  const activeMurid = muridKelas.muridList.find((m) => m.murid_id === selectedMuridId) || null;
  const skorIndikatorMurid = activeMurid
    ? muridKelas.skorIndikator.filter((r) => r.murid_id === activeMurid.murid_id)
    : [];

  // Yang punya versi pekanan cuma penilaian guru. Briefing, tindak lanjut, dan refleksi orang tua
  // dirumuskan per bulan, jadi saat satu pekan dipilih bagian-bagian itu tetap menampilkan angka
  // bulan berjalan. Dikatakan terang-terangan, bukan dibiarkan pembaca menebak.
  const catatanPekan = pekanAktif
    ? `Angka di bagian ini masih ringkasan ${periodeLabel(periode)} penuh. Rincian per pekan baru tersedia untuk penilaian guru.`
    : null;

  // Grafik tren dibatasi ke tahun ajaran periode yang sedang dibuka. Tanpa ini, Oktober 2025
  // tersambung langsung ke Agustus 2026 sebagai satu garis perkembangan, padahal itu dua tahun
  // ajaran dengan kerangka karakter yang bisa berbeda dan murid yang sudah naik kelas.
  // Kalau ringkasan sekolah dari berkas kosong, garis trennya diambil dari Indeks Karakter
  // Sekolah supaya grafiknya tidak kosong sama sekali.
  const trenSumber = trendPoints.length > 0 ? trendPoints : (indeksTrend || []);
  const trenTA = titikSetahunAjaran(trenSumber, periode);
  const pekanTA = titikSetahunAjaran(pekanPoints, periode);
  const adaPekananTA = pekanTA.some((p) => p.pekan > 0);
  const ringkasan = sekolah?.ringkasan || null;

  // Jatuh kembali ke elemen pertama sumberRefleksi kalau sumberAktif belum dipilih, atau sudah
  // tidak ada lagi (mis. pindah ke periode yang cuma punya refleksi orang tua).
  const sumberEfektif = sumberRefleksi.includes(sumberAktif) ? sumberAktif : sumberRefleksi[0];
  const judulSuara = judulSectionSuara(sumberRefleksi);
  const frasaSumber = frasaSumberRefleksi(sumberRefleksi);

  // Rekomendasi sekolah-wide Kepsek: baris nyata (scope='sekolah', sudah disetujui) kalau ada,
  // fallback ke contoh sampai Gemini mengisi tabelnya. kebijakanLegacy menampung baris yang
  // sudah disetujui tapi berskema lama (tidak lolos isKebijakanReady, mis. belum punya
  // title/konkret) -- dulu baris ini hilang sama sekali (tertimpa sample), sekarang tetap
  // ditampilkan sebagai kartu sederhana lewat FollowupRibbon.
  const kebijakanReal = (tindakLanjut || []).filter((r) => r.scope === "sekolah" && isKebijakanReady(r));
  const kebijakanLegacy = (tindakLanjut || []).filter((r) => r.scope === "sekolah" && !isKebijakanReady(r));
  // Kartu contoh dihapus (keputusan pemilik produk 2026-09-01): kalau tindak lanjut periode ini
  // belum ada, yang tampil empty-state, BUKAN isi karangan bertanda "CONTOH". Penanda contoh
  // memang sudah ada dan jujur, tapi kartu berisi kalimat yang terbaca seperti rekomendasi
  // sungguhan tetap gampang dikira temuan nyata sekali orang berhenti membaca penandanya.
  const kebijakanData = kebijakanReal;
  const kebijakanKosong = kebijakanReal.length === 0 && kebijakanLegacy.length === 0;
  const showKebijakanGoals = kebijakanReal.length > 0;

  const kelasSorted = [...kelas].sort(
    (a, b) => (pct(b.ringkasan?.rata_rata_pencapaian_guru) ?? 0) - (pct(a.ringkasan?.rata_rata_pencapaian_guru) ?? 0)
  );
  const kelasTerkuat = kelasSorted[0]?.scope_id ?? "—";
  const kelasTerkuatNilai = kelasSorted[0] ? pct(kelasSorted[0].ringkasan?.rata_rata_pencapaian_guru) : null;
  const kelasPerhatianLabel = kelasSorted[kelasSorted.length - 1]?.scope_id ?? "—";

  // Angka hero SELALU dari ringkasan periode yang sedang dipilih (bukan selalu titik terbaru
  // di grafik tren), supaya filter periode di header benar-benar mengubah angka yang tampil.
  // Angka hero: ringkasan sekolah dari berkas kalau ada, kalau tidak Indeks Karakter Sekolah
  // yang dihitung database dari skornya sendiri. Sekolah berkerangka per jenjang SELALU jatuh ke
  // cadangan, karena ringkasan tingkat sekolah dari berkasnya sengaja tidak diimpor -- keenam
  // sheetnya sebenarnya ringkasan per jenjang dan akan saling menimpa.
  // nilaiGuruSekolah, bukan "rata_pencapaian_guru ?? pencapaian_guru": kolom kedua itu
  // KELENGKAPAN input, dan melompat langsung ke sana membuat sekolah yang tidak menulis
  // rata_pencapaian_guru tampil 100%. Lihat catatan tiga tingkat di karakterMeta.js.
  const nilaiRingkasan = nilaiGuruSekolah(ringkasan, aspek);
  const pakaiIndeks = nilaiRingkasan == null && indeksSekolah?.indeks != null;
  const latestValue = nilaiRingkasan ?? (indeksSekolah?.indeks ?? null);
  const latestLabel = pekanAktif ? `Pekan ${pekan} · ${periodeLabel(periode)}` : periodeLabel(periode);
  // Delta dihitung relatif ke periode yang SEDANG DIPILIH, bukan selalu titik terbaru di grafik
  // tren -- kalau periode terpilih ada di jendela tren dan punya titik sebelumnya, hitung selisihnya.
  // Saat satu pekan dipilih, delta-nya sengaja dikosongkan: angka hero berasal dari pekan itu
  // sedangkan trendPoints berisi angka bulanan, jadi selisih keduanya membandingkan dua hal
  // berbeda dan akan terbaca sebagai kenaikan/penurunan yang tidak pernah terjadi.
  const periodeIndexInTrend = trendPoints.findIndex((p) => p.periode === periode);
  const heroDelta = !pekanAktif && periodeIndexInTrend > 0 ? deltaVsPrevious(trendPoints.slice(0, periodeIndexInTrend + 1)) : null;

  // Sekolah-wide, TIDAK terpengaruh filter jenjang/kelas di bawah (kartu statistik atas selalu gambaran utuh sekolah).
  const kelasSplitAll = splitByClassify(kelas, (k) => k.ringkasan?.rata_rata_pencapaian_guru);
  const aspekSplit = splitByClassify(aspek, (a) => ringkasanAspekValue(ringkasan, a.aspek_kode, "rata_input_guru_"));

  // Filter jenjang + kelas: HANYA mempersempit daftar kelas yang ditampilkan di panel bawah, tidak pernah
  // menghitung ulang rata-rata baru dari subset hasil filter (angka itu belum pernah dihitung backend).
  const jenjangOptions = Array.from(new Set(kelas.map((k) => k.ringkasan?.jenjang).filter(Boolean)));
  const kelasOptionsForFilter = kelas.filter((k) => !filterJenjang || k.ringkasan?.jenjang === filterJenjang);
  const activeFilterCount = (filterJenjang ? 1 : 0) + (filterKelas ? 1 : 0);

  // Master-detail kelas (kelasFiltered, kelasSplit, kelasTabRows, activeKelasRow) sudah disusun di
  // atas lewat susunKelasTab, sebelum early return, supaya daftar siswa memuat kelas yang sama.

  return (
    <div className={`${styles.page} ${styles.pageFullBleed}`}>
      <AskMascot activeCategory={activeCategory} onSelect={setActiveCategory} />

      {/* ── Kategori 1: Perkembangan Kualitas dan Mutu Layanan Pendidikan ── */}
      {activeCategory === "kualitas" && (
      <div className={styles.megaCategory}>
        <div className={styles.megaCategoryHeader}>
          <h2 className={styles.megaCategoryTitle}>Perkembangan Kualitas dan Mutu Layanan Pendidikan</h2>
          <p className={styles.megaCategorySub}>
            Bagaimana perkembangan karakter anak di tiap kelas: kelas mana yang sudah baik, mana yang
            butuh dukungan tambahan, dan langkah konkret yang mengikutinya.
          </p>
        </div>

      <section className={styles.section}>
        <SectionHeading
          icon={SECTION_ICON.tren}
          eyebrow="Perjalanan sekolah · kenapa ini penting"
          title="Rata-Rata Pencapaian dan Peta Kelas"
          subtitle="Angka ini bukan rapor akhir, ini titik sekarang yang terus dipantau tiap bulan. Satu bulan turun bukan berarti mundur, yang penting arah beberapa bulan terakhir."
        />
        <div className={styles.statHeroRow}>
          <StatCardMini
            icon="📈" label={pakaiIndeks ? "Indeks Karakter Sekolah" : "Rata-rata Perkembangan Karakter Sekolah"}
            value={latestValue != null ? latestValue : "—"} unit={latestValue != null ? "%" : ""}
            sub={heroDelta
              ? `${heroDelta.direction === "up" ? "↑" : heroDelta.direction === "down" ? "↓" : "→"} ${heroDelta.value > 0 ? "+" : ""}${heroDelta.value}% dari bulan lalu`
              : `Periode ${latestLabel || "ini"}`}
            subTone={heroDelta ? (heroDelta.direction === "up" ? "aman" : heroDelta.direction === "down" ? "perhatian" : "default") : "default"}
          >
            <TrendModeSwitch value={trenMode} onChange={setTrenMode} adaPekanan={adaPekananTA} />
            {trenMode === "pekan" && adaPekananTA
              ? <TrendChart points={pekanTA} labelOf={labelTitikPekan} keyOf={(p) => p.periode + "|" + p.pekanUrut} satuanDelta="pekan" />
              : <TrendChart points={trenTA} aspek={aspek} aspekPrefix="rata_input_guru_" />}
          </StatCardMini>

          <div className={styles.statHeroSide}>
            <StatCardLandscape
              icon="🏫" label="Kelas Dipetakan" value={kelas.length}
              sub={`${kelasSplitAll.baik.length} sudah baik · ${kelasSplitAll.perhatian.length} perlu perhatian`}
              onClick={() => scrollToId("kelas-detail")}
            />
            <StatCardLandscape
              icon="🌟" label="Kelas Terkuat" value={kelasTerkuat}
              sub={kelasTerkuatNilai != null ? `Perkembangan karakter ${kelasTerkuatNilai}%` : "Belum ada data"}
              onClick={kelasTerkuat !== "—" ? () => {
                setKelasTab("baik");
                setSelectedKelasId(kelasTerkuat);
                scrollToId("kelas-detail");
              } : undefined}
            />
            <StatCardLandscape
              icon="🌱" tone="perhatian" label="Perlu Perhatian" value={kelasPerhatianLabel}
              sub={kelasPerhatianLabel !== "—"
                ? (aspekSplit.perhatian.length > 0 ? `${aspekSplit.perhatian.length} aspek turut perlu perhatian` : "Aspek karakter sekolah sudah baik")
                : "Semua kelas sudah baik"}
              subTone="perhatian"
              onClick={kelasPerhatianLabel !== "—" ? () => {
                setKelasTab("perhatian");
                setSelectedKelasId(kelasPerhatianLabel);
                scrollToId("kelas-detail");
              } : undefined}
            />
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <SectionHeading
          icon={SECTION_ICON.jenjang}
          eyebrow="Rincian per jenjang"
          title="Perkembangan Karakter per Jenjang"
          subtitle={`Tiap jenjang punya satu diagram. "Jumlah murid yang dinilai" = berapa persen murid sudah dinilai; "Rata-rata karakter" = tingkat perkembangan karakternya (0-100%), dari sisi ${frasaPenilaiJenjang(sumberRefleksi)}. Ini bukan nilai akademik. Klik satu jenjang untuk rinciannya per aspek.`}
        />
        {aspek.length === 0 && jenjang.length > 0 && (
          <p className={styles.emptyNote} style={{ marginBottom: 10 }}>
            "Rata-rata karakter" tampil "—" karena konfigurasi aspek (karakter_aspek_config) untuk sekolah ini belum diatur,
            padahal jumlah murid yang dinilai sudah terbaca. Perlu ditambahkan lewat Admin CMS sebelum angka ini bisa muncul.
          </p>
        )}
        {/* Sekolah berkerangka per jenjang: nama karakter sengaja tidak disebut di tingkat
            sekolah, karena karakter dengan nomor yang sama berbeda isinya antar jenjang. Nama
            aslinya muncul begitu satu jenjang dibuka. */}
        {perJenjang && (
          <p className={styles.emptyNote} style={{ marginBottom: 10 }}>
            Sekolah ini memakai kerangka karakter yang berbeda di tiap jenjang, jadi karakter tidak
            bisa dibandingkan lurus antar jenjang. Di tingkat sekolah karakter ditulis sebagai
            &ldquo;Karakter 1&rdquo;, &ldquo;Karakter 2&rdquo;, dan seterusnya; nama sebenarnya muncul
            saat satu jenjang dibuka.
          </p>
        )}
        <JenjangPieGrid rows={jenjang} aspekUntukJenjang={aspekUntukJenjang} onSelect={setSelectedJenjangDialog} />
      </section>

      <section className={styles.section} id="kelas-detail">
        <SectionHeading
          icon={SECTION_ICON.perbandinganKelas}
          eyebrow="Kelas mana yang perlu perhatian"
          title="Kelas: Sudah Baik vs Perlu Perhatian"
          subtitle="Kelas yang sudah baik layak dipertahankan, bukan titik berhenti. Kelas yang perlu perhatian bukan kelas yang lemah, butuh dukungan tambahan sekarang, bisa berubah periode berikutnya."
        />
        {kelasSplit.allGood && <div style={{ marginBottom: 14 }}><AllGoodBanner subject="kelas" /></div>}
        {kelasFiltered.length === 0 ? (
          <p className={styles.emptyNote}>Tidak ada kelas pada filter saat ini.</p>
        ) : (
          <div className={styles.masterDetail}>
            <div className={styles.masterList}>
              <div className={styles.masterListFilter}>
                <span className={styles.filterActiveBadge}>Filter aktif ({activeFilterCount})</span>
                <select
                  className={styles.filterSelect}
                  value={filterJenjang || ""}
                  onChange={(e) => { setFilterJenjang(e.target.value || null); setFilterKelas(null); }}
                >
                  <option value="">Semua Jenjang</option>
                  {jenjangOptions.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
                <select
                  className={styles.filterSelect}
                  value={filterKelas || ""}
                  onChange={(e) => setFilterKelas(e.target.value || null)}
                >
                  <option value="">Semua Kelas</option>
                  {kelasOptionsForFilter.map((k) => <option key={k.scope_id} value={k.scope_id}>{k.scope_id}</option>)}
                </select>
              </div>
              <div className={styles.masterListTabs}>
                <button type="button" className={`${styles.masterListTab} ${kelasTab === "semua" ? styles.masterListTabActive : ""}`} onClick={() => setKelasTab("semua")}>
                  Semua ({kelasFiltered.length})
                </button>
                <button type="button" className={`${styles.masterListTab} ${kelasTab === "baik" ? styles.masterListTabActive : ""}`} onClick={() => setKelasTab("baik")}>
                  Sudah Baik ({kelasSplit.baik.length})
                </button>
                <button type="button" className={`${styles.masterListTab} ${kelasTab === "perhatian" ? styles.masterListTabActive : ""}`} onClick={() => setKelasTab("perhatian")}>
                  Perlu Perhatian ({kelasSplit.perhatian.length})
                </button>
              </div>
              <div className={styles.masterListRows}>
                {kelasTabRows.length === 0 ? (
                  <p className={styles.emptyNote}>Tidak ada kelas di kategori ini.</p>
                ) : kelasTabRows.map((k) => {
                  const tone = classifyPencapaian(k.nilai);
                  const active = activeKelasRow?.scope_id === k.scope_id;
                  return (
                    <button
                      type="button" key={k.scope_id}
                      className={`${styles.masterListRow} ${active ? styles.masterListRowActive : ""}`}
                      onClick={() => setSelectedKelasId(k.scope_id)}
                    >
                      <span className={styles.masterListAvatar}>{k.scope_id.charAt(0)}</span>
                      <span className={styles.masterListName}>{k.scope_id}</span>
                      <span className={`${styles.masterListTone} ${tone === "baik" ? styles.tonePillAman : tone === "perlu_perhatian" ? styles.tonePillPerhatian : styles.tonePillDefault}`}>
                        {tone === "baik" ? "Sudah Baik" : tone === "perlu_perhatian" ? "Perlu Perhatian" : "Belum ada data"}
                      </span>
                      <span className={styles.masterListScore}>{k.nilai != null ? `${k.nilai}%` : "—"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.masterDetailPanel}>
              {activeKelasRow && activeMurid ? (
                <>
                  {/* Lapis 3: satu anak. Isinya komponen yang sama persis dengan panel per anak
                      milik Wali Kelas, bukan tampilan kembar. */}
                  <div className={styles.breadcrumbRow}>
                    <button type="button" className={styles.breadcrumbBack} onClick={() => setSelectedMuridId(null)}>
                      ← Kembali ke {activeKelasRow.scope_id}
                    </button>
                    <span className={styles.breadcrumbTrail}>
                      Sekolah › {activeKelasRow.scope_id} › {activeMurid.nama}
                    </span>
                  </div>
                  <MuridDetailPanel
                    sekolahId={session.school_id}
                    murid={activeMurid}
                    aspek={aspekUntukJenjang(activeMurid.jenjang)}
                    skorIndikatorRows={skorIndikatorMurid}
                    labelIndikator={(r) => labelIndikator(r.jenjang, r.aspek_kode, r.indikator_kode)}
                    pernyataanBySumber={pernyataanBySumber}
                    sumberRefleksi={sumberRefleksi}
                    pekanAktif={pekanAktif}
                    pekan={pekan}
                    periode={periode}
                  />
                </>
              ) : activeKelasRow ? (
                <>
                  <div className={styles.masterDetailHeader}>
                    <span className={styles.eyebrow}>Detail Kelas</span>
                    <h3 className={styles.masterDetailTitle}>{activeKelasRow.scope_id}</h3>
                    <p className={styles.cardSub}>Rata-rata pencapaian {activeKelasRow.nilai != null ? `${activeKelasRow.nilai}%` : "—"}</p>
                  </div>
                  {(() => {
                    const rk = activeKelasRow.ringkasan;
                    // Nama karakter diambil dari kerangka JENJANG kelas ini, bukan daftar
                    // sekolah-wide. Satu kelas selalu milik satu jenjang, jadi di sini nama
                    // aslinya memang sudah bisa dipastikan -- beda dari tingkat sekolah yang
                    // sengaja generik karena mencampur enam kerangka berbeda.
                    //
                    // Tanpa ini, panel Detail Kelas sekolah berkerangka per jenjang menulis
                    // "Karakter 1..4" padahal sekolahnya sudah mengisi namanya, dan admin
                    // mengira namanya belum tersimpan.
                    //
                    // Jenjang kelas ini dibaca dari kolom "jenjang" di sheet summary_kelas, yang
                    // ikut tersimpan apa adanya ke karakter_summary.ringkasan.
                    const jenjangKelasIni = rk?.jenjang || rk?.Jenjang || null;
                    const aspekKelasIni = aspekUntukJenjang(jenjangKelasIni);
                    const aspekItems = aspekKelasIni.map((a) => ({
                      label: a.aspek_label, icon: aspekIcon(a.aspek_label),
                      value: ringkasanAspekValue(rk, a.aspek_kode),
                    }));
                    const siswaTerbaik = parseTop5Pair(rk?.top5_siswa_tertinggi, rk?.top5_nilai_siswa_tertinggi)
                      .map((p) => ({ label: p.nama, value: pct(p.nilai) }));
                    const siswaLemah = parseTop5Pair(rk?.top5_siswa_terendah, rk?.top5_nilai_siswa_terendah)
                      .map((p) => ({ label: p.nama, value: pct(p.nilai) }))
                      .filter((p) => p.value != null && p.value < KARAKTER_PENGUATAN_CUTOFF);
                    // Indikator punya dua sumber, dan sejak 2026-09-01 yang DIUTAMAKAN adalah
                    // rata-rata indikator per kelas yang dihitung database (view
                    // karakter_indikator_kelas_avg), bukan kolom top5_indikator_* dari berkas.
                    // Urutannya sengaja dibalik dari sebelumnya.
                    //
                    // Alasannya: kolom ringkasan di berkas berulang kali terbukti tidak bisa
                    // dipercaya, dan cacatnya berganti-ganti bentuk. Terukur di berkas SD Amal
                    // Mulia (Agustus 2026):
                    //   * 14 dari 18 kelas punya indikator yang muncul di daftar terbaik DAN
                    //     terendah sekaligus, dengan angka yang jauh berbeda (95% vs 5%).
                    //   * Kelas "2 Al Farabi": daftar TERBAIK-nya sendiri berisi 25%, 13%, 13%,
                    //     11%, padahal rata-rata indikator kelas itu sesungguhnya 75-95%.
                    //   * Kelas yang sama: tiga entri di daftar terendah tidak punya field
                    //     "nilai" sama sekali, jadi nilainya undefined.
                    //   * Kelas "6 Zaid Bin Tsabit": daftar terbaik benar (95%), tapi terendahnya
                    //     15%, 13%, 10% -- skala yang berbeda.
                    //
                    // Cacat yang bentuknya berganti-ganti tidak bisa ditangkap satu penanda.
                    // Percobaan sebelumnya cuma mendeteksi kasus pertama (daftar beririsan), dan
                    // dua kasus lain lolos begitu saja.
                    //
                    // View-nya berasal dari baris skor yang SAMA dengan kartu aspek, rata-rata
                    // kelas, dan daftar siswa di panel ini. Memakainya membuat seluruh panel
                    // konsisten satu sumber; kolom ringkasan justru satu-satunya yang menyimpang.
                    // Ini tetap membaca agregat yang sudah final di database, bukan menghitung di
                    // React (butir 3 CLAUDE.md), pola yang sama dengan karakter_sekolah_indeks.
                    const indKelas = [...(indikatorByKelas?.[kelasKey(activeKelasRow.scope_id)] || [])]
                      .sort((a, b) => b.value - a.value);

                    // Cadangan: kolom berkas, dipakai HANYA kalau kelas ini tidak punya baris
                    // indikator sama sekali di database. Entri tanpa nilai yang bisa dibaca
                    // dibuang, bukan ditampilkan sebagai baris kosong.
                    const indRingkasanAtas = parseTop5Indikator(rk?.top5_indikator_terbaik)
                      .map((it) => ({ label: it.label, value: pct(it.nilai) }))
                      .filter((it) => it.value != null);
                    const indRingkasanBawah = parseTop5Indikator(rk?.top5_indikator_terendah)
                      .map((it) => ({ label: it.label, value: pct(it.nilai) }))
                      .filter((it) => it.value != null);

                    const pakaiKelas = indKelas.length > 0;
                    // Dipakai untuk menjelaskan ke admin kenapa angkanya beda dari isi berkas.
                    const ringkasanDiabaikan = pakaiKelas
                      && (indRingkasanAtas.length > 0 || indRingkasanBawah.length > 0);
                    const adaIndikator = pakaiKelas || indRingkasanAtas.length > 0;
                    // Kalau query rata-rata indikator gagal (mis. view-nya belum dibuat di
                    // database), sebut kegagalannya. "Belum ada data" untuk sesuatu yang
                    // sebenarnya gagal dimuat adalah jawaban yang salah.
                    const indikatorEmptyText = indikatorError
                      ? `Data indikator gagal dimuat: ${indikatorError}`
                      : "Belum ada data indikator.";
                    const indTerbaik = pakaiKelas ? indKelas.slice(0, 5) : indRingkasanAtas;
                    const indLemahSemua = pakaiKelas ? [...indKelas].reverse() : indRingkasanBawah;
                    const indLemah = indLemahSemua
                      .filter((it) => it.value != null && it.value < KARAKTER_PENGUATAN_CUTOFF)
                      .slice(0, 5);
                    return (
                      <div className={styles.detailRows}>
                        {/* Baris 1: skor per aspek, diurutkan dari tertinggi, semua tampil */}
                        <section>
                          <p className={styles.dialogSectionTitle}>📊 Skor per aspek (urut tertinggi)</p>
                          <ScoreBarList items={aspekItems} palet="individu" />
                        </section>

                        {/* Baris 2: dua kolom siswa */}
                        <div className={styles.detail2col}>
                          <section>
                            <p className={styles.dialogSectionTitle}>🏆 Top 5 siswa terbaik</p>
                            <ScoreBarList items={siswaTerbaik} rankByNumber palet="individu" emptyText="Belum ada data siswa." />
                          </section>
                          <section>
                            <p className={styles.dialogSectionTitle}>🌱 Top 5 siswa perlu penguatan</p>
                            {/* Kabar baik cuma boleh muncul kalau datanya memang ada. Kalau
                                daftar siswa kelas ini kosong, "semua sudah di atas 80%" adalah
                                klaim yang lahir dari data kosong, bukan dari temuan. */}
                            {siswaLemah.length > 0 ? (
                              <ScoreBarList items={siswaLemah} rankByNumber palet="individu" />
                            ) : siswaTerbaik.length > 0 ? (
                              <GoodEmptyState
                                title={`Semua siswa sudah minimal ${KARAKTER_PENGUATAN_CUTOFF}%`}
                                text="Tidak ada siswa yang perlu penguatan khusus di kelas ini periode ini."
                              />
                            ) : (
                              <ScoreBarList items={[]} emptyText="Belum ada data siswa." />
                            )}
                          </section>
                        </div>

                        {/* Baris 3: dua kolom indikator */}
                        {/* Kalau daftar indikator dari berkas ditolak karena saling bertentangan,
                            sebutkan. Angka yang tampil jadi berbeda dari isi berkas, dan admin
                            berhak tahu kenapa alih-alih mengira sistemnya yang salah hitung. */}
                        {ringkasanDiabaikan && (
                          <p className={styles.emptyNote} style={{ marginBottom: 8 }}>
                            Daftar indikator dihitung dari skor kelas ini, bukan dari kolom ringkasan
                            di berkas. Kolom itu berulang kali tidak cocok dengan skornya sendiri:
                            ada kelas yang daftar &ldquo;terbaik&rdquo;-nya berisi angka belasan
                            persen, ada yang daftar terendahnya memakai skala berbeda, dan ada entri
                            yang tidak punya nilai sama sekali. Angka di sini berasal dari baris skor
                            yang sama dengan kartu aspek dan rata-rata kelas di atas.
                          </p>
                        )}
                        <div className={styles.detail2col}>
                          <section>
                            <p className={styles.dialogSectionTitle}>⭐ Top 5 indikator terbaik</p>
                            <ScoreBarList items={indTerbaik} palet="individu" emptyText={indikatorEmptyText} />
                          </section>
                          <section>
                            <p className={styles.dialogSectionTitle}>🔧 Top 5 indikator perlu penguatan</p>
                            {/* Sama seperti kolom siswa: tanpa data indikator sama sekali, yang
                                tampil sebelumnya adalah "Semua indikator sudah di atas 80%" di
                                sebelah "Belum ada data indikator" -- dua pesan yang saling
                                bertentangan, dan yang hijau itu yang menyesatkan. */}
                            {indLemah.length > 0 ? (
                              <ScoreBarList items={indLemah} palet="individu" />
                            ) : adaIndikator ? (
                              <GoodEmptyState
                                title={`Semua indikator sudah minimal ${KARAKTER_PENGUATAN_CUTOFF}%`}
                                text={`Tidak ada indikator di bawah ${KARAKTER_PENGUATAN_CUTOFF}% di kelas ini periode ini.`}
                              />
                            ) : (
                              <ScoreBarList items={[]} emptyText={indikatorEmptyText} />
                            )}
                          </section>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Lapis 2: daftar siswa kelas ini. Klik satu nama untuk turun ke panel anak,
                      atau buka ringkasan sekelas untuk membaca semuanya sekaligus. */}
                  <section style={{ marginTop: 22 }}>
                    <div className={`${styles.ringkasanBar} ${styles.ringkasanBarSpread}`}>
                      <p className={styles.dialogSectionTitle} style={{ margin: 0 }}>👥 Siswa kelas ini</p>
                      <button
                        type="button"
                        className={styles.ringkasanCta}
                        onClick={() => setRingkasanBuka(true)}
                        disabled={muridKelas.loading || muridKelas.muridList.length === 0}
                      >
                        📋 Lihat Ringkasan Satu Kelas
                      </button>
                    </div>
                    <SiswaKelasList state={muridKelas} onSelect={setSelectedMuridId} />
                  </section>

                  {ringkasanBuka && (
                    <RingkasanKelasDialog
                      sekolahId={session.school_id}
                      judulKelas={activeKelasRow.scope_id}
                      muridList={muridKelas.muridList}
                      aspekUntukMurid={(m) => aspekUntukJenjang(m.jenjang)}
                      skorIndikator={muridKelas.skorIndikator}
                      labelIndikator={(r) => labelIndikator(r.jenjang, r.aspek_kode, r.indikator_kode)}
                      periode={periode}
                      pekanAktif={pekanAktif}
                      pekan={pekan}
                      onClose={() => setRingkasanBuka(false)}
                    />
                  )}
                </>
              ) : (
                <p className={styles.emptyNote}>Pilih kelas di daftar sebelah kiri.</p>
              )}
            </div>
          </div>
        )}
      </section>

      </div>
      )}

      {/* ── Kategori 2: Perkembangan Citra Sekolah di Mata Orang Tua ── */}
      {activeCategory === "citra" && (
      <div className={`${styles.megaCategory} ${styles.megaCategoryB}`}>
        <div className={styles.megaCategoryHeader}>
          <h2 className={styles.megaCategoryTitle}>{judulSuara.mega}</h2>
          <p className={styles.megaCategorySub}>
            Sinyal dari rumah tentang bagaimana karakter anak terlihat di luar sekolah, dan langkah
            sekolah-wide yang mengikutinya untuk memperkuat kepercayaan {frasaSumber}.
          </p>
          {catatanPekan && <p className={styles.catatanPekan}>{catatanPekan}</p>}
        </div>

        <section className={styles.section}>
          <SectionHeading
            icon={SECTION_ICON.suaraOrtu}
            eyebrow="Sinyal dari luar sekolah"
            title={judulSuara.section}
            subtitle={`Ini bukan testimoni, ini sinyal dari lingkungan rumah tentang bagaimana karakter anak terlihat di luar sekolah. Kalau banyak ${frasaSumber} menyebut hal yang sama, itu sinyal kuat untuk sekolah, bukan sekadar kumpulan pendapat pribadi.`}
          />
          <SourceSwitch sumberList={sumberRefleksi} value={sumberEfektif} onChange={setSumberAktif} />
          <VoiceBento
            sumber={sumberEfektif}
            pernyataan={pernyataanBySumber[sumberEfektif] || []}
            aspek={aspek}
            sekolahId={session.school_id}
            periodeId={periode}
          />
        </section>

      </div>
      )}

      {/* ── Kategori 3: Tindak Lanjut Sekolah di Periode Ini ── */}
      {activeCategory === "tindaklanjut" && (
      <div className={styles.megaCategory}>
        <div className={styles.megaCategoryHeader}>
          <h2 className={styles.megaCategoryTitle}>Tindak Lanjut Sekolah di Periode Ini</h2>
          <p className={styles.megaCategorySub}>
            Dari Fammi berdasarkan data periode ini, bukan keputusan final. Sebagian menyasar mutu
            layanan, sebagian menyasar citra sekolah di mata {frasaSumber}; yang perlu perhatian
            didahulukan, lalu yang tinggal dipertahankan. Tiap kartu bisa dibuka dan dibagikan ke WhatsApp.
          </p>
          {catatanPekan && <p className={styles.catatanPekan}>{catatanPekan}</p>}
        </div>

        <section className={styles.section}>
          {kebijakanKosong && (
            <BelumAdaState
              title="Belum ada tindak lanjut untuk kepala sekolah"
              text="Rekomendasi tingkat sekolah untuk periode ini belum dirumuskan dan disetujui. Kartunya muncul di sini begitu siap."
            />
          )}
          {showKebijakanGoals && <KebijakanGoals data={kebijakanData} />}
          {kebijakanLegacy.length > 0 && (
            <FollowupRibbon
              items={kebijakanLegacy.map((r) => ({ id: r.id, action: r.action, trigger: r.trigger_desc, module: "karakter", priority: r.priority }))}
            />
          )}
        </section>
      </div>
      )}

      {selectedJenjangDialog && (
        <DetailDialog
          icon={SECTION_ICON.jenjang}
          eyebrow="Detail Jenjang"
          title={selectedJenjangDialog.scope_id}
          subtitle={[
            { prefix: "rata_input_guru_", label: PENILAI_SHORT_LABEL.guru },
            ...REFLEKSI_SUMBER_URUTAN
              .filter((s) => sumberAdaDiRingkasanJenjang(selectedJenjangDialog.ringkasan, s))
              .map((s) => ({ prefix: REFLEKSI_META[s].summaryKeys.rataAspekPrefix, label: PENILAI_SHORT_LABEL[s] || REFLEKSI_META[s].satuan })),
          ]
            .map(({ prefix, label }) => `Rata-rata karakter ${persen(avgAspek(selectedJenjangDialog.ringkasan, aspekUntukJenjang(selectedJenjangDialog.scope_id), prefix))} (${label})`)
            .join(" · ")}
          onClose={() => setSelectedJenjangDialog(null)}
        >
          <section>
            <p className={styles.dialogSectionTitle}>Skor per aspek (dinilai guru)</p>
            <AspekBarList
              aspek={aspekUntukJenjang(selectedJenjangDialog.scope_id)}
              skorByAspek={Object.fromEntries(
                aspekUntukJenjang(selectedJenjangDialog.scope_id).map((a) => [a.aspek_kode, ringkasanAspekValue(selectedJenjangDialog.ringkasan, a.aspek_kode, "rata_input_guru_")])
              )}
            />
          </section>
        </DetailDialog>
      )}
    </div>
  );
}
