// Memuat rapor orang tua lewat satu RPC publik nir_rapor_publik (arsitektur 4.1, 8.1).
// Token yang bentuknya salah tidak dikirim ke server: langsung keadaan tidak berlaku, sama
// dengan jawaban server untuk token yang tidak dikenal (K06). Tidak ada penyimpanan di perangkat.

import { useCallback, useEffect, useState } from "react";
import { tokenSah } from "../bersama/tautan.js";
import { keadaanDariJawaban } from "./raporAlat.js";

/**
 * @param {{ rpc: Function }} klien klien Supabase anon (atau tiruan di pratinjau)
 * @param {string|null} token
 * @returns {{ keadaan: 'memuat'|'siap'|'tidak_berlaku'|'batas_laju'|'gagal', rapor: object|null, muatUlang: () => void }}
 */
export function useRaporPublik(klien, token) {
  // Hasil disimpan bersama kunci permintaannya; hasil dengan kunci lain berarti masih memuat.
  const [hasil, setHasil] = useState({ kunci: null, keadaan: "memuat", rapor: null });
  const [putaran, setPutaran] = useState(0);
  const sah = tokenSah(token);
  const kunci = `${token}|${putaran}`;

  useEffect(() => {
    if (!sah) return undefined;
    let batal = false;
    Promise.resolve()
      .then(() => klien.rpc("nir_rapor_publik", { p_token: token }))
      .then(
        (jawaban) => {
          if (batal) return;
          const keadaan = keadaanDariJawaban(jawaban ?? {});
          setHasil({ kunci, keadaan, rapor: keadaan === "siap" ? jawaban.data : null });
        },
        () => {
          if (!batal) setHasil({ kunci, keadaan: "gagal", rapor: null });
        },
      );
    return () => {
      batal = true;
    };
  }, [klien, token, sah, kunci]);

  const muatUlang = useCallback(() => setPutaran((n) => n + 1), []);
  if (!sah) return { keadaan: "tidak_berlaku", rapor: null, muatUlang };
  if (hasil.kunci !== kunci) return { keadaan: "memuat", rapor: null, muatUlang };
  return { keadaan: hasil.keadaan, rapor: hasil.rapor, muatUlang };
}
