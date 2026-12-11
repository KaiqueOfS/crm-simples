import { useEffect, useRef, type KeyboardEvent } from "react";

/**
 * Régua para escolher a hora arrastando para o lado, de 15 em 15 minutos
 * (inspirada no bloco Time scrubber do Bencho, MIT). Usa scroll nativo com
 * snap, então o arrasto e o "embalo" são os do próprio celular. Pelo
 * teclado, as setas andam 15 minutos.
 */

const PASSO_MIN = 15;
const LARGURA = 14; // px por passo
const PASSOS = (24 * 60) / PASSO_MIN;

function paraIndice(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  if (Number.isNaN(h)) return 9 * (60 / PASSO_MIN);
  return Math.min(PASSOS - 1, Math.round((h * 60 + (m || 0)) / PASSO_MIN));
}

function paraHora(indice: number): string {
  const min = indice * PASSO_MIN;
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function ReguaHora({
  value,
  onChange,
  rotuloId,
}: {
  value: string;
  onChange: (hora: string) => void;
  rotuloId: string;
}) {
  const trilho = useRef<HTMLDivElement>(null);
  const ultimoIndice = useRef(paraIndice(value));

  // Posiciona a régua quando o valor muda por fora (abrir o diálogo, teclado).
  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const alvo = paraIndice(value) * LARGURA;
    if (Math.abs(el.scrollLeft - alvo) > LARGURA / 2) el.scrollLeft = alvo;
  }, [value]);

  function aoRolar() {
    const el = trilho.current;
    if (!el) return;
    const i = Math.max(0, Math.min(PASSOS - 1, Math.round(el.scrollLeft / LARGURA)));
    if (i !== ultimoIndice.current) {
      ultimoIndice.current = i;
      onChange(paraHora(i));
    }
  }

  function aoTeclar(e: KeyboardEvent) {
    const delta = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(PASSOS - 1, paraIndice(value) + delta));
    ultimoIndice.current = i;
    onChange(paraHora(i));
  }

  const hora = value ? value.slice(0, 5) : paraHora(ultimoIndice.current);

  return (
    <div
      className="o-regua"
      role="slider"
      tabIndex={0}
      aria-labelledby={rotuloId}
      aria-valuemin={0}
      aria-valuemax={(PASSOS - 1) * PASSO_MIN}
      aria-valuenow={paraIndice(hora) * PASSO_MIN}
      aria-valuetext={hora}
      onKeyDown={aoTeclar}
    >
      <output className="o-regua-valor">{hora}</output>
      <div className="o-regua-janela">
        <div ref={trilho} className="o-regua-trilho" onScroll={aoRolar}>
          {Array.from({ length: PASSOS }, (_, i) => {
            const cheia = i % (60 / PASSO_MIN) === 0;
            return (
              <span key={i} className={cheia ? "o-regua-traco cheia" : "o-regua-traco"}>
                {cheia && <small>{String(i / (60 / PASSO_MIN)).padStart(2, "0")}h</small>}
              </span>
            );
          })}
        </div>
        <span className="o-regua-agulha" aria-hidden="true" />
      </div>
    </div>
  );
}
