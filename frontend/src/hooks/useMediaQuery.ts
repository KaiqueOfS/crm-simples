import { useSyncExternalStore } from "react";

/** Acompanha uma media query (ex.: "(min-width: 1024px)") e re-renderiza quando ela muda. */
export function useMediaQuery(consulta: string): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(consulta);
      m.addEventListener("change", aviso);
      return () => m.removeEventListener("change", aviso);
    },
    () => window.matchMedia(consulta).matches,
    () => false,
  );
}
