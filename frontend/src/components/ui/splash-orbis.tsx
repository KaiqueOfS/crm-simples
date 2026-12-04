import { useEffect, useState } from "react";

const CHAVE = "orbis.splash";
const DURACAO_MS = 900;

function deveMostrar(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.classList.contains("calm")) return false;
  try {
    return window.sessionStorage.getItem(CHAVE) === null;
  } catch {
    return false;
  }
}

/**
 * Abertura com a logo: ~0,9 s, uma vez por sessão (sessionStorage), por cima
 * do app que já está carregando — não atrasa nada. Não captura toques
 * (pointer-events: none no CSS), é escondida dos leitores de tela e some
 * sozinha. Com "reduzir movimento" nem é montada.
 */
export function SplashOrbis() {
  const [visivel, setVisivel] = useState(() => {
    return deveMostrar();
  });

  useEffect(() => {
    if (!visivel) return;
    try {
      window.sessionStorage.setItem(CHAVE, "1");
    } catch {
      /* sem sessionStorage: a abertura só se repete, sem prejuízo */
    }
    const t = window.setTimeout(() => setVisivel(false), DURACAO_MS + 50);
    return () => window.clearTimeout(t);
  }, [visivel]);

  if (!visivel) return null;
  return (
    <div className="orbis-splash" aria-hidden="true">
      <img src="/logo-orbis.svg" alt="" width={96} height={96} />
    </div>
  );
}
