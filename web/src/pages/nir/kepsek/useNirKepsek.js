// Data dashboard kepala sekolah modul nir. Akun kepala sekolah tidak membaca tabel nir_* lewat
// RLS biasa; semua isi datang dari fungsi nir_kepsek_saya (migration 20261217120000), dan
// tulis hanya lewat nir_kepsek_ubah_nama dan nir_kepsek_simpan_ttd.

import { useCallback, useEffect, useState } from "react";

const KOSONG = { status: "memuat", sekolah: null, nama: "", username: null, ttd: null, periode: [] };

/**
 * @param {object} klien klien Supabase (atau tiruan)
 */
export function useNirKepsek(klien) {
  const [d, setD] = useState(KOSONG);
  const [putaran, setPutaran] = useState(0);

  useEffect(() => {
    let batal = false;
    Promise.resolve(klien.rpc("nir_kepsek_saya")).then(
      (r) => {
        if (batal) return;
        if (r?.error) return setD({ ...KOSONG, status: "galat" });
        const x = r?.data;
        if (!x?.ok) return setD({ ...KOSONG, status: "tidak_terikat" });
        setD({
          status: "siap",
          sekolah: x.sekolah ?? null,
          nama: x.nama ?? "",
          username: x.username ?? null,
          ttd: typeof x.ttd === "string" ? x.ttd : null,
          periode: Array.isArray(x.periode) ? x.periode : [],
        });
      },
      () => !batal && setD({ ...KOSONG, status: "galat" }),
    );
    return () => {
      batal = true;
    };
  }, [klien, putaran]);

  /** Ganti nama kepala sekolah di rapor. Mengembalikan { error }. */
  const ubahNama = useCallback(async (nama) => {
    const r = await klien.rpc("nir_kepsek_ubah_nama", { p_nama: nama });
    if (!r.error) setPutaran((n) => n + 1);
    return r;
  }, [klien]);

  /** Simpan tanda tangan (data URL PNG hasil siapkanTtd). */
  const simpanTtd = useCallback(async (gambar) => {
    const r = await klien.rpc("nir_kepsek_simpan_ttd", { p_ttd: gambar });
    if (!r.error) setD((x) => ({ ...x, ttd: gambar }));
    return r;
  }, [klien]);

  const hapusTtd = useCallback(async () => {
    const r = await klien.rpc("nir_kepsek_simpan_ttd", { p_ttd: null });
    if (!r.error) setD((x) => ({ ...x, ttd: null }));
    return r;
  }, [klien]);

  const muatUlang = useCallback(() => setPutaran((n) => n + 1), []);

  return { ...d, ubahNama, simpanTtd, hapusTtd, muatUlang };
}
