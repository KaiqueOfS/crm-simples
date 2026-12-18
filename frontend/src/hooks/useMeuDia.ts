import { useCallback, useEffect, useRef, useState } from "react";
import { meuDiaApi, type MeuDia } from "@/lib/api";

interface UseMeuDiaResultado {
  dados: MeuDia | null;
  /** true só enquanto ainda não há nenhum dado (primeira carga ou nova tentativa após erro). */
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
}

const INTERVALO_ATUALIZACAO_MS = 60_000;

/**
 * Única fonte de dados da tela "Meu Dia" (Fase 12). Busca GET /api/meu-dia
 * e expõe o resultado como veio — próximo compromisso, lista do dia e
 * contadores já calculados pelo backend (MeuDiaService). Nenhum cálculo
 * (próximo, pendentes, atrasados etc.) acontece aqui: esse é o ponto da
 * fase, tirar essa lógica do frontend.
 *
 * Recargas depois da primeira são silenciosas: mantêm os dados na tela (nada
 * de esqueleto no meio do uso), para que a interface possa animar de um
 * estado para o outro. O painel também se atualiza sozinho a cada minuto e
 * ao voltar para a aba, porque "próximo" e "atrasado" mudam com o relógio.
 */
export function useMeuDia(): UseMeuDiaResultado {
  const [dados, setDados] = useState<MeuDia | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const temDados = useRef(false);
  // Só a resposta da chamada mais recente vale: evita que uma resposta lenta
  // e antiga sobrescreva uma mais nova (ex.: atualização automática x concluir).
  const sequencia = useRef(0);

  const recarregar = useCallback(async () => {
    const minha = ++sequencia.current;
    if (!temDados.current) setCarregando(true);
    try {
      const resultado = await meuDiaApi.get();
      if (minha !== sequencia.current) return;
      temDados.current = true;
      setDados(resultado);
      setErro(null);
    } catch (err) {
      if (minha !== sequencia.current) return;
      setErro(err instanceof Error ? err.message : "Não foi possível carregar seu painel de hoje.");
    } finally {
      if (minha === sequencia.current) setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  useEffect(() => {
    let ultima = Date.now();
    const atualizarSeVisivel = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - ultima < INTERVALO_ATUALIZACAO_MS - 1000) return;
      ultima = Date.now();
      void recarregar();
    };
    const id = window.setInterval(atualizarSeVisivel, INTERVALO_ATUALIZACAO_MS);
    document.addEventListener("visibilitychange", atualizarSeVisivel);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", atualizarSeVisivel);
    };
  }, [recarregar]);

  return { dados, carregando, erro, recarregar };
}
