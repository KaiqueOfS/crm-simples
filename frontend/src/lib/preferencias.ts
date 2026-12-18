import { useSyncExternalStore } from "react";

/**
 * Preferências da pessoa neste aparelho (localStorage). Não dependem da API,
 * então valem também na demonstração pública. Tema, cor, tamanho do texto e
 * animações são aplicados no <html> e valem no app todo; a mensagem do
 * WhatsApp vale em todos os botões de WhatsApp.
 */

export type TemaPref = "claro" | "escuro" | "auto";
export type EstiloRelogio = "orbita" | "logo" | "mare" | "mostrador";
export type TelaInicial = "/hoje" | "/clientes" | "/agenda";

export interface Preferencias {
  tema: TemaPref;
  cor: string;
  /** Fator de zoom do texto: 1 (normal) ou 1.1 (grande). */
  texto: 1 | 1.1;
  segundos: boolean;
  animacoes: boolean;
  inicio: TelaInicial;
  mensagem: string;
  estiloRelogio: EstiloRelogio;
}

export const CORES: { valor: string; nome: string }[] = [
  { valor: "#1D46D2", nome: "Azul Orbis" },
  { valor: "#6D3FD6", nome: "Violeta" },
  { valor: "#0F7A55", nome: "Verde" },
  { valor: "#A12858", nome: "Vinho" },
  { valor: "#334155", nome: "Grafite" },
];

export const MENSAGEM_PADRAO = "Olá, {nome}! Passando para confirmar nosso horário.";

export const PADRAO: Preferencias = {
  tema: "auto",
  cor: CORES[0].valor,
  texto: 1,
  segundos: true,
  animacoes: true,
  inicio: "/hoje",
  mensagem: MENSAGEM_PADRAO,
  estiloRelogio: "orbita",
};

// Chaves antigas mantidas: quem já escolheu tema ou relógio não perde a escolha.
const CHAVES: Record<keyof Preferencias, string> = {
  tema: "orbis-tema",
  cor: "orbis.cor",
  texto: "orbis.texto",
  segundos: "orbis.segundos",
  animacoes: "orbis.animacoes",
  inicio: "orbis.inicio",
  mensagem: "orbis.mensagem-whatsapp",
  estiloRelogio: "orbis.estilo-relogio",
};

function ler(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function carregar(): Preferencias {
  const tema = ler(CHAVES.tema);
  const cor = ler(CHAVES.cor);
  const texto = ler(CHAVES.texto);
  const inicio = ler(CHAVES.inicio);
  const relogio = ler(CHAVES.estiloRelogio);
  const mensagem = ler(CHAVES.mensagem);
  return {
    tema: tema === "claro" || tema === "escuro" ? tema : PADRAO.tema,
    cor: CORES.some((c) => c.valor === cor) ? (cor as string) : PADRAO.cor,
    texto: texto === "1.1" ? 1.1 : 1,
    segundos: ler(CHAVES.segundos) !== "0",
    animacoes: ler(CHAVES.animacoes) !== "0",
    inicio: inicio === "/clientes" || inicio === "/agenda" ? inicio : PADRAO.inicio,
    mensagem: mensagem ?? PADRAO.mensagem,
    estiloRelogio: relogio === "logo" || relogio === "mare" || relogio === "mostrador" ? relogio : PADRAO.estiloRelogio,
  };
}

const ouvintes = new Set<() => void>();
let atual: Preferencias | null = null;

export function lerPreferencias(): Preferencias {
  if (!atual) atual = carregar();
  return atual;
}

export function temaEhEscuro(tema: TemaPref): boolean {
  if (tema === "auto") return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  return tema === "escuro";
}

/** Escreve as preferências no <html>: tema, cor, tamanho do texto e animações. */
export function aplicarPreferencias(p: Preferencias = lerPreferencias()) {
  const html = document.documentElement;
  html.classList.toggle("dark", temaEhEscuro(p.tema));
  html.classList.toggle("calm", !p.animacoes);
  if (p.cor === PADRAO.cor) {
    html.removeAttribute("data-cor");
    html.style.removeProperty("--cor-k");
  } else {
    html.setAttribute("data-cor", "");
    html.style.setProperty("--cor-k", p.cor);
  }
  if (p.texto === 1) {
    html.removeAttribute("data-texto");
    html.style.removeProperty("zoom");
    html.style.removeProperty("--texto");
  } else {
    html.setAttribute("data-texto", "grande");
    html.style.setProperty("zoom", String(p.texto));
    html.style.setProperty("--texto", String(p.texto));
  }
}

export function definirPreferencias(parcial: Partial<Preferencias>) {
  atual = { ...lerPreferencias(), ...parcial };
  for (const k of Object.keys(parcial) as (keyof Preferencias)[]) {
    try {
      const v = atual[k];
      window.localStorage.setItem(CHAVES[k], typeof v === "boolean" ? (v ? "1" : "0") : String(v));
    } catch {
      /* sem localStorage: vale até fechar a aba */
    }
  }
  aplicarPreferencias(atual);
  ouvintes.forEach((f) => f());
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export function usePreferencias(): Preferencias {
  return useSyncExternalStore(assinar, lerPreferencias, () => PADRAO);
}

/** Chamado uma vez ao abrir o app: aplica as preferências e acompanha o tema do sistema no "Automático". */
export function iniciarPreferencias() {
  aplicarPreferencias();
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => lerPreferencias().tema === "auto" && aplicarPreferencias());
}

/** Mensagem do WhatsApp com {nome} trocado pelo primeiro nome do cliente. */
export function mensagemWhatsapp(nomeCliente?: string | null): string {
  const primeiro = (nomeCliente ?? "").trim().split(/\s+/)[0] ?? "";
  return lerPreferencias().mensagem.split("{nome}").join(primeiro).trim();
}

export function usarSegundos(): boolean {
  return lerPreferencias().segundos;
}
