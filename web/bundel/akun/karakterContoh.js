// Data contoh Rapor Karakter satu sekolah untuk bundel HTML Education & Character.
//
// Bentuk tabelnya meniru tabel dan view Supabase yang dibaca useKarakterData.js dan
// KarakterShared.jsx, supaya KepsekView dan WaliKelasView dipakai apa adanya tanpa diubah.
// Semua nama dan angka karangan. Angka agregat (ringkasan kelas/jenjang/sekolah, rata-rata
// indikator, indeks) dihitung DI SINI saat menyusun data contoh, sebagai pengganti pengolahan
// hulu; FIR sendiri tetap hanya membaca.
//
// Data disusun sekali saat halaman dibuka dengan pengacak berbenih tetap, jadi angkanya selalu
// sama setiap kali berkas dibuka.

import { KEBIJAKAN_KEPSEK, KEBIJAKAN_WALIKELAS } from "../../src/pages/karakter/dummyKebijakan";

export const SEKOLAH_ID = "sekolah-contoh";
export const SEKOLAH_NAMA = "SD Cendekia Nusantara (contoh)";
export const KELAS_WALAS = "4B";
export const PERIODE = ["2026-08", "2026-09", "2026-10", "2026-11"];

// Nama karakter dipilih supaya selaras dengan isi kartu tindak lanjut contoh di dummyKebijakan.js
// (Berbicara Yang Baik terendah dan sedikit turun, Fiqih Berwudhu terkuat, Berpikir Positif naik turun).
const ASPEK = [
  { kode: "karakter1", label: "Fiqih Berwudhu", geser: 11, gelombang: [0, 0, 1, 1] },
  { kode: "karakter2", label: "Berpikir Positif", geser: -1, gelombang: [2, -3, 3, -2] },
  { kode: "karakter3", label: "Berbicara Yang Baik", geser: -10, gelombang: [0, 1, 2, 0] },
  { kode: "karakter4", label: "Disiplin", geser: 1, gelombang: [0, 0, 1, 2] },
  { kode: "karakter5", label: "Peduli Sesama", geser: 4, gelombang: [0, 1, 1, 2] },
];

const INDIKATOR = {
  karakter1: ["Berwudhu sesuai urutan", "Menjaga kebersihan sebelum salat", "Mengingatkan teman berwudhu dengan santun"],
  karakter2: ["Mencoba lagi setelah gagal", "Melihat sisi baik dari kejadian sulit", "Menyemangati diri sendiri saat tugas berat"],
  karakter3: ["Mengucapkan tolong, maaf, dan terima kasih", "Berbicara tanpa membentak", "Mendengarkan sampai teman selesai bicara"],
  karakter4: ["Datang tepat waktu", "Mengumpulkan tugas sesuai tenggat", "Mengikuti aturan kelas tanpa diingatkan"],
  karakter5: ["Membantu teman tanpa diminta", "Berbagi alat belajar", "Menghibur teman yang sedih"],
};
const GESER_INDIKATOR = [4, -1, -4];

const KELAS = [
  ["1A", -1], ["1B", 3], ["2A", 5], ["2B", -7], ["3A", 2], ["3B", -3],
  ["4A", 4], ["4B", -5], ["5A", 6], ["5B", -2], ["6A", 1], ["6B", -8],
];

const NAMA_DEPAN = [
  "Ahmad", "Aisyah", "Bima", "Citra", "Dimas", "Dewi", "Fikri", "Fatimah", "Galih", "Hana",
  "Ilham", "Intan", "Jihan", "Kevin", "Laila", "Malik", "Nadia", "Naufal", "Putri", "Rafi",
  "Rara", "Rizky", "Salma", "Satria", "Tiara", "Umar", "Vina", "Wahyu", "Yusuf", "Zahra",
  "Alya", "Bagas", "Clarissa", "Daffa", "Elsa", "Farhan", "Gita", "Haikal", "Keisha", "Lutfi",
];
const NAMA_BELAKANG = [
  "Pratama", "Lestari", "Saputra", "Rahmawati", "Hidayat", "Maulana", "Kusuma", "Wijaya", "Nugraha", "Permata",
  "Ramadhan", "Anggraini", "Setiawan", "Fadillah", "Purnama", "Syahputra", "Utami", "Firmansyah", "Azzahra", "Prasetyo",
];

function pengacak(benih) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function slug(teks) {
  return teks.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

const rataBulat = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
const batasi = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ── Isian refleksi orang tua ────────────────────────────────────────────────────────────
const KATEGORI = [["Ucapan Terimakasih", 50], ["Harapan", 22], ["Saran dan Masukan", 18], ["Kritik", 10]];
const EMOSI = [["Sangat Positif", 30], ["Positif", 44], ["Netral", 18], ["Negatif", 7], ["Sangat Negatif", 1]];
const DUKUNGAN = [
  ["Wadah komunikasi dua arah yang lebih fleksibel (grup WhatsApp, form umpan balik, dll.)", 26],
  ["Kelas parenting tematik (misalnya: atasi tantrum, susah makan, screen time, dsb.)", 22],
  ["Konsultasi ringan dengan guru secara pribadi (jika anak punya kesulitan khusus)", 16],
  ["Panduan sederhana untuk membantu pembiasaan anak di rumah", 14],
  ["Saya belum tahu pasti, tapi ingin ikut terlibat lebih aktif bulan depan", 9],
  ["Rekomendasi aktivitas bermain yang bermakna (tanpa screen time berlebihan)", 7],
  ["Tidak ada yang saya butuhkan saat ini", 6],
];
const DISYUKURI = [
  ["Melihat Ananda mulai tumbuh kebiasaan positif (misalnya: lebih mandiri, lebih ceria)", 30],
  ["Ada perubahan kecil pada Ananda yang membuat saya terharu", 22],
  ["Guru atau sekolah menunjukkan kepedulian yang membuat saya lebih tenang", 18],
  ["Saya bersyukur karena bisa belajar lebih memahami Ananda", 12],
  ["Saya merasa terbantu karena sekolah memberi perhatian yang konsisten", 10],
  ["Saya belum merasakan hal tertentu, tapi ingin tetap berproses", 8],
];
const PESAN = {
  "Ucapan Terimakasih": [
    "Terima kasih Bu/Pak guru, {nama} sekarang berwudhu sendiri sebelum salat tanpa diingatkan.",
    "Terima kasih atas kesabaran wali kelas. {nama} lebih ceria berangkat sekolah bulan ini.",
    "Kami melihat {nama} mulai mengucapkan tolong dan terima kasih ke adiknya. Terima kasih sekolah.",
    "Terima kasih, {nama} sekarang mau merapikan mainannya sendiri setelah dipakai.",
    "Alhamdulillah {nama} sekarang bangun subuh tanpa dibangunkan. Terima kasih atas pembiasaannya.",
    "{nama} cerita senang sekali ikut piket. Di rumah jadi rajin menyapu teras.",
    "Terima kasih Bu guru, {nama} sudah tidak membentak adiknya lagi kalau kesal.",
    "Kami lihat {nama} lebih tenang kalau kalah main. Terima kasih sudah dilatih di sekolah.",
    "Sejak ada kegiatan berbagi bekal, {nama} sering menawarkan makanannya ke sepupu.",
    "Terima kasih sudah sabar. Dulu {nama} susah ditanya kabar sekolah, sekarang cerita panjang tiap sore.",
    "{nama} sekarang mengingatkan ayahnya berdoa sebelum makan. Kami ikut belajar.",
    "Terima kasih wali kelas, laporan bulan ini membantu kami tahu apa yang perlu dilatih.",
  ],
  Harapan: [
    "Semoga {nama} makin berani bertanya di kelas kalau belum paham.",
    "Harapan kami {nama} bisa lebih sabar saat bermain bersama teman.",
    "Semoga pembiasaan baik di sekolah juga terbawa ke rumah, terutama soal bicara yang santun.",
    "Semoga {nama} bisa lebih tertib waktu, terutama saat bersiap berangkat pagi.",
    "Kami berharap {nama} lebih percaya diri tampil di depan kelas.",
    "Semoga {nama} bisa lebih tenang saat menghadapi tugas yang sulit, tidak langsung menangis.",
  ],
  "Saran dan Masukan": [
    "Mungkin bisa ada catatan singkat mingguan tentang perkembangan {nama}, supaya kami bisa ikut melatih di rumah.",
    "Usul ada grup komunikasi kelas yang lebih aktif untuk info kegiatan pembiasaan.",
    "Kalau ada PR pembiasaan, mohon dikirim contohnya supaya kami tahu caranya.",
    "Bagaimana kalau ada kelas singkat untuk orang tua soal cara menegur anak tanpa membentak?",
    "Mohon jadwal kegiatan bulan depan dibagikan di awal bulan, supaya kami bisa menyesuaikan.",
    "Usul ada video pendek cara berwudhu yang diajarkan di sekolah, supaya di rumah caranya sama.",
  ],
  Kritik: [
    "Informasi kegiatan kadang datang mendadak, kami jadi kurang siap mendampingi {nama}.",
    "{nama} cerita masih ada teman yang suka berkata kasar di kelas.",
    "Pesan di grup kelas kadang terlambat dibalas, kami jadi bingung soal tugas {nama}.",
    "Antrean jemputan siang masih ramai dan kurang tertib, {nama} sering menunggu lama.",
  ],
};
const ALASAN_EMOSI = {
  "Sangat Positif": ["Senang karena punya teman baru di kelas.", "Bangga bisa hafal doa sesudah wudhu."],
  Positif: ["Menikmati kegiatan pagi di sekolah.", "Senang ikut piket kelas bersama teman."],
  Netral: ["Masih menyesuaikan dengan jadwal yang baru.", "Kadang semangat, kadang capek pulang sekolah."],
  Negatif: ["Sedang kesal karena berselisih dengan teman.", "Merasa tugas di rumah terlalu banyak."],
  "Sangat Negatif": ["Beberapa hari ini sulit diajak bercerita."],
};

function pilihBerbobot(acak, daftar) {
  const total = daftar.reduce((s, [, w]) => s + w, 0);
  let r = acak() * total;
  for (const [nilai, w] of daftar) {
    r -= w;
    if (r <= 0) return nilai;
  }
  return daftar[daftar.length - 1][0];
}

function pilihBeberapa(acak, daftar, maks) {
  const n = 1 + Math.floor(acak() * maks);
  const hasil = new Set();
  for (let i = 0; i < n * 3 && hasil.size < n; i++) hasil.add(pilihBerbobot(acak, daftar));
  return [...hasil];
}

// ── Penyusun data ───────────────────────────────────────────────────────────────────────
export function bangunDataKarakter() {
  const acak = pengacak(20261207);
  const gauss = () => {
    const u = acak() || 1e-9;
    const v = acak();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const t = {
    schools: [{ id: SEKOLAH_ID, nama: SEKOLAH_NAMA, logo_url: null, yayasan_id: null, aktif: true }],
    karakter_aspek_config: [],
    karakter_indikator_config: [],
    karakter_skor: [],
    karakter_skor_indikator: [],
    karakter_summary: [],
    karakter_indikator_kelas_avg: [],
    karakter_sekolah_indeks: [],
    karakter_pernyataan_ortu: [],
    briefing: [],
    tindak_lanjut: [],
  };

  ASPEK.forEach((a, i) => {
    t.karakter_aspek_config.push({
      sekolah_id: SEKOLAH_ID, jenjang: null, aspek_kode: a.kode, aspek_label: a.label, urutan: i + 1, identitas_kode: a.kode,
    });
    INDIKATOR[a.kode].forEach((label, j) => {
      t.karakter_indikator_config.push({
        sekolah_id: SEKOLAH_ID, jenjang: null, aspek_kode: a.kode, indikator_kode: `indikator${j + 1}`,
        indikator_label: label, urutan: i * 10 + j + 1,
      });
    });
  });

  // Murid per kelas, nama unik satu sekolah.
  const dipakai = new Set();
  const murid = [];
  KELAS.forEach(([kelas, geserKelas]) => {
    const jumlah = 22 + Math.floor(acak() * 5);
    for (let i = 0; i < jumlah; i++) {
      let nama;
      do {
        nama = `${NAMA_DEPAN[Math.floor(acak() * NAMA_DEPAN.length)]} ${NAMA_BELAKANG[Math.floor(acak() * NAMA_BELAKANG.length)]}`;
      } while (dipakai.has(nama));
      dipakai.add(nama);
      murid.push({
        murid_id: `m-${kelas}-${String(i + 1).padStart(2, "0")}`,
        nama, kelas, jenjang: `Kelas ${kelas[0]}`,
        dasar: 79 + geserKelas + gauss() * 8,
        ortuMengisi: acak() < 0.72,
      });
    }
  });

  // Skor guru per murid per karakter per bulan, plus skor orang tua untuk ringkasan.
  const skor = {}; // `${murid}|${periode}|${aspek}` -> angka (0 = belum dinilai)
  const skorOrtu = {};
  PERIODE.forEach((periode, p) => {
    murid.forEach((m) => {
      ASPEK.forEach((a) => {
        const belum = acak() < 0.02;
        const nilai = belum ? 0 : Math.round(batasi(m.dasar + a.geser + p * 1.3 + a.gelombang[p] + gauss() * 5, 35, 100));
        skor[`${m.murid_id}|${periode}|${a.kode}`] = nilai;
        if (m.ortuMengisi) {
          skorOrtu[`${m.murid_id}|${periode}|${a.kode}`] = Math.round(batasi((nilai || m.dasar) + 4 + gauss() * 6, 40, 100));
        }
        const baris = {
          sekolah_id: SEKOLAH_ID, jenjang: m.jenjang, kelas_id: m.kelas, murid_id: m.murid_id, nama_murid: m.nama,
          periode_id: periode, aspek_kode: a.kode, skor: nilai, pekan: 0, sumber: "guru",
        };
        t.karakter_skor.push(baris);
        INDIKATOR[a.kode].forEach((_, j) => {
          t.karakter_skor_indikator.push({
            ...baris,
            indikator_kode: `indikator${j + 1}`,
            skor: nilai === 0 ? 0 : Math.round(batasi(nilai + GESER_INDIKATOR[j] + gauss() * 4, 30, 100)),
          });
        });
      });
    });
  });

  const indikatorPerKelas = {};
  t.karakter_skor_indikator.forEach((r) => {
    if (r.skor > 0) (indikatorPerKelas[`${r.kelas_id}|${r.periode_id}|${r.aspek_kode}|${r.indikator_kode}`] ||= []).push(r.skor);
  });

  const rataMurid = (m, periode) => rataBulat(ASPEK.map((a) => skor[`${m.murid_id}|${periode}|${a.kode}`]).filter((v) => v > 0));
  const dinilai = (m, periode) => ASPEK.some((a) => skor[`${m.murid_id}|${periode}|${a.kode}`] > 0);

  /** Kolom ringkasan untuk sekelompok murid, meniru sheet summary_kelas/jenjang/sekolah. */
  function ringkasanUntuk(daftar, periode, tingkat) {
    const awalanGuru = tingkat === "kelas" ? "input_guru_" : "rata_input_guru_";
    const awalanOrtu = tingkat === "kelas" ? "input_orangtua_" : "rata_input_orangtua_";
    const r = {};
    const ratas = daftar.map((m) => rataMurid(m, periode)).filter((v) => v != null);
    const ortu = daftar.filter((m) => m.ortuMengisi);
    const rataOrtu = rataBulat(ortu.map((m) => rataBulat(ASPEK.map((a) => skorOrtu[`${m.murid_id}|${periode}|${a.kode}`]))));
    r.total_siswa = daftar.length;
    r.pencapaian_guru = Math.round((100 * daftar.filter((m) => dinilai(m, periode)).length) / daftar.length);
    if (tingkat === "kelas") {
      r.rata_rata_pencapaian_guru = rataBulat(ratas);
      r.pencapaian_orangtua = Math.round((100 * ortu.length) / daftar.length);
      r.rata_rata_pencapaian_orangtua = rataOrtu;
    } else {
      r.rata_pencapaian_guru = rataBulat(ratas);
      r.persentase_pencapaian_orangtua = Math.round((100 * ortu.length) / daftar.length);
      r.rata_pencapaian_orangtua = rataOrtu;
    }
    ASPEK.forEach((a) => {
      r[`${awalanGuru}${a.kode}_${slug(a.label)}`] = rataBulat(
        daftar.map((m) => skor[`${m.murid_id}|${periode}|${a.kode}`]).filter((v) => v > 0),
      );
      r[`${awalanOrtu}${a.kode}_${slug(a.label)}`] = rataBulat(ortu.map((m) => skorOrtu[`${m.murid_id}|${periode}|${a.kode}`]));
    });
    if (tingkat === "kelas") {
      const urut = daftar
        .map((m) => ({ nama: m.nama, rata: rataMurid(m, periode) }))
        .filter((m) => m.rata != null)
        .sort((x, y) => y.rata - x.rata);
      const atas = urut.slice(0, 5);
      const bawah = [...urut].reverse().slice(0, 5);
      r.top5_siswa_tertinggi = atas.map((m) => m.nama).join("\n");
      r.top5_nilai_siswa_tertinggi = atas.map((m) => `${m.rata}%`).join("\n");
      r.top5_siswa_terendah = bawah.map((m) => m.nama).join("\n");
      r.top5_nilai_siswa_terendah = bawah.map((m) => `${m.rata}%`).join("\n");
    }
    return r;
  }

  PERIODE.forEach((periode) => {
    const sekolah = ringkasanUntuk(murid, periode, "sekolah");
    t.karakter_summary.push({ sekolah_id: SEKOLAH_ID, scope: "sekolah", scope_id: SEKOLAH_ID, periode_id: periode, ringkasan: sekolah });
    t.karakter_sekolah_indeks.push({
      sekolah_id: SEKOLAH_ID, periode_id: periode, indeks: sekolah.rata_pencapaian_guru,
      jumlah_murid: murid.length, jumlah_jenjang: 6, sumber: "guru",
    });

    [...new Set(murid.map((m) => m.jenjang))].forEach((jenjang) => {
      const ringkasan = { jenjang, ...ringkasanUntuk(murid.filter((m) => m.jenjang === jenjang), periode, "jenjang") };
      t.karakter_summary.push({ sekolah_id: SEKOLAH_ID, scope: "jenjang", scope_id: jenjang, periode_id: periode, ringkasan });
    });

    KELAS.forEach(([kelas]) => {
      const daftar = murid.filter((m) => m.kelas === kelas);
      const ringkasan = { jenjang: daftar[0].jenjang, ...ringkasanUntuk(daftar, periode, "kelas") };
      t.karakter_summary.push({ sekolah_id: SEKOLAH_ID, scope: "kelas", scope_id: kelas, periode_id: periode, ringkasan });

      ASPEK.forEach((a) => {
        INDIKATOR[a.kode].forEach((_, j) => {
          const kode = `indikator${j + 1}`;
          const nilai = rataBulat(indikatorPerKelas[`${kelas}|${periode}|${a.kode}|${kode}`] || []);
          t.karakter_indikator_kelas_avg.push({
            sekolah_id: SEKOLAH_ID, jenjang: daftar[0].jenjang, kelas_id: kelas, periode_id: periode,
            aspek_kode: a.kode, indikator_kode: kode, skor: nilai,
          });
        });
      });

      t.briefing.push({
        sekolah_id: SEKOLAH_ID, modul: "karakter", scope: "kelas", scope_id: kelas, status: "disetujui", periode_id: periode,
        sumber: ["Rapor Karakter"], teks: `Ringkasan karakter kelas ${kelas} periode ${periode}.`,
      });
      KEBIJAKAN_WALIKELAS.forEach((k) => {
        t.tindak_lanjut.push({
          ...k, id: `${k.id}-${kelas}-${periode}`, sekolah_id: SEKOLAH_ID, modul: "karakter", scope: "kelas", scope_id: kelas,
          target_role: "wali_kelas", status: "disetujui", periode_id: periode, priority: k.type === "perlu_perhatian" ? "tinggi" : "sedang",
        });
      });
    });

    t.briefing.push({
      sekolah_id: SEKOLAH_ID, modul: "karakter", scope: "sekolah", scope_id: SEKOLAH_ID, status: "disetujui", periode_id: periode,
      sumber: ["Rapor Karakter"], teks: `Ringkasan karakter sekolah periode ${periode}.`,
    });
    KEBIJAKAN_KEPSEK.forEach((k) => {
      t.tindak_lanjut.push({
        ...k, id: `${k.id}-${periode}`, sekolah_id: SEKOLAH_ID, modul: "karakter", scope: "sekolah", scope_id: SEKOLAH_ID,
        target_role: "kepala_sekolah", status: "disetujui", periode_id: periode, priority: k.type === "perlu_perhatian" ? "tinggi" : "sedang",
      });
    });

    // Refleksi orang tua untuk murid yang orang tuanya mengisi.
    murid.filter((m) => m.ortuMengisi).forEach((m) => {
      const kategori = pilihBeberapa(acak, KATEGORI, 2);
      const emosi = pilihBerbobot(acak, EMOSI);
      const templat = PESAN[kategori[0]];
      const panggilan = m.nama.split(" ")[0];
      t.karakter_pernyataan_ortu.push({
        sekolah_id: SEKOLAH_ID, kelas_id: m.kelas, murid_id: m.murid_id, nama_murid: m.nama, periode_id: periode,
        pernyataan: acak() < 0.15 ? "0" : templat[Math.floor(acak() * templat.length)].replaceAll("{nama}", panggilan),
        kategori_pernyataan: kategori.join(", "),
        emosi_anak: emosi,
        alasan_emosi: ALASAN_EMOSI[emosi][Math.floor(acak() * ALASAN_EMOSI[emosi].length)],
        dukungan_dibutuhkan: pilihBeberapa(acak, DUKUNGAN, 2).join(", "),
        dukungan_lainnya: "",
        hal_disyukuri: pilihBeberapa(acak, DISYUKURI, 2).join(", "),
        sumber: "orangtua",
      });
    });
  });

  // Sekolah ini menilai bulanan (pekan 0), jadi view bulanan sama dengan tabel mentahnya dan
  // seluruh view per pekan kosong.
  t.karakter_skor_bulanan = t.karakter_skor;
  t.karakter_skor_indikator_bulanan = t.karakter_skor_indikator;
  return t;
}
