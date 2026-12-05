import { useEffect, useId, useRef } from "react";
import type { EstiloRelogio } from "@/lib/estiloRelogio";
import { usarSegundos } from "@/lib/preferencias";
import "./meu-dia.css";

interface Props {
  estilo: EstiloRelogio;
  /** 0 a 1: quanto do relógio está cheio. */
  progresso: number;
  atrasado: boolean;
  rotulo: string;
  texto: string;
  /** Segundos corridos (só o Mostrador usa: acende a marca do segundo atual). */
  segundos?: number;
  /** Mostra o rótulo e o número (some nas miniaturas do perfil). */
  comTexto?: boolean;
}

const CIRCUNFERENCIA = 565; // 2π · 90

/**
 * Contagem em tempo real, em quatro estilos. É só visual: o número e o
 * rótulo vêm de `situacaoDaCarta`. Os estilos trocam apenas o que fica
 * atrás do número; com "reduzir movimento" nada gira nem anima, e os
 * números continuam correndo.
 */
export function Relogio({ estilo, progresso, atrasado, rotulo, texto, segundos = 0, comTexto = true }: Props) {
  const gradiente = `g${useId().replace(/:/g, "")}`;
  const longo = texto.length > 5 && !texto.endsWith("min");
  const raiz = useRef<HTMLDivElement>(null);

  // Fora da tela (rolou para longe) as animações contínuas ficam pausadas.
  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.removeAttribute("data-fora");
      else el.setAttribute("data-fora", "");
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={raiz}
      className="md-relogio"
      data-estilo={estilo}
      data-atrasado={atrasado}
      style={{ "--p": progresso } as React.CSSProperties}
    >
      {estilo === "orbita" && (
        <>
          <svg className="md-rel-anel" viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <linearGradient id={gradiente}>
                <stop stopColor="#F2B65A" />
                <stop offset="1" stopColor="#2EE6F2" />
              </linearGradient>
            </defs>
            <circle className="md-rel-trilho" cx="100" cy="100" r="90" />
            <circle
              className="md-rel-arco"
              cx="100"
              cy="100"
              r="90"
              stroke={atrasado ? undefined : `url(#${gradiente})`}
              strokeDashoffset={CIRCUNFERENCIA * (1 - progresso)}
            />
          </svg>
          <span className="md-rel-orbita" aria-hidden="true" />
        </>
      )}

      {estilo === "mostrador" && (
        <svg className="md-rel-marcas" viewBox="0 0 200 200" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => {
            const grande = i % 5 === 0;
            const classe = i === Math.floor(segundos) % 60 && usarSegundos() ? "s" : i <= progresso * 59 ? "f" : undefined;
            return (
              <line
                key={i}
                className={classe}
                x1="100"
                y1="4"
                x2="100"
                y2={grande ? 21 : 15}
                strokeWidth={grande ? 4 : 2.5}
                transform={`rotate(${i * 6} 100 100)`}
              />
            );
          })}
        </svg>
      )}

      {estilo === "mare" && (
        <span className="md-rel-mare" aria-hidden="true">
          <u />
          <u />
        </span>
      )}

      {estilo === "logo" && (
        <span className="md-rel-logo" aria-hidden="true">
          <span className="apagada">
            <img src="/logo-orbis.svg" alt="" draggable={false} />
          </span>
          <span className="cheia">
            <img src="/logo-orbis.svg" alt="" draggable={false} />
          </span>
        </span>
      )}

      {comTexto && (
        <div className="md-rel-texto" role="timer">
          <small>{rotulo}</small>
          <b data-longo={longo || undefined}>{texto}</b>
        </div>
      )}
    </div>
  );
}
