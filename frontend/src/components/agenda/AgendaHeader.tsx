import { useRef, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

export type Visualizacao = "hoje" | "semana" | "mes";

const VISOES: { id: Visualizacao; rotulo: string }[] = [
  { id: "hoje", rotulo: "Hoje" },
  { id: "semana", rotulo: "Semana" },
  { id: "mes", rotulo: "Mês" },
];

/**
 * Cabeçalho da Agenda: título e período, botão "Novo", e o controle
 * Hoje/Semana/Mês (com navegação real entre períodos nas visões Semana e Mês).
 */
export function AgendaHeader({
  visao,
  aoMudarVisao,
  rotuloPeriodo,
  rotuloNavegacao,
  aoAnterior,
  aoProximo,
  aoHoje,
  aoNovoCompromisso,
}: {
  visao: Visualizacao;
  aoMudarVisao: (v: Visualizacao) => void;
  rotuloPeriodo: string;
  /** Período curto exibido entre as setas ("6 – 12 dez", "Dezembro 2026"). */
  rotuloNavegacao: string;
  aoAnterior: () => void;
  aoProximo: () => void;
  aoHoje: () => void;
  aoNovoCompromisso: () => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const indice = VISOES.findIndex((v) => v.id === visao);

  // Setas movem entre as três visões (padrão de abas/rádio).
  function aoTeclar(e: KeyboardEvent, atual: number) {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const prox = (atual + delta + VISOES.length) % VISOES.length;
    aoMudarVisao(VISOES[prox].id);
    refs.current[prox]?.focus();
  }

  return (
    <>
      <div className="o-th o-sobe" style={{ "--d": "0.04s" } as React.CSSProperties}>
        <div className="min-w-0">
          <h1 className="o-d o-titulo">Agenda</h1>
          <div className="o-sub" aria-live="polite">{rotuloPeriodo}</div>
        </div>
        <button type="button" className="o-add" onClick={aoNovoCompromisso}>
          <Plus aria-hidden="true" />
          Novo
        </button>
      </div>

      <div className="o-seg o-sobe" style={{ "--d": "0.08s" } as React.CSSProperties} role="radiogroup" aria-label="Visão da agenda">
        <span className="o-pilula" aria-hidden="true" style={{ transform: `translateX(${indice * 100}%)` }} />
        {VISOES.map((v, i) => (
          <button
            key={v.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={v.id === visao}
            tabIndex={v.id === visao ? 0 : -1}
            className={v.id === visao ? "on" : undefined}
            onClick={() => aoMudarVisao(v.id)}
            onKeyDown={(e) => aoTeclar(e, i)}
          >
            {v.rotulo}
          </button>
        ))}
      </div>

      {visao !== "hoje" && (
        <div className="o-nav-periodo">
          <button type="button" onClick={aoAnterior} aria-label={visao === "semana" ? "Semana anterior" : "Mês anterior"}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className="o-nav-hoje"
            onClick={aoHoje}
            aria-label={`${rotuloNavegacao}. Voltar para ${visao === "semana" ? "a semana atual" : "o mês atual"}`}
          >
            {rotuloNavegacao}
          </button>
          <button type="button" onClick={aoProximo} aria-label={visao === "semana" ? "Próxima semana" : "Próximo mês"}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
