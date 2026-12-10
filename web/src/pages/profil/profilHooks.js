import { useEffect, useState } from "react";

/** true kalau pengguna meminta animasi dikurangi (prefers-reduced-motion). */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * Id section yang sedang paling terlihat di viewport, dipakai chip sub-navigasi.
 * Memantau elemen ber-id yang diberikan; kalau IntersectionObserver tidak ada,
 * chip pertama dianggap aktif.
 */
export function useActiveSection(ids, rootMargin = "-40% 0px -50% 0px") {
  const [active, setActive] = useState(ids[0] || null);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length) return undefined;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length) setActive(visible[0].target.id);
    }, { rootMargin, threshold: 0 });
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids.join("|"), rootMargin]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

/** Gulir halus ke elemen ber-id, dengan offset nav sticky. Hormati reduced motion. */
export function scrollKeId(id, reduced) {
  const el = document.getElementById(id);
  if (!el) return;
  const offset = 88;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  if (history.replaceState) history.replaceState(null, "", `#${id}`);
}
