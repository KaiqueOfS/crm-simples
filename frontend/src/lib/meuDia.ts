/**
 * Funções puras da tela Meu Dia: textos de tempo relativo, iniciais e plural.
 * Ficam fora do componente para serem fáceis de conferir e de reaproveitar.
 *
 * Importante: quem é "próximo" e quem está "atrasado" é decidido pelo backend
 * (MeuDiaService). Aqui só se formata o texto ("em 56 min", "há 49 min") a
 * partir do relógio do aparelho.
 */

/** "09:30" ou "09:30:00" → minutos desde 00:00 (570). */
export function minutosDoDia(hora: string): number {
  const [h, m] = hora.slice(0, 5).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutosAgora(agora: Date): number {
  return agora.getHours() * 60 + agora.getMinutes();
}

function duracao(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m === 0 ? `${h} h` : `${h} h ${m}`;
}

/** "agora", "em 56 min", "em 2 h 56". */
export function textoFaltam(minutos: number): string {
  if (minutos <= 0) return "agora";
  return `em ${duracao(minutos)}`;
}

/** "Atrasado há 49 min", "Atrasado há 2 h 10". Relógio divergente → só "Atrasado". */
export function textoAtraso(minutos: number): string {
  if (minutos <= 0) return "Atrasado";
  return `Atrasado há ${duracao(minutos)}`;
}

export function plural(n: number, singular: string, pluralTxt: string): string {
  return n === 1 ? singular : pluralTxt;
}

const SUFIXOS = new Set(["jr", "jr.", "junior", "júnior", "sr", "sr.", "filho", "neto", "ii", "iii", "iv"]);
const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e"]);

function primeiroGrafema(texto: string): string {
  const Segmenter = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Segmenter) {
    for (const parte of new Segmenter(undefined, { granularity: "grapheme" }).segment(texto)) return parte.segment;
  }
  return Array.from(texto)[0] ?? "";
}

/**
 * Iniciais para o avatar: primeira e última palavra do nome, ignorando
 * sufixos (Jr, Filho) e partículas (de, da). "Usuário Demonstração" → "UD";
 * "Jo" → "J"; "" → "".
 */
export function iniciais(nome: string | null | undefined): string {
  const palavras = (nome ?? "")
    .trim()
    .split(/\s+/)
    .filter((p) => p && !SUFIXOS.has(p.toLowerCase()));
  if (palavras.length === 0) return "";
  const significativas = palavras.filter((p, i) => i === 0 || !PARTICULAS.has(p.toLowerCase()));
  const primeira = significativas[0];
  const ultima = significativas.length > 1 ? significativas[significativas.length - 1] : "";
  return (primeiroGrafema(primeira) + (ultima ? primeiroGrafema(ultima) : "")).toLocaleUpperCase("pt-BR");
}
