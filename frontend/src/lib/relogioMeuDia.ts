import { usarSegundos } from "@/lib/preferencias";
/**
 * Contas de tempo do Meu Dia, sempre no horário de Brasília.
 *
 * Os agendamentos guardam data e hora "de parede" (sem fuso), e o backend
 * mede "hoje" e "atrasado" em America/Sao_Paulo. Aqui a contagem usa o mesmo
 * fuso, e não o do aparelho, para um celular com outro fuso não mostrar
 * "atrasado" onde o servidor diz que ainda dá tempo. O que o aparelho ainda
 * decide é o relógio em si: se ele estiver adiantado, a contagem acompanha.
 */

export const FUSO = "America/Sao_Paulo";

/** Janela da barra de progresso: a carta "enche" nas 4 horas antes do horário. */
const JANELA_SEGUNDOS = 4 * 3600;
/** A partir de 1 h de atraso a contagem some e entra "atrasado desde HH:MM". */
const LIMITE_CONTAGEM_ATRASO = 3600;

const formatador = new Intl.DateTimeFormat("en-GB", {
  timeZone: FUSO,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export interface AgoraSP {
  /** Dia no formato YYYY-MM-DD. */
  data: string;
  /** Segundos desde 00:00 de São Paulo. */
  segundos: number;
}

export function agoraEmSaoPaulo(epochMs: number = Date.now()): AgoraSP {
  const partes: Record<string, string> = {};
  for (const p of formatador.formatToParts(epochMs)) partes[p.type] = p.value;
  return {
    data: `${partes.year}-${partes.month}-${partes.day}`,
    segundos: Number(partes.hour) * 3600 + Number(partes.minute) * 60 + Number(partes.second),
  };
}

/** "09:30" ou "09:30:15" → segundos desde 00:00. */
export function segundosDaHora(hora: string): number {
  const [h, m, s] = hora.split(":").map(Number);
  return (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
}

function diaEmSegundos(chave: string): number {
  const [a, m, d] = chave.split("-").map(Number);
  return Date.UTC(a, m - 1, d) / 1000;
}

const dois = (n: number) => String(n).padStart(2, "0");

/** "04:05" (< 1 h) ou "2:05:09" (≥ 1 h), sempre com segundos. */
export function formatarContagem(segundos: number, comSegundos = true): string {
  const s = Math.abs(Math.trunc(segundos));
  if (!comSegundos) {
    // Relógio mais calmo: minutos arredondados para cima ("12 min", "2h05").
    const min = Math.ceil(s / 60);
    return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${dois(min % 60)}`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${dois(m)}:${dois(s % 60)}` : `${dois(m)}:${dois(s % 60)}`;
}

export interface SituacaoCarta {
  atrasado: boolean;
  /** Texto pequeno acima do número: "começa em", "atrasado há", "atrasado desde". */
  rotulo: string;
  /** Texto grande no centro do relógio. */
  texto: string;
  /** Segundos (positivos) até o horário, ou desde ele quando atrasado. */
  segundos: number;
  /** 0 a 1: quanto do relógio está cheio. Atrasado = 1. */
  progresso: number;
}

/**
 * Situação de um compromisso pendente neste instante.
 *  - ainda vai começar: "começa em h:mm:ss";
 *  - atrasado até 1 h: "atrasado há mm:ss";
 *  - atrasado há 1 h ou mais: "atrasado desde HH:MM", sem segundos; se o
 *    horário é de outro dia, a data vem junto ("atrasado desde 02/12," e 14:00).
 */
export function situacaoDaCarta(data: string, hora: string, agora: AgoraSP, comSegundos = usarSegundos()): SituacaoCarta {
  const alvo = diaEmSegundos(data) + segundosDaHora(hora);
  const atual = diaEmSegundos(agora.data) + agora.segundos;
  const falta = alvo - atual;

  if (falta >= 0) {
    return {
      atrasado: false,
      rotulo: "começa em",
      texto: formatarContagem(falta, comSegundos),
      segundos: falta,
      progresso: Math.max(0.02, 1 - Math.min(falta / JANELA_SEGUNDOS, 1)),
    };
  }

  const atraso = -falta;
  if (atraso < LIMITE_CONTAGEM_ATRASO) {
    return { atrasado: true, rotulo: "atrasado há", texto: formatarContagem(atraso, comSegundos), segundos: atraso, progresso: 1 };
  }
  const [, mes, dia] = data.split("-");
  return {
    atrasado: true,
    rotulo: data === agora.data ? "atrasado desde" : `atrasado desde ${dia}/${mes},`,
    texto: hora.slice(0, 5),
    segundos: atraso,
    progresso: 1,
  };
}

/** Texto curto da linha de "Seu dia": "Atrasado" ou "Atrasado desde 14:00". */
export function textoAtrasoDaLinha(data: string, hora: string, agora: AgoraSP): string {
  const s = situacaoDaCarta(data, hora, agora);
  if (!s.atrasado) return "";
  if (s.segundos < LIMITE_CONTAGEM_ATRASO) return `Atrasado há ${Math.max(1, Math.floor(s.segundos / 60))} min`;
  return `${s.rotulo.charAt(0).toUpperCase()}${s.rotulo.slice(1)} ${s.texto}`;
}

export function reduzirMovimento(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm"))
  );
}
