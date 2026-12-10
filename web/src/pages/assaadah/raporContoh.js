/**
 * Data CONTOH Rapor Yayasan Islam Assa'adah, disalin dari kanvas desain pemilik produk
 * ("Slide Yayasan v2", 2026-12-10). Angka di sini belum diolah dari berkas sekolah: tampilannya
 * selalu membawa penanda Data contoh (`contoh: true`). Begitu berkas asli masuk, dataset hasil
 * olahan mengikuti bentuk yang sama persis dan diperiksa `periksaLaporan` di raporAturan.js.
 *
 * Bentuk satu halaman:
 *   judul, tahunAjaran (chip kalender, boleh kosong),
 *   kpi: 1-3 butir { ikon, nilai (teks apa adanya), label, nada, chip: { teks, nada, ikon } },
 *   kpiCatatan: { ikon, teks } opsional,
 *   temuan: { label, teks } atau { label, butir: [] },
 *   panel: dua panel, jenis "unit" | "kolom" | "batang" | "status" | "agenda".
 * Halaman Keluarga memakai tata letak sendiri (`tata: "keluarga"`): tanpa kpi, temuan, dan panel;
 * isinya di `keluarga` (grafik pengisian, dua sorotan salat, tabel bulanan, catatan).
 *
 * Nada: ungu, aman, perhatian, bahaya, netral, emas; batang juga ungu-sedang, ungu-muda,
 * perhatian-muda. Nada ditentukan pengolah data, bukan dihitung di tampilan.
 */
export const RAPOR_CONTOH = {
  contoh: true,
  yayasan: { nama: "Yayasan Islam Assa'adah", singkat: "Assa'adah" },
  periode: { id: "2026-12", label: "Desember 2026" },
  periodeTersedia: [{ id: "2026-12", label: "Desember 2026" }],
  halaman: {
    ringkasan: {
      judul: "Ringkasan Kondisi Yayasan",
      tahunAjaran: null,
      kpi: [
        { ikon: "hati", nilai: "100%", label: "Karakter TKIT", nada: "ungu", chip: { teks: "13 dari 13 Siswa", nada: "aman", ikon: "cek" } },
        { ikon: "buku", nilai: "90,1", label: "Nilai SDIT", nada: "ungu", chip: { teks: "Harian 90,8 · Ujian 88,5", nada: "aman", ikon: "cek" } },
        { ikon: "bendera", nilai: "3", label: "Perlu perhatian", nada: "bahaya", chip: { teks: "TK 0 · SD 3", nada: "bahaya", ikon: "orang" } },
      ],
      kpiCatatan: { ikon: "siswa", teks: "39 siswa · TKIT 13 · SDIT 26" },
      temuan: {
        label: "Temuan Utama",
        teks: "Seluruh 13 siswa TKIT mencapai Muncul pada 160 indikator karakter semester ini. Akademik SDIT kuat di nilai harian, tetapi nilai ujian IPAS kelas 3 hanya 73,4 padahal nilai hariannya 92,3. Selisih inilah yang paling perlu dibahas yayasan bulan ini.",
      },
      panel: [
        {
          jenis: "unit",
          kode: "TK",
          nama: "TKIT Assa'adah",
          sub: "13 siswa · TA 2026/2027 · Semester 1",
          status: { teks: "Baik", nada: "aman" },
          baris: [
            { label: "Tidak Ada Laporan Akademik", nilai: null, teks: "–", nada: "netral" },
            { label: "Persentase Pencapaian Karakter", nilai: 100, teks: "100%", nada: "aman" },
          ],
        },
        {
          jenis: "unit",
          kode: "SD",
          nama: "SDIT Assa'adah",
          sub: "26 siswa · TA 2025/2026 · Semester Genap",
          status: { teks: "Perlu Perhatian", nada: "perhatian" },
          baris: [
            { label: "Persentase Pencapaian Akademik", nilai: 90, teks: "90%", nada: "aman" },
            { label: "Persentase Pencapaian Karakter", nilai: 84, teks: "84%", nada: "aman" },
          ],
        },
      ],
    },

    "karakter-tk": {
      judul: "Pencapaian Karakter PG/TKIT Assa'adah",
      tahunAjaran: "TA 2026/27 · Smt 1",
      kpi: [
        { ikon: "hati", nilai: "100%", label: "Karakter TKIT", nada: "ungu", chip: { teks: "13 dari 13 Siswa", nada: "aman", ikon: "cek" } },
        { ikon: "ceklis", nilai: "160", label: "Indikator Dinilai", nada: "ungu", chip: { teks: "15 Capaian", nada: "aman", ikon: "cabang" } },
        { ikon: "rapor", nilai: "2.080", label: "Nilai Terisi", nada: "ungu", chip: { teks: "Lengkap", nada: "aman", ikon: "cek" } },
      ],
      temuan: {
        label: "Temuan Karakter",
        teks: "Semua indikator di tiga elemen sudah Muncul pada 13 siswa. Penilaian paling banyak ada di Jati Diri (62 indikator), terutama perilaku positif dan peran diri.",
      },
      panel: [
        {
          jenis: "kolom",
          ikon: "tren",
          judul: "Tren 12 Bulan Karakter TKIT",
          kolom: [
            ...["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov"].map((label) => ({ label, nilai: null, teks: "0" })),
            { label: "Des", nilai: 100, teks: "100", sorot: true },
          ],
        },
        {
          jenis: "batang",
          ikon: "grafik",
          judul: "Indikator Muncul per Elemen",
          baris: [
            { label: "Literasi dan STEAM", nilai: 100, teks: "100%", nada: "aman", chip: { teks: "52 Indikator", nada: "aman" } },
            { label: "Jati Diri", nilai: 100, teks: "100%", nada: "aman", chip: { teks: "62 Indikator", nada: "aman" } },
            { label: "Nilai Agama dan Budi Pekerti", nilai: 100, teks: "100%", nada: "aman", chip: { teks: "46 Indikator", nada: "aman" } },
          ],
        },
      ],
    },

    "karakter-sd": {
      judul: "Pencapaian Karakter SDIT Assa'adah",
      tahunAjaran: "TA 2025/26 · Genap",
      kpi: [
        { ikon: "hati", nilai: "84%", label: "Kebiasaan Baik", nada: "ungu", chip: { teks: "Jun 88%", nada: "aman", ikon: "naik" } },
        { ikon: "sikap", nilai: "92%", label: "Sikap dan Praktik BPI", nada: "ungu", chip: { teks: "6 Butir", nada: "ungu", ikon: "daftar" } },
        { ikon: "gawai", nilai: "56%", label: "Tanpa Gadget", nada: "perhatian", chip: { teks: "Terendah", nada: "perhatian", ikon: "awas" } },
      ],
      temuan: {
        label: "Temuan Karakter",
        teks: "Kebiasaan baik naik dari 83% di Desember menjadi 88% di Juni. Kebiasaan pagi hampir sempurna; gadget, membaca, dan olahraga masih menjadi PR bersama orang tua.",
      },
      panel: [
        {
          jenis: "kolom",
          ikon: "tren",
          judul: "Tren Kebiasaan Baik Semester Genap",
          kolom: [
            { label: "Des", nilai: 83, teks: "83" },
            { label: "Jan", nilai: 84, teks: "84" },
            { label: "Feb", nilai: 83, teks: "83" },
            { label: "Mar", nilai: 80, teks: "80" },
            { label: "Apr", nilai: 85, teks: "85" },
            { label: "Mei", nilai: 84, teks: "84" },
            { label: "Jun", nilai: 88, teks: "88", sorot: true },
          ],
        },
        {
          jenis: "batang",
          ikon: "grafik",
          judul: "Kebiasaan Terkuat dan Terlemah",
          baris: [
            { label: "Mandi Pagi", nilai: 98, teks: "98%", nada: "aman", chip: { teks: "+2 Poin", nada: "aman" } },
            { label: "Gosok Gigi", nilai: 97, teks: "97%", nada: "aman", chip: { teks: "+3 Poin", nada: "aman" } },
            { label: "Membaca Buku", nilai: 71, teks: "71%", nada: "perhatian", chip: { teks: "+7 Poin", nada: "aman" } },
            { label: "Tidak Bermain Gadget", nilai: 56, teks: "56%", nada: "bahaya", chip: { teks: "+15 Poin", nada: "aman" } },
          ],
        },
      ],
    },

    akademik: {
      judul: "Pencapaian Akademik di PG/TKIT dan SDIT Assa'adah",
      tahunAjaran: "TA 2025/26 · Genap",
      kpi: [
        { ikon: "lab", nilai: "73,4", label: "Ujian IPAS", nada: "bahaya", chip: { teks: "Harian 92,3", nada: "bahaya", ikon: "turun" } },
        { ikon: "buku", nilai: "90,1", label: "Nilai SDIT", nada: "ungu", chip: { teks: "11 Mapel", nada: "ungu", ikon: "buku" } },
        { ikon: "mata", nilai: "0%", label: "Akademik TKIT", nada: "netral", chip: { teks: "Belum Ada Data", nada: "netral", ikon: "info" } },
      ],
      temuan: {
        label: "Temuan Pembelajaran",
        teks: "Di mapel lain, nilai harian dan ujian hanya selisih 0 sampai 5 poin. IPAS turun 18,9 poin saat ujian. Data akademik TKIT belum tersedia.",
      },
      panel: [
        {
          jenis: "batang",
          ikon: "toga",
          judul: "Nilai Ujian SDIT Kelas 3",
          baris: [
            { label: "Bahasa Indonesia", nilai: 89.9, teks: "89,9", nada: "aman" },
            { label: "PAI", nilai: 88.9, teks: "88,9", nada: "aman" },
            { label: "Matematika", nilai: 86.1, teks: "86,1", nada: "aman" },
            { label: "IPAS", nilai: 73.4, teks: "73,4", nada: "bahaya" },
          ],
        },
        {
          jenis: "batang",
          ikon: "wajah",
          judul: "Materi BSH ke Atas TKIT",
          catatan: "Belum ada data",
          baris: [
            { label: "Hafalan Surat", nilai: null, teks: "0%", nada: "netral" },
            { label: "Al-Qur'an (Ummi)", nilai: null, teks: "0%", nada: "netral" },
            { label: "Fonik", nilai: null, teks: "0%", nada: "netral" },
            { label: "Hafalan Hadits", nilai: null, teks: "0%", nada: "netral" },
          ],
        },
      ],
    },

    keluarga: {
      tata: "keluarga",
      judul: "Pencatatan Orang Tua di Rumah SDIT Assa'adah",
      tahunAjaran: "TA 2025/26 · Genap",
      keluarga: {
        kepala: [
          { ikon: "keluarga", judul: "Pencatatan di Rumah", sub: "Pengamatan Orang Tua · Kelas 3 Ibnu Khaldun" },
          { ikon: "tangan", judul: "Pencapaian 100%", sub: "26 dari 26 Keluarga Mengisi" },
        ],
        kolom: [
          { label: "Des", nilai: 20, teks: "20" },
          { label: "Jan", nilai: 25, teks: "25" },
          { label: "Feb", nilai: 22, teks: "22" },
          { label: "Mar", nilai: 26, teks: "26" },
          { label: "Apr", nilai: 24, teks: "24" },
          { label: "Mei", nilai: 26, teks: "26" },
          { label: "Jun", nilai: 26, teks: "26", sorot: true },
        ],
        sorotan: [
          {
            ikon: "masjid",
            judul: "Salat Wajib",
            nilai: "95%",
            sub: "Pencapaian di Rumah",
            nada: "aman",
            rincian: [
              { label: "Subuh", teks: "95%" },
              { label: "Dzuhur", teks: "97%" },
              { label: "Ashar", teks: "95%" },
              { label: "Magrib", teks: "96%" },
              { label: "Isya", teks: "92%" },
            ],
          },
          { ikon: "matahari", judul: "Salat Duha", nilai: "84%", sub: "Pencapaian di Rumah", nada: "perhatian", cincin: 84 },
        ],
        bulanan: [
          {
            label: "Salat Wajib per Bulan",
            sel: [
              { label: "Des", teks: "94%", nada: "aman" },
              { label: "Jan", teks: "96%", nada: "aman" },
              { label: "Feb", teks: "97%", nada: "aman" },
              { label: "Mar", teks: "95%", nada: "aman" },
              { label: "Apr", teks: "94%", nada: "aman" },
              { label: "Mei", teks: "94%", nada: "aman" },
              { label: "Jun", teks: "96%", nada: "aman" },
            ],
          },
          {
            label: "Salat Duha per Bulan",
            sel: [
              { label: "Des", teks: "78%", nada: "perhatian" },
              { label: "Jan", teks: "86%", nada: "aman" },
              { label: "Feb", teks: "86%", nada: "aman" },
              { label: "Mar", teks: "73%", nada: "bahaya" },
              { label: "Apr", teks: "87%", nada: "aman" },
              { label: "Mei", teks: "83%", nada: "perhatian" },
              { label: "Jun", teks: "93%", nada: "aman" },
            ],
          },
        ],
        catatan: { ikon: "jempol", teks: "20 dari 26 siswa salat wajibnya ≥95%. Duha paling rendah di Maret (73%), lalu pulih menjadi 93% di Juni." },
      },
    },

    unit: {
      judul: "Penilaian Elemen PG/TKIT Assa'adah",
      tahunAjaran: "TA 2026/27 · Smt 1",
      kpi: [
        { ikon: "pohon", nilai: "62", label: "Indikator Jati Diri", nada: "ungu", chip: { teks: "Elemen Terbanyak", nada: "ungu", ikon: "bintang" } },
        { ikon: "laptop", nilai: "3", label: "Indikator Teknologi", nada: "ungu", ikonNada: "perhatian", chip: { teks: "Paling Tipis", nada: "perhatian", ikon: "info" } },
        { ikon: "rapor", nilai: "100%", label: "Rekap Semester TK", nada: "ungu", ikonNada: "aman", chip: { teks: "2.080 Nilai", nada: "aman", ikon: "cek" } },
      ],
      temuan: {
        label: "Temuan Unit",
        teks: "Dari 160 indikator TKIT, porsi terbesar ada di Jati Diri (39%), lalu Literasi dan STEAM (32%) dan Nilai Agama (29%). Capaian teknologi hanya punya 3 indikator dan menghargai alam 4, sehingga cakupannya paling tipis.",
      },
      panel: [
        {
          jenis: "batang",
          ikon: "cincin",
          judul: "Sebaran Indikator TKIT",
          baris: [
            { label: "Jati Diri", nilai: 39, teks: "62 Indikator · 39%", nada: "ungu" },
            { label: "Literasi dan STEAM", nilai: 32, teks: "52 Indikator · 32%", nada: "ungu-sedang" },
            { label: "Nilai Agama dan Budi Pekerti", nilai: 29, teks: "46 Indikator · 29%", nada: "ungu-muda" },
          ],
          kaki: { ikon: "info", teks: "160 indikator · 15 capaian · 3 elemen" },
        },
        {
          jenis: "batang",
          ikon: "daftar",
          judul: "Capaian Terbanyak dan Tersedikit",
          maks: 27,
          baris: [
            { label: "Perilaku Positif dan Peran Diri", nilai: 27, teks: "27", nada: "ungu" },
            { label: "Mengenal Ajaran Agama", nilai: 15, teks: "15", nada: "ungu-sedang" },
            { label: "Menghargai Alam", nilai: 4, teks: "4", nada: "perhatian-muda" },
            { label: "Teknologi", nilai: 3, teks: "3", nada: "perhatian-muda" },
          ],
        },
      ],
    },

    risiko: {
      judul: "Mutu Data Penilaian PG/TKIT Assa'adah",
      tahunAjaran: "TA 2026/27 · Smt 1",
      kpi: [
        { ikon: "tabel", nilai: "0/15", label: "Daya Serap Terisi", nada: "bahaya", chip: { teks: "Belum Dihitung", nada: "bahaya", ikon: "galat" } },
        { ikon: "grafik", nilai: "100%", label: "Nilai Seragam", nada: "perhatian", chip: { teks: "Tidak Ada TM/PB", nada: "perhatian", ikon: "info" } },
      ],
      temuan: {
        label: "Peringatan Dini",
        teks: "Rekap semester lengkap, tetapi daya serap belum dihitung dan semua nilai seragam. Akibatnya yayasan belum bisa melihat siswa atau capaian yang perlu dukungan.",
      },
      panel: [
        {
          jenis: "kolom",
          ikon: "grafik",
          judul: "Sebaran Nilai Rekap Semester",
          lebar: true,
          kolom: [
            { label: "TM · Tidak Muncul", nilai: 0, teks: "0" },
            { label: "PB · Perlu Berlatih", nilai: 0, teks: "0" },
            { label: "M · Muncul", nilai: 2080, teks: "2.080", sorot: true },
          ],
        },
        {
          jenis: "status",
          ikon: "papan",
          judul: "Status Penanganan",
          baris: [
            { label: "Daya serap 15 capaian kosong", chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
            { label: "Rumus daya serap salah", chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
            { label: "2 indikator tanpa kode", chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
            { label: "Nilai seragam perlu verifikasi guru", chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
          ],
        },
      ],
    },

    strategis: {
      judul: "Program Al-Qur'an SDIT Assa'adah",
      tahunAjaran: "TK 2026/27 · SD 2025/26",
      kpi: [
        { ikon: "buku", nilai: "81%", label: "Lulus Ummi Jilid 6", nada: "ungu", chip: { teks: "21 dari 26 Siswa", nada: "ungu", ikon: "cek" } },
        { ikon: "quran", nilai: "100%", label: "Hafal Juz 30", nada: "aman", chip: { teks: "26 Siswa", nada: "aman", ikon: "bintang" } },
        { ikon: "piala", nilai: "26/26", label: "Khatam Tilawah", nada: "emas", chip: { teks: "8 Lebih dari 3 Kali", nada: "perhatian", ikon: "medali" } },
      ],
      temuan: {
        label: "Layak Diangkat",
        teks: "Seluruh siswa kelas 3 SDIT hafal juz 30 dan 8 dari 10 lulus Ummi jilid 6. Kalimat ini siap dipakai untuk publikasi; cerita siswa tertentu menunggu izin orang tua.",
      },
      panel: [
        {
          jenis: "batang",
          ikon: "quran",
          judul: "BPI Al-Qur'an · Khatam Tilawah Kelas 3",
          maks: 26,
          baris: [
            { label: "1 kali", nilai: 12, teks: "12 siswa", nada: "ungu-muda" },
            { label: "2 kali", nilai: 1, teks: "1 siswa", nada: "ungu-sedang" },
            { label: "3 kali", nilai: 5, teks: "5 siswa", nada: "ungu-sedang" },
            { label: "Lebih dari 3 kali", nilai: 8, teks: "8 siswa", nada: "ungu" },
          ],
          labelNada: "ungu",
        },
        {
          jenis: "batang",
          ikon: "program",
          judul: "Program Pendukung",
          baris: [
            { label: "Praktik Ibadah TKIT", nilai: 100, teks: "100%", nada: "aman", chip: { teks: "13/13 Siswa", nada: "aman" } },
            { label: "Membaca Buku di Rumah", nilai: 71, teks: "71%", nada: "perhatian-muda", chip: { teks: "Perlu Dikuatkan", nada: "perhatian" } },
          ],
          kaki: { ikon: "info", teks: "Perubahan teramati, belum tentu karena program" },
        },
      ],
    },

    keputusan: {
      judul: "Tindak Lanjut Yayasan",
      tahunAjaran: "TK 2026/27 · SD 2025/26",
      kpi: [
        { ikon: "lab", nilai: "73,4", label: "IPAS Kelas 3", nada: "bahaya", chip: { teks: "Kepala SDIT", nada: "bahaya", ikon: "orang" } },
        { ikon: "gawai", nilai: "56%", label: "Hari Tanpa Gadget", nada: "emas", chip: { teks: "Kepala SDIT", nada: "perhatian", ikon: "orang" } },
        { ikon: "centang", nilai: "0", label: "Isu Nilai TKIT", nada: "aman", chip: { teks: "Semua Muncul", nada: "aman", ikon: "cek" } },
      ],
      temuan: {
        label: "Isu Prioritas Yayasan",
        butir: [
          "Tinjau pembelajaran IPAS kelas 3",
          "Gerakan rumah: kurangi gadget, tambah membaca",
          "Lengkapi daya serap dan perbaiki rumusnya",
        ],
      },
      panel: [
        {
          jenis: "batang",
          ikon: "fokus",
          judul: "Ibadah Tepat Waktu",
          baris: [
            { label: "Doa dalam Kegiatan · TKIT", nilai: 100, teks: "100%", nada: "aman" },
            { label: "Salat Duha · SDIT", nilai: 84, teks: "84%", nada: "perhatian-muda" },
          ],
        },
        {
          jenis: "agenda",
          ikon: "kalender",
          judul: "Agenda Rapat Januari",
          baris: [
            { ikon: "lab", nada: "bahaya", label: "Hasil tinjauan IPAS", chip: { teks: "Isu 1", nada: "bahaya" } },
            { ikon: "keluarga", nada: "perhatian", label: "Rencana gerakan rumah bersama orang tua", chip: { teks: "Isu 2", nada: "perhatian" } },
            { ikon: "grafik", nada: "ungu", label: "Persiapan survei kepuasan orang tua", chip: { teks: "Fase Berikutnya", nada: "ungu" } },
          ],
        },
      ],
    },
  },
};
