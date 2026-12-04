const CHAVE = "orbis-tema";

/** Tema salvo; sem escolha salva, segue a preferência do sistema. */
export function temaEscuroInicial(): boolean {
  if (typeof window === "undefined") return false;
  const salvo = window.localStorage.getItem(CHAVE);
  if (salvo) return salvo === "escuro";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function aplicarTema(escuro: boolean, salvar = true) {
  document.documentElement.classList.toggle("dark", escuro);
  if (salvar) window.localStorage.setItem(CHAVE, escuro ? "escuro" : "claro");
}
