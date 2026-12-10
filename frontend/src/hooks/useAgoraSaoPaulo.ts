import { useEffect, useState } from "react";
import { agoraEmSaoPaulo, type AgoraSP } from "@/lib/relogioMeuDia";

/**
 * Relógio de São Paulo atualizado a cada segundo, alinhado à virada do
 * segundo. Para quando a aba fica oculta (sem trabalho em segundo plano) e
 * se acerta na hora ao voltar. Com `ativo = false` não há temporizador.
 */
export function useAgoraSaoPaulo(ativo = true): AgoraSP {
  const [agora, setAgora] = useState<AgoraSP>(() => agoraEmSaoPaulo());

  useEffect(() => {
    if (!ativo) return;
    let id: number | undefined;

    const atualizar = () => setAgora((a) => {
      const n = agoraEmSaoPaulo();
      return n.segundos === a.segundos && n.data === a.data ? a : n;
    });
    const agendar = () => {
      id = window.setTimeout(() => {
        atualizar();
        agendar();
      }, 1000 - (Date.now() % 1000) + 5);
    };
    const aoMudarVisibilidade = () => {
      window.clearTimeout(id);
      if (document.visibilityState === "visible") {
        atualizar();
        agendar();
      }
    };

    atualizar();
    if (document.visibilityState === "visible") agendar();
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, [ativo]);

  return agora;
}
