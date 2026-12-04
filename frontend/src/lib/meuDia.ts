/**
 * Funções puras da tela Meu Dia: iniciais e plural.
 * Ficam fora do componente para serem fáceis de conferir e de reaproveitar.
 *
 * As contas de tempo (contagem, atraso) ficam em relogioMeuDia.ts.
 */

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
