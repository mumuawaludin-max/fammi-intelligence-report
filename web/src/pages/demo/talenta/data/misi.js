/**
 * Misi, proyek, checkpoint, dan panduan ortu contoh untuk demo Talent & Life Design.
 * Semua isi fiktif. Teks `{anak}` diganti nama anak saat ditampilkan (lihat isiNama).
 */

/** Kerangka 4C yang diwujudkan lewat kegiatan. */
export const EMPAT_C = [
  { id: "concern", label: "Concern", arti: "Menentukan arah yang ingin dicoba." },
  { id: "control", label: "Control", arti: "Memilih sendiri dan mengambil inisiatif." },
  { id: "curiosity", label: "Curiosity", arti: "Mencoba hal baru dan mencari tahu." },
  { id: "confidence", label: "Confidence", arti: "Mengenali kemampuan yang berkembang." },
];

export function cariC(id) {
  return EMPAT_C.find((c) => c.id === id) || null;
}

/** Pilihan catatan perasaan di checkpoint harian. */
export const RASA = [
  { id: "senang", label: "Senang" },
  { id: "penasaran", label: "Penasaran" },
  { id: "biasa", label: "Biasa saja" },
  { id: "bingung", label: "Bingung" },
  { id: "lelah", label: "Lelah" },
];

/**
 * Checkpoint harian: pertanyaan singkat, refleksi, catatan perasaan, atau rencana tindakan.
 * Urutannya dipakai bergiliran dari hari ke hari. `contoh` dipakai data contoh dan tombol isi contoh.
 */
export const CHECKPOINT = [
  { id: "ulang", c: "confidence", jenis: "Refleksi", teks: "Bagian mana yang paling ingin kamu ulangi?", contoh: "Bagian saat hasilnya mulai terlihat. Aku ingin mencobanya sekali lagi.", rasa: "senang" },
  { id: "coba", c: "curiosity", jenis: "Pertanyaan singkat", teks: "Hal baru apa yang kamu coba hari ini?", contoh: "Aku mencoba cara yang berbeda dari kemarin.", rasa: "penasaran" },
  { id: "besok", c: "control", jenis: "Rencana", teks: "Satu hal kecil apa yang mau kamu kerjakan besok?", contoh: "Merapikan satu bagian yang belum selesai.", rasa: "biasa" },
  { id: "arah", c: "concern", jenis: "Refleksi", teks: "Apa yang ingin kamu bisa di akhir misi ini?", contoh: "Menyelesaikan satu karya sampai tuntas tanpa dibantu.", rasa: "senang" },
  { id: "sulit", c: "curiosity", jenis: "Catatan perasaan", teks: "Bagian mana yang terasa sulit, dan apa yang ingin kamu cari tahu?", contoh: "Bagian menjelaskan terasa sulit. Aku ingin tahu cara yang lebih mudah.", rasa: "bingung" },
  { id: "bisa", c: "confidence", jenis: "Refleksi", teks: "Apa yang sekarang bisa kamu lakukan, yang dulu belum?", contoh: "Sekarang aku bisa membagi pekerjaan jadi langkah kecil.", rasa: "senang" },
];

export function checkpointKe(urutan) {
  return CHECKPOINT[((urutan % CHECKPOINT.length) + CHECKPOINT.length) % CHECKPOINT.length];
}

/** Jumlah checkpoint yang dihitung untuk progres fase pertama. */
export const TARGET_CHECKPOINT = 10;

export const MISI = {
  "komik-sains": {
    id: "komik-sains",
    judul: "Bikin Komik Sains",
    fokus: "Menjelaskan ide lewat gambar",
    arah: ["kreatif", "cari"],
    ringkas: "Menggambar komik pendek yang menjelaskan satu peristiwa sains.",
    target: "Menyelesaikan satu komik tiga panel dalam dua minggu.",
    ilustrasi: "komik",
    // Jawaban contoh checkpoint yang sesuai proyek komik, menggantikan contoh umum di CHECKPOINT.
    contohCheckpoint: {
      ulang: "Menggambar panel kedua. Aku ingin esnya terlihat benar-benar meleleh.",
      coba: "Aku mencoba memberi panah supaya urutan panelnya jelas.",
      besok: "Menebalkan garis di panel ketiga.",
      arah: "Membuat komik yang bisa dipahami adikku tanpa aku jelaskan.",
      sulit: "Sulit menjelaskan panas. Aku ingin tahu dari mana panasnya datang.",
      bisa: "Sekarang aku bisa membagi cerita jadi tiga bagian.",
    },
    proyek: {
      id: "komik-es",
      judul: "Komik tiga panel",
      lama: "5 hari",
      ringkas: "Pilih satu peristiwa sains, gambar jadi tiga panel, minta satu orang membaca, lalu perbaiki satu panel.",
      langkah: [
        {
          id: "topik", c: "concern", judul: "Pilih topik",
          panduan: "Pilih satu peristiwa sains yang pernah kamu lihat sendiri. Makin sederhana, makin mudah digambar.",
          isian: { label: "Topik komikmu", contoh: "Es mencair" },
        },
        {
          id: "draf", c: "control", judul: "Gambar komik tiga panel",
          panduan: "Bagi ceritanya jadi awal, tengah, dan akhir. Tulis satu kalimat untuk panel tengah.",
          isian: { label: "Kalimat di panel tengah", contoh: "Es berubah jadi air." },
          bukti: "draf",
        },
        {
          id: "baca", c: "curiosity", judul: "Minta satu orang membacanya",
          panduan: "Tunjukkan komikmu tanpa menjelaskan. Catat pertanyaan yang muncul dari pembacamu.",
          isian: { label: "Pertanyaan dari pembaca", contoh: "Ibu bertanya: apa yang terjadi sebelum esnya mencair?" },
        },
        {
          id: "revisi", c: "confidence", judul: "Perbaiki satu panel",
          panduan: "Pilih satu panel untuk diperbaiki berdasarkan pertanyaan pembaca. Tulis kalimat barunya.",
          isian: { label: "Kalimat panel sesudah diperbaiki", contoh: "Es mencair saat menerima panas dari sekitarnya." },
          bukti: "revisi",
        },
      ],
      catatanContoh: {
        kaitan: "Aku menjelaskan ide sains lewat gambar, sesuai fokus yang aku pilih.",
        positif: "Pembaca paham ceritanya sesudah panel tengah aku perbaiki.",
        tantangan: "Sulit menggambar panas supaya terlihat.",
        inginUlang: "Aku ingin mencoba membuat komik lagi, kali ini enam panel.",
      },
    },
    rencanaProyek: ["Komik tiga panel", "Komik enam panel: siklus air", "Poster cerita: kenapa langit biru", "Buku mini sains untuk adik", "Pameran komik kelas"],
    panduanOrtu: {
      awal: {
        judul: "Tanyakan topik yang ingin {anak} gambar",
        kalimat: "Peristiwa apa yang menurutmu seru untuk dijadikan komik?",
        alasan: "{anak} sedang menentukan arah. Pertanyaan terbuka membantunya memilih sendiri.",
      },
      topik: {
        judul: "Tanyakan topik yang ingin {anak} gambar",
        kalimat: "Peristiwa apa yang menurutmu seru untuk dijadikan komik?",
        alasan: "{anak} sedang menentukan arah. Pertanyaan terbuka membantunya memilih sendiri.",
      },
      draf: {
        judul: "Sediakan waktu 20 menit tanpa gangguan",
        kalimat: "Mau menggambar di meja makan sesudah makan malam? Ibu temani dari dekat.",
        alasan: "{anak} sedang menggambar draf. Kesempatan yang tenang lebih berguna daripada saran.",
      },
      baca: {
        judul: "Jadi pembaca pertama komik {anak}",
        kalimat: "Boleh Ibu baca dulu tanpa kamu jelaskan? Nanti Ibu ceritakan apa yang Ibu pahami.",
        alasan: "{anak} butuh satu pembaca. Ceritakan yang dipahami, bukan menilai gambarnya.",
      },
      revisi: {
        judul: "Baca satu panel bersama {anak}",
        kalimat: "Aku paham esnya jadi air. Apa yang terjadi sebelum esnya mencair?",
        alasan: "{anak} sedang merevisi komik. Satu pertanyaan spesifik membantunya memilih bagian yang diperbaiki.",
      },
      selesai: {
        judul: "Bagikan satu pengamatan konkret",
        kalimat: "Ibu lihat panel tengahmu sekarang menjelaskan penyebabnya. Itu membuat ceritanya utuh.",
        alasan: "Proyek pertama selesai. Pengamatan yang spesifik membantu {anak} mengenali kemampuannya.",
      },
    },
    usulOrtu: [
      { judul: "Komik resep kue keluarga", deskripsi: "Gambar langkah membuat kue favorit kita jadi empat panel." },
      { judul: "Poster cara kerja pelangi", deskripsi: "Jelaskan dengan gambar untuk ditempel di kamar adik." },
    ],
  },

  "eksperimen-mini": {
    id: "eksperimen-mini",
    judul: "Pandu Eksperimen Mini",
    fokus: "Mengajak orang lain mencoba",
    arah: ["sosial", "cari"],
    ringkas: "Memandu adik atau teman melakukan satu eksperimen sederhana di rumah.",
    target: "Memandu satu eksperimen untuk satu orang dalam dua minggu.",
    ilustrasi: "eksperimen",
    proyek: {
      id: "pandu-es",
      judul: "Eksperimen es mencair",
      lama: "5 hari",
      ringkas: "Pilih satu eksperimen, siapkan langkahnya, pandu satu orang, lalu perbaiki cara menjelaskannya.",
      langkah: [
        {
          id: "topik", c: "concern", judul: "Pilih eksperimen",
          panduan: "Pilih eksperimen yang bahannya ada di rumah dan aman dilakukan.",
          isian: { label: "Eksperimen pilihanmu", contoh: "Es mana yang lebih cepat mencair: di piring atau di gelas?" },
        },
        {
          id: "draf", c: "control", judul: "Tulis langkah untuk pesertamu",
          panduan: "Tulis tiga langkah pendek yang bisa diikuti tanpa bantuanmu.",
          isian: { label: "Langkah pertama untuk peserta", contoh: "Taruh satu es di piring dan satu es di gelas." },
          bukti: "draf",
        },
        {
          id: "baca", c: "curiosity", judul: "Pandu satu orang",
          panduan: "Ajak satu orang mencoba. Catat bagian yang membuatnya bingung.",
          isian: { label: "Bagian yang membingungkan peserta", contoh: "Adik bingung kapan harus mulai menghitung waktu." },
        },
        {
          id: "revisi", c: "confidence", judul: "Perbaiki satu langkah",
          panduan: "Tulis ulang langkah yang membingungkan supaya lebih jelas.",
          isian: { label: "Langkah sesudah diperbaiki", contoh: "Nyalakan pengatur waktu tepat saat kedua es ditaruh." },
          bukti: "revisi",
        },
      ],
      catatanContoh: {
        kaitan: "Aku mengajak orang lain mencoba, sesuai fokus yang aku pilih.",
        positif: "Adik bisa mengulang eksperimennya sendiri.",
        tantangan: "Aku cenderung mengambil alih saat adik lambat.",
        inginUlang: "Aku ingin memandu eksperimen lain untuk dua orang.",
      },
    },
    rencanaProyek: ["Eksperimen es mencair", "Eksperimen air dan minyak", "Kelas kecil sains untuk tetangga", "Video panduan eksperimen", "Pekan sains keluarga"],
    panduanOrtu: {
      awal: { judul: "Tanyakan eksperimen yang ingin {anak} pandu", kalimat: "Eksperimen apa yang menurutmu seru untuk dicoba bersama adik?", alasan: "{anak} sedang menentukan arah." },
      topik: { judul: "Tanyakan eksperimen yang ingin {anak} pandu", kalimat: "Eksperimen apa yang menurutmu seru untuk dicoba bersama adik?", alasan: "{anak} sedang menentukan arah." },
      draf: { judul: "Bantu siapkan bahan, biarkan {anak} menulis langkahnya", kalimat: "Bahan apa yang perlu Ibu siapkan? Langkahnya kamu yang tentukan.", alasan: "{anak} sedang menyusun langkah. Menyiapkan bahan memberi ruang untuk inisiatifnya." },
      baca: { judul: "Jadi peserta eksperimen {anak}", kalimat: "Ibu ikuti langkahmu persis seperti yang kamu tulis, ya.", alasan: "{anak} butuh satu peserta. Ikuti tulisannya apa adanya supaya ia melihat bagian yang kurang jelas." },
      revisi: { judul: "Ceritakan satu bagian yang membingungkan", kalimat: "Tadi Ibu ragu kapan mulai menghitung. Menurutmu langkah mana yang perlu ditambah?", alasan: "{anak} sedang memperbaiki panduannya. Satu contoh nyata lebih membantu daripada daftar koreksi." },
      selesai: { judul: "Bagikan satu pengamatan konkret", kalimat: "Ibu lihat kamu menunggu adik selesai sebelum lanjut. Itu membuat adik berani mencoba.", alasan: "Proyek pertama selesai. Pengamatan spesifik membantu {anak} mengenali kemampuannya." },
    },
    usulOrtu: [
      { judul: "Ajari adik menanam kacang hijau", deskripsi: "Pandu adik dari merendam biji sampai mencatat tingginya." },
      { judul: "Jelaskan cara kerja timbangan dapur", deskripsi: "Ajak satu anggota keluarga mencoba menimbang tiga bahan." },
    ],
  },

  "rakit-alat": {
    id: "rakit-alat",
    judul: "Rakit Alat Sederhana",
    fokus: "Membuat benda yang bisa dipakai",
    arah: ["praktis", "cari"],
    ringkas: "Merakit satu alat sederhana dari bahan di rumah dan mencobanya.",
    target: "Menyelesaikan satu alat yang bisa dipakai dalam dua minggu.",
    ilustrasi: "rakit",
    proyek: {
      id: "rakit-kincir",
      judul: "Kincir angin kertas",
      lama: "5 hari",
      ringkas: "Pilih alat, rakit, coba bersama satu orang, lalu perbaiki satu bagian.",
      langkah: [
        {
          id: "topik", c: "concern", judul: "Pilih alat yang ingin dibuat",
          panduan: "Pilih alat yang bahannya ada di rumah. Ortu mencatat pilihan anak.",
          isian: { label: "Alat pilihan anak", contoh: "Kincir angin kertas" },
        },
        {
          id: "draf", c: "control", judul: "Rakit versi pertama",
          panduan: "Biarkan anak menentukan urutan merakit. Catat satu hal yang ia putuskan sendiri.",
          isian: { label: "Keputusan anak saat merakit", contoh: "{anak} memilih sedotan sebagai tiang kincir." },
          bukti: "draf",
        },
        {
          id: "baca", c: "curiosity", judul: "Coba bersama satu orang",
          panduan: "Ajak satu orang mencoba alatnya. Catat apa yang belum berjalan.",
          isian: { label: "Yang belum berjalan", contoh: "Kincir berhenti berputar saat angin pelan." },
        },
        {
          id: "revisi", c: "confidence", judul: "Perbaiki satu bagian",
          panduan: "Pilih satu bagian untuk diperbaiki dan coba lagi.",
          isian: { label: "Perbaikan yang dilakukan", contoh: "Baling-baling dipotong lebih lebar supaya mudah berputar." },
          bukti: "revisi",
        },
      ],
      catatanContoh: {
        kaitan: "{anak} membuat benda yang bisa dipakai, sesuai fokus yang kami pilih bersama.",
        positif: "Kincir berputar lebih lancar sesudah diperbaiki.",
        tantangan: "{anak} cepat kesal saat lem belum kering.",
        inginUlang: "{anak} ingin membuat perahu dari botol bekas.",
      },
    },
    rencanaProyek: ["Kincir angin kertas", "Perahu botol bekas", "Lampu baca dari kardus", "Kotak alat tulis buatan sendiri", "Pameran alat keluarga"],
    panduanOrtu: {
      awal: { judul: "Ajak {anak} memilih alat yang ingin dibuat", kalimat: "Benda apa yang ingin kamu buat sendiri minggu ini?", alasan: "{anak} sedang menentukan arah. Pilihan dari anak membuatnya lebih bertahan." },
      topik: { judul: "Ajak {anak} memilih alat yang ingin dibuat", kalimat: "Benda apa yang ingin kamu buat sendiri minggu ini?", alasan: "{anak} sedang menentukan arah. Pilihan dari anak membuatnya lebih bertahan." },
      draf: { judul: "Siapkan bahan, biarkan {anak} menentukan urutan", kalimat: "Bahannya sudah Ibu siapkan. Mau mulai dari bagian mana?", alasan: "{anak} sedang merakit. Menahan diri untuk tidak mengambil alih memberi ruang berinisiatif." },
      baca: { judul: "Coba alat {anak} bersama", kalimat: "Boleh Ibu coba? Tunjukkan cara memakainya.", alasan: "{anak} butuh satu orang yang mencoba alatnya." },
      revisi: { judul: "Tanyakan satu bagian yang ingin diperbaiki", kalimat: "Kincirnya berhenti saat angin pelan. Menurutmu bagian mana yang bisa diubah?", alasan: "{anak} sedang memperbaiki alatnya. Satu pertanyaan spesifik membantunya memilih." },
      selesai: { judul: "Bagikan satu pengamatan konkret", kalimat: "Ibu lihat kamu mencoba tiga kali sampai kincirnya berputar.", alasan: "Proyek pertama selesai. Pengamatan spesifik membantu {anak} mengenali kemampuannya." },
    },
    usulOrtu: [
      { judul: "Perbaiki rak sepatu bersama", deskripsi: "Ajak anak mengencangkan sekrup dan menata ulang rak." },
      { judul: "Buat tempat pensil dari kaleng", deskripsi: "Biarkan anak memilih bahan dan cara menghiasnya." },
    ],
  },
};

export function cariMisi(id) {
  return Object.prototype.hasOwnProperty.call(MISI, id) ? MISI[id] : null;
}

/** Ganti `{anak}` dengan nama anak. */
export function isiNama(teks, nama) {
  return String(teks || "").replaceAll("{anak}", nama);
}

const FASE = {
  3: [
    { rentang: "Bulan 1", tahap: "Sepakati fokus dan coba", c: ["concern", "control"] },
    { rentang: "Bulan 2", tahap: "Coba dan kembangkan", c: ["control", "curiosity"] },
    { rentang: "Bulan 3", tahap: "Lihat perkembangan", c: ["confidence"] },
  ],
  6: [
    { rentang: "Bulan 1", tahap: "Sepakati fokus dan coba", c: ["concern", "control"] },
    { rentang: "Bulan 2-3", tahap: "Coba dan kembangkan", c: ["control", "curiosity"] },
    { rentang: "Bulan 4-5", tahap: "Perluas ke kegiatan baru", c: ["curiosity"] },
    { rentang: "Bulan 6", tahap: "Lihat perkembangan dan screening ulang", c: ["confidence"], ulang: true },
  ],
  12: [
    { rentang: "Bulan 1", tahap: "Sepakati fokus dan coba", c: ["concern", "control"] },
    { rentang: "Bulan 2-5", tahap: "Coba dan kembangkan", c: ["control", "curiosity"] },
    { rentang: "Bulan 6", tahap: "Screening ulang pertama", c: ["confidence"], ulang: true },
    { rentang: "Bulan 7-11", tahap: "Perdalam atau ganti fokus", c: ["concern", "curiosity"] },
    { rentang: "Bulan 12", tahap: "Rangkum dan screening ulang kedua", c: ["confidence"], ulang: true },
  ],
};

/** Rencana misi menurut fokus dan durasi paket: tiap fase membawa satu proyek dari daftar misi. */
export function rencanaMisi(misiId, durasi) {
  const misi = cariMisi(misiId);
  const fase = FASE[durasi] || FASE[3];
  if (!misi) return [];
  return fase.map((f, i) => ({ ...f, proyek: misi.rencanaProyek[Math.min(i, misi.rencanaProyek.length - 1)], aktif: i === 0 }));
}

/** Langkah proyek yang sedang dikerjakan: langkah pertama yang belum selesai, null bila semua selesai. */
export function langkahAktif(misi, catatanProyek) {
  if (!misi) return null;
  return misi.proyek.langkah.find((l) => !catatanProyek?.selesai?.[l.id]) || null;
}
