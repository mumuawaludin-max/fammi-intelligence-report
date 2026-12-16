// Salin teks ke clipboard dengan dua cadangan. Clipboard API bisa ditolak (izin browser, halaman
// tidak aman, iframe); cadangan pertama textarea + execCommand seperti salinTeks di DashboardWalas,
// dan bila itu pun gagal pemanggil menampilkan teks untuk dipilih manual (DialogSalinManual).

/** @returns {Promise<boolean>} true bila teks sudah ada di clipboard. */
export async function salinTeks(teks) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(teks);
      return true;
    }
  } catch {
    // Ditolak: lanjut ke cadangan textarea.
  }
  try {
    const t = document.createElement("textarea");
    t.value = teks;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return !!ok;
  } catch {
    return false;
  }
}
