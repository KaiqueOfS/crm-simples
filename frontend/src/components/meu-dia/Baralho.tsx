import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Clock, MessageCircle } from "lucide-react";
import type { Agendamento } from "@/lib/api";
import type { EstiloRelogio } from "@/lib/estiloRelogio";
import { reduzirMovimento, situacaoDaCarta, type AgoraSP } from "@/lib/relogioMeuDia";
import { formatarHora } from "@/lib/datas";
import { Relogio } from "./Relogio";
import "./meu-dia.css";

/** Distância (px) que conclui ou passa a carta, e velocidade (px/ms) de um "empurrão". */
const DISTANCIA = 100;
const VELOCIDADE = 0.6;
const CARTAS_VISIVEIS = 4;
const SAIDA_MS = 340;
const PASSAR_MS = 300;

interface Props {
  /** Pendentes na ordem do baralho: a primeira é a carta da frente. */
  fila: Agendamento[];
  /** Posição da carta da frente na ordem do dia (1 = a mais cedo) e total de pendentes. */
  posicao: number;
  total: number;
  agora: AgoraSP;
  estilo: EstiloRelogio;
  abrindoWhatsapp: boolean;
  aoConcluir: (a: Agendamento) => void;
  aoReagendar: (a: Agendamento) => void;
  aoWhatsapp: (a: Agendamento) => void;
  aoPassar: () => void;
}

type Saida = { id: number; tipo: "ok" | "voltar" };

/**
 * Baralho de cartas: a da frente é a única interativa. Arrastar para a
 * direita conclui, para a esquerda passa para a próxima; os botões fazem o
 * mesmo (Concluir, "Próximo ›"). O gesto só começa quando o movimento é
 * claramente horizontal, então a rolagem vertical da página nunca é presa
 * (touch-action: pan-y).
 */
export function Baralho({ fila, posicao, total, agora, estilo, abrindoWhatsapp, aoConcluir, aoReagendar, aoWhatsapp, aoPassar }: Props) {
  const [saida, setSaida] = useState<Saida | null>(null);
  const [novos, setNovos] = useState<Set<number>>(new Set());
  // Guarda síncrona: dois toques seguidos não podem concluir duas cartas.
  const ocupado = useRef(false);
  const anteriores = useRef<Set<number> | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  // Cartas que aparecem depois da primeira exibição (ex.: "Desfazer", ou uma
  // conclusão que falhou) entram com um movimento próprio.
  useEffect(() => {
    const ids = new Set(fila.map((a) => a.id));
    const antes = anteriores.current;
    anteriores.current = ids;
    if (!antes) return;
    const chegaram = [...ids].filter((id) => !antes.has(id));
    if (chegaram.length > 0) setNovos((n) => new Set([...n, ...chegaram]));
  }, [fila]);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  function concluir(a: Agendamento) {
    if (ocupado.current) return;
    ocupado.current = true;
    setSaida({ id: a.id, tipo: "ok" });
    temporizador.current = window.setTimeout(
      () => {
        aoConcluir(a);
        setSaida(null);
        ocupado.current = false;
      },
      reduzirMovimento() ? 120 : SAIDA_MS,
    );
  }

  function passar() {
    if (ocupado.current || fila.length < 2) return;
    ocupado.current = true;
    setSaida({ id: fila[0].id, tipo: "voltar" });
    temporizador.current = window.setTimeout(
      () => {
        aoPassar();
        setSaida(null);
        ocupado.current = false;
      },
      reduzirMovimento() ? 120 : PASSAR_MS,
    );
  }

  return (
    <>
      <div className="md-baralho" role="group" aria-label="Compromissos de hoje, em ordem">
        {fila.slice(0, CARTAS_VISIVEIS).map((a, i) => (
          <Carta
            key={a.id}
            a={a}
            indice={i}
            agora={agora}
            estilo={estilo}
            saida={saida?.id === a.id ? saida.tipo : null}
            entrando={novos.has(a.id)}
            aoTerminarEntrada={() =>
              setNovos((n) => {
                const resto = new Set(n);
                resto.delete(a.id);
                return resto;
              })
            }
            abrindoWhatsapp={abrindoWhatsapp}
            podePassar={fila.length > 1}
            aoConcluir={() => concluir(a)}
            aoPassar={passar}
            aoReagendar={() => aoReagendar(a)}
            aoWhatsapp={() => aoWhatsapp(a)}
          />
        ))}
      </div>

      <div className="md-baralho-pe">
        <span className="md-contador" aria-live="polite">
          {posicao} de {total}
        </span>
        {total > 1 && (
          <button type="button" className="md-proximo" onClick={passar}>
            Próximo
            <ChevronRight aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="md-dica">Arraste para a direita para concluir, para a esquerda para ver o próximo.</p>
    </>
  );
}

interface CartaProps {
  a: Agendamento;
  indice: number;
  agora: AgoraSP;
  estilo: EstiloRelogio;
  saida: "ok" | "voltar" | null;
  entrando: boolean;
  aoTerminarEntrada: () => void;
  abrindoWhatsapp: boolean;
  podePassar: boolean;
  aoConcluir: () => void;
  aoPassar: () => void;
  aoReagendar: () => void;
  aoWhatsapp: () => void;
}

function Carta({ a, indice, agora, estilo, saida, entrando, aoTerminarEntrada, abrindoWhatsapp, podePassar, aoConcluir, aoPassar, aoReagendar, aoWhatsapp }: CartaProps) {
  const frente = indice === 0;
  const sit = situacaoDaCarta(a.data, a.hora, agora);
  const ref = useRef<HTMLElement>(null);
  const gesto = useRef<{ id: number; x0: number; y0: number; x: number; t: number; v: number; arrastando: boolean } | null>(null);

  function aoPressionar(e: React.PointerEvent<HTMLElement>) {
    if (!frente || saida || (e.pointerType === "mouse" && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    gesto.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, v: 0, arrastando: false };
  }

  function aoMover(e: React.PointerEvent<HTMLElement>) {
    const g = gesto.current;
    const el = ref.current;
    if (!g || !el || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;

    if (!g.arrastando) {
      // Ainda decidindo: horizontal vira arrasto; vertical é rolagem e o gesto é descartado.
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        gesto.current = null;
        return;
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      g.arrastando = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add("md-arrasta");
    }

    const dt = e.timeStamp - g.t;
    if (dt > 0) g.v = (e.clientX - g.x) / dt;
    g.x = e.clientX;
    g.t = e.timeStamp;
    // Durante o arrasto a carta é o dedo: posição direta, sem curva nem mola.
    el.style.transform = `translateX(${dx}px) rotate(${reduzirMovimento() ? 0 : dx / 22}deg)`;
  }

  function aoSoltar(e: React.PointerEvent<HTMLElement>) {
    const g = gesto.current;
    const el = ref.current;
    gesto.current = null;
    if (!g || !el || !g.arrastando) return;
    const dx = e.clientX - g.x0;
    el.classList.remove("md-arrasta");
    // Limpa o transform: a classe de saída (ou o encaixe no baralho) assume a partir daqui, com transição.
    el.style.transform = "";
    if (e.type === "pointercancel") return;
    if (dx > DISTANCIA || (g.v > VELOCIDADE && dx > 40)) aoConcluir();
    else if (podePassar && (dx < -DISTANCIA || (g.v < -VELOCIDADE && dx < -40))) aoPassar();
  }

  const classe = ["md-carta", sit.atrasado && "md-atrasada", saida && `md-sai-${saida}`, entrando && "md-entra"].filter(Boolean).join(" ");

  return (
    <article
      ref={ref}
      className={classe}
      data-p={Math.min(indice, CARTAS_VISIVEIS - 1)}
      inert={!frente}
      aria-label={frente ? `Compromisso com ${a.pessoa}` : undefined}
      onPointerDown={aoPressionar}
      onPointerMove={aoMover}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
      onAnimationEnd={(e) => {
        if (entrando && e.target === e.currentTarget) aoTerminarEntrada();
      }}
    >
      {frente && (
        <div className="md-carta-conteudo">
          <div className="md-carta-topo">
            <span>{sit.atrasado ? "Atrasado" : "A seguir"}</span>
            <span>Marcado às {formatarHora(a.hora)}</span>
          </div>

          <Relogio estilo={estilo} progresso={sit.progresso} atrasado={sit.atrasado} rotulo={sit.rotulo} texto={sit.texto} segundos={sit.segundos} />

          <h2 className="md-carta-nome" title={a.pessoa}>
            {a.pessoa}
          </h2>
          <p className="md-carta-o-que" title={a.titulo}>
            {a.titulo}
            {a.localAtendimento === "EXTERNO" ? ", externo" : ""}
          </p>

          <div className="md-carta-acoes">
            {a.clienteId != null && (
              <button type="button" className="md-wa" disabled={abrindoWhatsapp} onClick={aoWhatsapp}>
                <MessageCircle aria-hidden="true" />
                Chamar no WhatsApp
              </button>
            )}
            <div className="md-duas">
              <button type="button" onClick={aoConcluir}>
                <Check aria-hidden="true" />
                Concluir
              </button>
              <button type="button" onClick={aoReagendar}>
                <Clock aria-hidden="true" />
                Reagendar
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
