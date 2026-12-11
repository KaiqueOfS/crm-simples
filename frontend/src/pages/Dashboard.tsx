import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChartNoAxesColumn } from "lucide-react";
import { clientesApi, dashboardApi, type Cliente, type Dashboard as DadosDashboard, type Status } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { linkWhatsapp } from "@/lib/utils/whatsapp";
import { NumeroRolando } from "@/components/relatorios/NumeroRolando";
import { EntradasPorSemana } from "@/components/relatorios/EntradasPorSemana";

/**
 * Relatórios: o funil de vendas com os números reais da conta. Cada etapa
 * abre para mostrar quem está nela (busca os clientes daquela etapa só na
 * primeira vez que é aberta). A navegação e o tratamento de sessão expirada
 * já ficam no AppShell, então esta página cuida só dos próprios dados.
 */

type Etapa = {
  status: Status;
  rotulo: string;
  campo: keyof Pick<DadosDashboard, "novos" | "contatados" | "negociacao" | "proposta" | "ganhos" | "perdidos">;
  cor: string;
  largura: number;
};

// A largura só dá o formato de funil; os números exibidos vêm sempre da API.
const ETAPAS: Etapa[] = [
  { status: "NOVO",       rotulo: "Novo",       campo: "novos",      cor: "#6E8BFF", largura: 100 },
  { status: "CONTATADO",  rotulo: "Contatado",  campo: "contatados", cor: "#7C4DDB", largura: 91 },
  { status: "NEGOCIACAO", rotulo: "Negociação", campo: "negociacao", cor: "#E29A2D", largura: 82 },
  { status: "PROPOSTA",   rotulo: "Proposta",   campo: "proposta",   cor: "#1E8FEA", largura: 73 },
  { status: "GANHO",      rotulo: "Ganho",      campo: "ganhos",     cor: "#1E9E5A", largura: 46 },
  { status: "PERDIDO",    rotulo: "Perdido",    campo: "perdidos",   cor: "#D92D20", largura: 46 },
];

function EtapaFunil({
  etapa, quantidade, indice, aberta, aoAlternar,
}: { etapa: Etapa; quantidade: number; indice: number; aberta: boolean; aoAlternar: () => void }) {
  const [clientes, setClientes] = useState<Cliente[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const pagina = await clientesApi.list({ tamanho: 100, status: etapa.status });
      setClientes(pagina.conteudo);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível carregar os clientes.");
    } finally {
      setCarregando(false);
    }
  }, [etapa.status]);

  function alternar() {
    const abrir = !aberta;
    aoAlternar();
    if (abrir && clientes === null && quantidade > 0 && !carregando) void carregar();
  }

  const estilo = {
    "--c": etapa.cor,
    "--w": `${etapa.largura}%`,
    "--d": `${0.12 + indice * 0.07}s`,
  } as React.CSSProperties;

  return (
    <div className={aberta ? "o-st open" : "o-st"} style={estilo}>
      <button type="button" className="o-sth" aria-expanded={aberta} onClick={alternar}>
        <span>{etapa.rotulo}</span>
        <b>{quantidade}</b>
      </button>
      <div className="o-stx2">
        <div>
          {quantidade === 0 ? (
            <p className="o-pp o-mais">Nenhum cliente nesta etapa.</p>
          ) : erro ? (
            <div className="o-pp">
              <span className="o-mais min-w-0 break-words">{erro}</span>
              <button type="button" onClick={() => void carregar()}>Tentar de novo</button>
            </div>
          ) : clientes === null ? (
            <p className="o-pp o-mais">Carregando…</p>
          ) : (
            clientes.map((cliente) => (
              <div key={cliente.id} className="o-pp">
                <span className="min-w-0 line-clamp-2 break-words">{cliente.nome}</span>
                <button
                  type="button"
                  onClick={() => window.open(linkWhatsapp(cliente.telefone, cliente.nome), "_blank", "noopener,noreferrer")}
                >
                  WhatsApp
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [dados, setDados] = useState<DadosDashboard | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  // Só uma etapa aberta por vez: abrir uma fecha a anterior.
  const [etapaAberta, setEtapaAberta] = useState<Status | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setDados(await dashboardApi.get());
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar os relatórios.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const pertoDeFechar = dados ? dados.negociacao + dados.proposta : 0;
  const conversao = dados && dados.totalClientes > 0 ? Math.round((dados.ganhos / dados.totalClientes) * 100) : 0;

  const titulo = !dados
    ? "Relatórios"
    : pertoDeFechar === 0
      ? "Nenhum cliente perto de fechar."
      : pertoDeFechar === 1
        ? "1 cliente perto de fechar."
        : `${pertoDeFechar} clientes perto de fechar.`;

  return (
    <div className="o-pg o-pg-relatorios">
      <div className="o-sobe" style={{ "--d": "0.04s" } as React.CSSProperties}>
        <h1 className="o-d o-titulo">{titulo}</h1>
        <p className="o-sub">Em negociação ou com proposta. Toque numa etapa para ver quem está nela.</p>
      </div>

      {erro ? (
        <div className="o-vazio" role="alert">
          <AlertTriangle aria-hidden="true" />
          <b>Não foi possível carregar os relatórios</b>
          <em className="break-words">{erro}</em>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void carregar()}>
            Tentar novamente
          </Button>
        </div>
      ) : carregando ? (
        <div className="o-funil" aria-busy="true" aria-label="Carregando relatórios">
          {ETAPAS.map((e) => (
            <div key={e.status} className="o-st o-esqueleto" style={{ "--w": `${e.largura}%`, minHeight: 50 } as React.CSSProperties} />
          ))}
        </div>
      ) : dados && dados.totalClientes === 0 ? (
        <div className="o-vazio">
          <ChartNoAxesColumn aria-hidden="true" />
          <b>Ainda não há clientes no funil</b>
          <em>Cadastre o primeiro cliente para acompanhar as etapas aqui.</em>
        </div>
      ) : dados ? (
        <>
          <div className="o-funil">
            {ETAPAS.map((etapa, i) => (
              <EtapaFunil
                key={etapa.status}
                etapa={etapa}
                quantidade={dados[etapa.campo]}
                indice={i}
                aberta={etapaAberta === etapa.status}
                aoAlternar={() => setEtapaAberta((atual) => (atual === etapa.status ? null : etapa.status))}
              />
            ))}
          </div>
          <div className="o-sum o-sobe" style={{ "--d": "0.6s" } as React.CSSProperties}>
            <div>
              <b><NumeroRolando texto={String(dados.totalClientes)} /></b>
              <small>{dados.totalClientes === 1 ? "cliente no total" : "clientes no total"}</small>
            </div>
            <div>
              <b><NumeroRolando texto={`${conversao}%`} /></b>
              <small>viraram venda ({dados.ganhos} de {dados.totalClientes})</small>
            </div>
          </div>
          <EntradasPorSemana etapas={ETAPAS} />
        </>
      ) : null}
    </div>
  );
}
