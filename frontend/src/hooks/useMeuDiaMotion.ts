import { useEffect, useRef, useState } from "react";
import type { MeuDia } from "@/lib/api";

const CHAVE_ABERTURA = "orbis.meudia.abertura";

export function reduzirMovimento(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A sequência de entrada do Meu Dia toca uma vez por sessão (sessionStorage),
 * e só quando os dados já chegaram — nunca por cima do esqueleto. Com
 * "reduzir movimento" não toca. Devolve `true` enquanto a sequência roda e
 * volta a `false` sozinho depois, para a classe não ficar presa na tela.
 */
export function useAberturaUmaVez(pronto: boolean, duracaoMs: number): boolean {
  const [tocar] = useState(() => {
    if (reduzirMovimento()) return false;
    try {
      return window.sessionStorage.getItem(CHAVE_ABERTURA) === null;
    } catch {
      return false;
    }
  });
  const [tocando, setTocando] = useState(tocar);

  useEffect(() => {
    if (!pronto || !tocar) return;
    try {
      window.sessionStorage.setItem(CHAVE_ABERTURA, "1");
    } catch {
      /* sem sessionStorage: a entrada só se repete, sem prejuízo */
    }
    const t = window.setTimeout(() => setTocando(false), duracaoMs);
    return () => window.clearTimeout(t);
  }, [pronto, tocar, duracaoMs]);

  return tocar && tocando;
}

/**
 * Anima um número quando ele muda (nunca na primeira exibição): sai de cima,
 * 320 ms. Devolve o ref do elemento que mostra o número.
 */
export function useAnimarMudanca<T extends HTMLElement>(valor: unknown) {
  const ref = useRef<T>(null);
  const anterior = useRef(valor);
  useEffect(() => {
    if (anterior.current === valor) return;
    anterior.current = valor;
    if (reduzirMovimento() || !ref.current?.animate) return;
    ref.current.animate(
      [
        { transform: "translateY(-10px)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }, [valor]);
  return ref;
}

/**
 * Troca o conteúdo do cartão do próximo atendimento: o antigo sai para a
 * esquerda (170 ms), o novo entra pela direita (280 ms). Só anima quando a
 * *identidade* muda (outro compromisso, ou outro estado do cartão); mudanças
 * de dados do mesmo compromisso atualizam na hora. Interrompível: uma troca
 * nova cancela a anterior.
 */
export function useTrocaSuave<T>(alvo: T, chave: (v: T) => string, chaveVazia = "nada") {
  const [exibido, setExibido] = useState(alvo);
  const [fase, setFase] = useState<"parado" | "saindo" | "entrando">("parado");
  const faseAtual = useRef(fase);
  faseAtual.current = fase;
  const temporizadores = useRef<number[]>([]);
  // Sair do "nada" (primeira exibição) não é uma troca: o conteúdo só aparece.
  const vindoDoNada = chave(exibido) === chaveVazia;
  const mesmaIdentidade = vindoDoNada || chave(alvo) === chave(exibido);

  const limpar = () => {
    temporizadores.current.forEach((t) => window.clearTimeout(t));
    temporizadores.current = [];
  };

  useEffect(() => {
    if (mesmaIdentidade) {
      setExibido(alvo);
      // Voltou ao que já estava na tela antes de a saída terminar: cancela.
      if (faseAtual.current === "saindo") {
        limpar();
        setFase("parado");
      }
      return;
    }
    limpar();
    if (reduzirMovimento()) {
      setExibido(alvo);
      return;
    }
    setFase("saindo");
    temporizadores.current.push(
      window.setTimeout(() => {
        setExibido(alvo);
        setFase("entrando");
        temporizadores.current.push(window.setTimeout(() => setFase("parado"), 280));
      }, 170),
    );
    // `chave` e `alvo` bastam: o efeito não deve ser desfeito quando a troca
    // termina (isso cancelaria o fim da fase "entrando").
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo, mesmaIdentidade]);

  useEffect(() => limpar, []);

  return { conteudo: mesmaIdentidade ? alvo : exibido, fase };
}

/**
 * Descobre quais compromissos acabaram de ser concluídos (pendente → concluído
 * entre duas cargas), para o ponto da linha do tempo "estourar" uma vez.
 */
export function useRecemConcluidos(dados: MeuDia | null): Set<number> {
  const anteriores = useRef<Map<number, string> | null>(null);
  const [recentes, setRecentes] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!dados) return;
    const atuais = new Map(dados.compromissosHoje.map((a) => [a.id, a.status as string]));
    const antes = anteriores.current;
    anteriores.current = atuais;
    if (!antes) return;
    const novos = dados.compromissosHoje.filter((a) => a.status === "CONCLUIDO" && antes.get(a.id) === "PENDENTE").map((a) => a.id);
    if (novos.length === 0) return;
    setRecentes(new Set(novos));
    const t = window.setTimeout(() => setRecentes(new Set()), 500);
    return () => window.clearTimeout(t);
  }, [dados]);

  return recentes;
}

/** Relógio do aparelho, atualizado a cada minuto (e ao voltar para a aba). */
export function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const atualizar = () =>
      setAgora((atual) => {
        const novo = new Date();
        return novo.getMinutes() === atual.getMinutes() && novo.getHours() === atual.getHours() ? atual : novo;
      });
    const id = window.setInterval(atualizar, 15_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, []);
  return agora;
}
