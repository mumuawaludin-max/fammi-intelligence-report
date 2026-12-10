// Data CONTOH khusus dev server (/buku?contoh=1), untuk memeriksa tampilan sebelum migration
// 20261210100000 dijalankan. Tidak pernah dimuat di produksi: bukuData.js hanya mengimpor berkas
// ini di balik import.meta.env.DEV. Isinya cerminan seed migration 20261210100000 ditambah
// 20261210110000: enam judul bawaan dengan PDF asli dan sampul dari web/public/buku-bawaan/.

export const SERI_CONTOH = [
  { kode: "komunikasi", nama: "Seri Komunikasi", warna: "biru", urutan: 1, deskripsi: "Melatih anak memahami pentingnya komunikasi dan menyampaikan pikiran serta pendapat dengan bijak." },
  { kode: "bullying", nama: "Seri Bullying", warna: "merah", urutan: 2, deskripsi: "Bagian dari seri Masalah Kesehatan dan Keselamatan Anak: memahami, mengenali, dan mencegah perundungan." },
  { kode: "pubertas", nama: "Seri Pubertas", warna: "teal", urutan: 3, deskripsi: "Membekali orang tua memahami fase pubertas dan mendampingi perubahan fisik serta psikologis anak." },
];

const dasar = { penulis: "Tim Fammi", format: "Ebook PDF", harga: null, isbn: null, status_isbn: "Dalam proses pengajuan ISBN", tahun_terbit: 2026, boleh_unduh: true, updated_at: "2026-12-10" };
const bawaan = (slug) => ({ pdf_path: `/buku-bawaan/pdf/${slug}.pdf`, cover_path: `/buku-bawaan/sampul/${slug}.webp` });

export const BUKU_CONTOH = [
  { ...dasar, ...bawaan("memahami-apa-itu-komunikasi"), id: "c1", slug: "memahami-apa-itu-komunikasi", judul: "Memahami Apa Itu Komunikasi", seri_kode: "komunikasi", bagian: 1, halaman: 12, urutan: 1,
    sinopsis: "Mengenalkan arti kemampuan komunikasi dan mengapa keterampilan ini penting bagi tumbuh kembang serta keterampilan sosial anak, lengkap dengan panduan praktik dan PR untuk anak." },
  { ...dasar, ...bawaan("menyampaikan-isi-kepala"), id: "c2", slug: "menyampaikan-isi-kepala", judul: "Menyampaikan Isi Kepala", seri_kode: "komunikasi", bagian: 2, halaman: 14, urutan: 2,
    sinopsis: "Panduan melatih anak menyampaikan pikiran dan pendapat secara bijak: berbahasa positif, berani berpendapat, serta memperhatikan intonasi, ekspresi, dan bahasa tubuh." },
  { ...dasar, ...bawaan("jangan-berasumsi-pahami-bullying"), id: "c3", slug: "jangan-berasumsi-pahami-bullying", judul: "Jangan Berasumsi: Ini Pentingnya Pahami Bullying", seri_kode: "bullying", bagian: 1, halaman: 10, urutan: 3,
    sinopsis: "Membahas pengertian bullying, empat jenisnya (fisik, verbal, relasional, dan siber), faktor penyebab, serta dampaknya bagi anak, disertai praktik diskusi dan latihan empati." },
  { ...dasar, ...bawaan("jangan-telat-sadari-ciri-anak-alami-bullying"), id: "c4", slug: "jangan-telat-sadari-ciri-anak-alami-bullying", judul: "Jangan Telat Sadari Ciri Anak Alami Bullying", seri_kode: "bullying", bagian: 2, halaman: 7, urutan: 4,
    sinopsis: "Membantu orang tua mengenali tanda-tanda anak yang mengalami perundungan sejak dini, dari perubahan perilaku, emosi, hingga tanda fisik, beserta langkah pengecekannya." },
  { ...dasar, ...bawaan("pubertas-adalah-fase"), id: "c5", slug: "pubertas-adalah-fase", judul: "Pubertas adalah Fase", seri_kode: "pubertas", bagian: 1, halaman: 10, urutan: 5,
    sinopsis: "Meluruskan salah kaprah seputar pubertas dan menjelaskan perubahan fisik serta psikologis pada anak perempuan dan laki-laki, termasuk pubertas dini dan terlambat." },
  { ...dasar, ...bawaan("jadi-pendidik-pendamping-evaluator-anak-puber"), id: "c6", slug: "jadi-pendidik-pendamping-evaluator-anak-puber", judul: "Jadi Pendidik, Pendamping, Evaluator Anak Puber", seri_kode: "pubertas", bagian: 2, halaman: 11, urutan: 6,
    sinopsis: "Peran orang tua mendampingi anak melewati pubertas: menjaga kebersihan diri, pola makan dan aktivitas fisik, citra tubuh, hingga menghadapi perubahan suasana hati." },
];
