import { useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, ChevronRight, MessageCircle, Plus, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar-inicial";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ConfirmarExclusaoDialog } from "@/components/ui/confirmar-exclusao-dialog";
import { ClienteFormDialog, type ClienteFormValues } from "@/components/clientes/ClienteFormDialog";
import { SecaoProximosCompromissos } from "@/components/clientes/SecaoProximosCompromissos";
import { SecaoHistorico } from "@/components/clientes/SecaoHistorico";
import { agendamentosApi, clientesApi, STATUS_LIST, type Cliente, type Status } from "@/lib/api";
import { linkWhatsapp } from "@/lib/utils/whatsapp";

/**
 * Tela operacional principal: listagem, busca, filtro por status, cadastro,
 * edição, exclusão e mudança de etapa no funil — tudo integrado à API real.
 *
 * Layout em split-view a partir do breakpoint `lg`: lista à esquerda, painel
 * de detalhes fixo à direita. Em telas menores o detalhe abre como bottom
 * sheet. O conteúdo do detalhe fica isolado em `DetalheConteudo`: cabeçalho
 * (nome, status editável, telefone) → informações (e-mail, quando existir)
 * → observações → ações rápidas (WhatsApp, Editar). Histórico, próxima ação,
 * arquivos e integração com Agenda/Financeiro entram como novos blocos nesse
 * mesmo padrão quando o backend passar a suportar esses dados.
 */

const STATUS_CFG: Record<Status, { rotulo: string; selo: string }> = {
  NOVO:       { rotulo: "Novo",        selo: "o-tag-b" },
  CONTATADO:  { rotulo: "Contatado",   selo: "o-tag-p" },
  NEGOCIACAO: { rotulo: "Negociação",  selo: "o-tag-a" },
  PROPOSTA:   { rotulo: "Proposta",    selo: "o-tag-b" },
  GANHO:      { rotulo: "Ganho",       selo: "o-tag-g" },
  PERDIDO:    { rotulo: "Perdido",     selo: "o-tag-r" },
};

/** Formata o `createdAt` (já vindo da API) para "Cliente desde 15 de jan. de 2026". */
function clienteDesde(createdAt: string): string {
  return new Date(createdAt).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
}

export default function Clientes() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  // Resultado da consulta atual (muda com busca e filtro) e total real da
  // conta (só muda ao carregar sem filtro, criar ou excluir).
  const [totalClientes, setTotalClientes] = useState(0);
  const [totalGeral, setTotalGeral] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [busca, setBusca] = useState("");
  const [buscaEfetiva, setBuscaEfetiva] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<Status | "TODOS">("TODOS");

  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [clienteEmEdicao, setClienteEmEdicao] = useState<Cliente | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  // Cliente em exclusão + quantos compromissos estão vinculados a ele
  // (null = não deu para consultar). Esses compromissos continuam na agenda.
  const [exclusao, setExclusao] = useState<{ cliente: Cliente; compromissos: number | null } | null>(null);

  // Pesquisa instantânea: aguarda uma pequena pausa de digitação antes de
  // consultar a API, para não disparar uma requisição a cada tecla.
  useEffect(() => {
    const id = setTimeout(() => setBuscaEfetiva(busca), 300);
    return () => clearTimeout(id);
  }, [busca]);

  useEffect(() => {
    let cancelado = false;
    carregarClientes(() => cancelado);
    return () => { cancelado = true; };
  }, [buscaEfetiva, filtroStatus]);

  // Deep-link vindo do Meu Dia (?clienteId=X): busca o cliente direto pela
  // API (funciona independente de busca/filtro/paginação da lista atual),
  // abre o painel e limpa o parâmetro da URL depois de carregar — sem hack,
  // usando o próprio setSearchParams do React Router.
  useEffect(() => {
    const idParam = searchParams.get("clienteId");
    if (!idParam) return;

    clientesApi
      .get(Number(idParam))
      .then((cliente) => setClienteSelecionado(cliente))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Não foi possível abrir este cliente."))
      .finally(() => {
        setSearchParams(
          (atual) => {
            const proximo = new URLSearchParams(atual);
            proximo.delete("clienteId");
            return proximo;
          },
          { replace: true },
        );
      });
  }, [searchParams, setSearchParams]);

  async function carregarClientes(isCancelado: () => boolean = () => false) {
    setCarregando(true);
    setErro(null);
    try {
      const resposta = await clientesApi.list({
        tamanho: 50,
        termo: buscaEfetiva || undefined,
        status: filtroStatus === "TODOS" ? undefined : filtroStatus,
      });
      if (isCancelado()) return;
      setClientes(resposta.conteudo);
      setTotalClientes(resposta.totalElementos);
      if (!buscaEfetiva && filtroStatus === "TODOS") setTotalGeral(resposta.totalElementos);
    } catch (err) {
      if (isCancelado()) return;
      setErro(err instanceof Error ? err.message : "Não foi possível carregar os clientes.");
    } finally {
      if (!isCancelado()) setCarregando(false);
    }
  }

  function abrirCriacao() {
    setClienteEmEdicao(null);
    setFormAberto(true);
  }

  function abrirEdicao(cliente: Cliente) {
    setClienteEmEdicao(cliente);
    setFormAberto(true);
  }

  async function salvarCliente(valores: ClienteFormValues) {
    try {
      if (clienteEmEdicao) {
        const atualizado = await clientesApi.update(clienteEmEdicao.id, { ...valores, statusLead: clienteEmEdicao.statusLead });
        setClientes((atual) => atual.map((c) => (c.id === atualizado.id ? atualizado : c)));
        setClienteSelecionado((atual) => (atual && atual.id === atualizado.id ? atualizado : atual));
        toast.success("Cliente atualizado");
      } else {
        const criado = await clientesApi.create({ ...valores, statusLead: "NOVO" });
        setTotalGeral((t) => (t === null ? t : t + 1));
        if (!buscaEfetiva && filtroStatus === "TODOS") {
          setClientes((atual) => [criado, ...atual]);
          setTotalClientes((t) => t + 1);
        } else {
          // Com busca ou filtro ativo o novo cliente pode não combinar: recarrega a consulta.
          void carregarClientes();
        }
        toast.success("Cliente cadastrado");
      }
      setFormAberto(false);
      setClienteEmEdicao(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o cliente.");
    }
  }

  // Antes de confirmar, conta os compromissos do cliente: eles não são
  // apagados (a regra do backend desvincula o cliente), e a pessoa precisa saber.
  async function pedirExclusao(cliente: Cliente) {
    let compromissos: number | null = null;
    try {
      compromissos = (await agendamentosApi.listarPorCliente(cliente.id)).length;
    } catch {
      compromissos = null;
    }
    setExclusao({ cliente, compromissos });
  }

  async function confirmarExclusao() {
    if (!exclusao) return;
    // Se a API recusar, o erro sobe para a confirmação, que mostra o motivo
    // e continua aberta (o detalhe fica aberto por trás).
    const id = exclusao.cliente.id;
    await clientesApi.remove(id);
    setClientes((atual) => atual.filter((c) => c.id !== id));
    setTotalClientes((t) => Math.max(0, t - 1));
    setTotalGeral((t) => (t === null ? t : Math.max(0, t - 1)));
    setClienteSelecionado(null);
    setExclusao(null);
    toast.success("Cliente removido");
  }

  async function mudarStatus(cliente: Cliente, status: Status) {
    try {
      const atualizado = await clientesApi.updateStatus(cliente.id, status);
      setClientes((atual) => atual.map((c) => (c.id === atualizado.id ? atualizado : c)));
      setClienteSelecionado((atual) => (atual && atual.id === atualizado.id ? atualizado : atual));
      toast.success("Status atualizado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível atualizar o status.");
    }
  }

  const semResultado = buscaEfetiva !== "" || filtroStatus !== "TODOS";
  const desktop = useMediaQuery("(min-width: 1024px)");

  const detalhe = (c: Cliente) => (
    <DetalheConteudo
      cliente={c}
      aoFechar={() => setClienteSelecionado(null)}
      aoEditar={() => abrirEdicao(c)}
      aoExcluir={() => void pedirExclusao(c)}
      aoMudarStatus={(status) => mudarStatus(c, status)}
    />
  );

  // Total real da conta; com busca ou filtro, soma quantos foram encontrados.
  const filtrando = buscaEfetiva !== "" || filtroStatus !== "TODOS";
  const textoTotal = totalGeral === null ? "" : `${totalGeral} ${totalGeral === 1 ? "cliente no funil" : "clientes no funil"}`;
  const textoEncontrados = totalClientes === 0 ? "nenhum encontrado" : `${totalClientes} ${totalClientes === 1 ? "encontrado" : "encontrados"}`;
  const subtitulo = !filtrando || carregando ? textoTotal : textoTotal ? `${textoTotal} · ${textoEncontrados}` : textoEncontrados;

  return (
    <div className="o-pg o-pg-larga">
      <div className="o-th o-sobe" style={{ "--d": "0.04s" } as React.CSSProperties}>
        <div>
          <h1 className="o-d o-titulo">Clientes</h1>
          <div className="o-sub" aria-live="polite">{subtitulo}</div>
        </div>
        <button type="button" className="o-add" onClick={abrirCriacao}>
          <Plus aria-hidden="true" />
          Novo
        </button>
      </div>

      <label className="o-busca o-sobe" style={{ "--d": "0.08s" } as React.CSSProperties}>
        <Search aria-hidden="true" />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente" autoComplete="off" aria-label="Buscar cliente" />
      </label>

      <div role="radiogroup" aria-label="Filtrar por etapa" className="o-fchips o-sobe" style={{ "--d": "0.1s" } as React.CSSProperties}>
        {(["TODOS", ...STATUS_LIST] as const).map((status) => (
          <label key={status} className="o-chip">
            <input type="radio" name="filtro-status" checked={filtroStatus === status} onChange={() => setFiltroStatus(status)} />
            {status === "TODOS" ? "Todos" : STATUS_CFG[status].rotulo}
          </label>
        ))}
      </div>

      <div className="o-split">
        <div className="min-w-0">
          {erro ? (
            <div className="o-vazio" role="alert">
              <AlertTriangle aria-hidden="true" />
              <b>Não foi possível carregar os clientes</b>
              <em className="break-words">{erro}</em>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void carregarClientes()}>
                Tentar novamente
              </Button>
            </div>
          ) : carregando ? (
            <div aria-busy="true" aria-label="Carregando clientes" className="space-y-[9px]">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="o-row o-esqueleto" />
              ))}
            </div>
          ) : clientes.length === 0 ? (
            <div className="o-vazio">
              <Users aria-hidden="true" />
              <b>{semResultado ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}</b>
              <em>{semResultado ? "Tente outro termo ou filtro" : "Adicione seu primeiro cliente"}</em>
            </div>
          ) : (
            <ul className="o-lista-clientes">
              {clientes.map((cliente, k) => (
                <li key={cliente.id}>
                  <CardCliente
                    cliente={cliente}
                    atraso={Math.min(k, 8) * 0.05 + 0.12}
                    selecionado={cliente.id === clienteSelecionado?.id}
                    aoClicar={() => setClienteSelecionado(cliente)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Painel de detalhes (desktop) */}
        {desktop && (
          <div className="o-painel">
            {clienteSelecionado ? (
              detalhe(clienteSelecionado)
            ) : (
              <div className="o-vazio">
                <Users aria-hidden="true" />
                <em>Selecione um cliente para ver os detalhes</em>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Detalhe como folha (celular e tablet) */}
      {!desktop && (
        <Dialog open={clienteSelecionado !== null} onOpenChange={(aberto) => !aberto && setClienteSelecionado(null)}>
          <DialogContent showClose={false} aria-describedby={undefined}>
            <DialogTitle className="sr-only">Detalhes do cliente</DialogTitle>
            {clienteSelecionado && detalhe(clienteSelecionado)}
          </DialogContent>
        </Dialog>
      )}

      <ClienteFormDialog
        aberto={formAberto}
        cliente={clienteEmEdicao}
        aoFechar={() => { setFormAberto(false); setClienteEmEdicao(null); }}
        aoSalvar={salvarCliente}
      />

      {exclusao && (
        <ConfirmarExclusaoDialog
          titulo="Remover cliente"
          nomeItem={exclusao.cliente.nome}
          aviso={avisoCompromissos(exclusao.compromissos)}
          aoCancelar={() => setExclusao(null)}
          aoConfirmar={confirmarExclusao}
        />
      )}
    </div>
  );
}

function avisoCompromissos(n: number | null): string | undefined {
  if (n === null) return "Não foi possível verificar os compromissos deste cliente. Se houver algum, ele continuará na agenda, sem cliente vinculado.";
  if (n === 0) return undefined;
  return n === 1
    ? "Este cliente tem 1 compromisso. Ele continuará na agenda, sem cliente vinculado."
    : `Este cliente tem ${n} compromissos. Eles continuarão na agenda, sem cliente vinculado.`;
}

function SeloStatus({ status }: { status: Status }) {
  const cfg = STATUS_CFG[status];
  return <span className={cn("o-tag", cfg.selo)}>{cfg.rotulo}</span>;
}

/* ─── Linha de cliente na lista ──────────────────────────── */
function CardCliente({ cliente, selecionado, atraso, aoClicar }: { cliente: Cliente; selecionado: boolean; atraso: number; aoClicar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      aria-pressed={selecionado}
      className="o-row"
      style={{ "--d": `${atraso}s` } as React.CSSProperties}
    >
      <Avatar nome={cliente.nome} tamanho="md" />
      <span className="o-rt">
        <b title={cliente.nome}>{cliente.nome}</b>
        <em>{cliente.telefone}</em>
      </span>
      <SeloStatus status={cliente.statusLead} />
      <ChevronRight className="o-chev" aria-hidden="true" />
    </button>
  );
}

/* ─── Conteúdo do detalhe do cliente ─────────────────────── */
function DetalheConteudo({
  cliente,
  aoFechar,
  aoEditar,
  aoExcluir,
  aoMudarStatus,
}: {
  cliente: Cliente;
  aoFechar: () => void;
  aoEditar: () => void;
  aoExcluir: () => void;
  aoMudarStatus: (status: Status) => void;
}) {
  const idEtapa = useId();
  return (
    <div className="o-det">
      {/* Cabeçalho azul-marinho, sem órbita na foto */}
      <div className="o-quem">
        <Avatar nome={cliente.nome} tamanho="md" />
        <div className="min-w-0 flex-1">
          <h2 className="o-d" title={cliente.nome}>{cliente.nome}</h2>
          <em>{cliente.telefone}</em>
          <em className="o-desde">Cliente desde {clienteDesde(cliente.createdAt)}</em>
        </div>
        <button type="button" className="o-x" onClick={aoFechar} aria-label="Fechar detalhes">
          <X aria-hidden="true" />
        </button>
      </div>

      <div className="o-det-corpo o-rola">
        <div className="o-duas">
          <button type="button" className="o-btn o-azul" onClick={() => window.open(linkWhatsapp(cliente.telefone, cliente.nome), "_blank", "noopener,noreferrer")}>
            <MessageCircle aria-hidden="true" />
            WhatsApp
          </button>
          <button type="button" className="o-btn o-suave" onClick={aoEditar}>Editar</button>
        </div>

        <div className="o-fl">
          <label htmlFor={idEtapa}>Etapa do funil</label>
          <select id={idEtapa} className="o-campo" value={cliente.statusLead} onChange={(e) => aoMudarStatus(e.target.value as Status)}>
            {STATUS_LIST.map((s) => (
              <option key={s} value={s}>{STATUS_CFG[s].rotulo}</option>
            ))}
          </select>
        </div>

        {cliente.email && (
          <>
            <h3 className="o-h3">E-mail</h3>
            <p className="o-caixa break-all">{cliente.email}</p>
          </>
        )}

        <h3 className="o-h3">Observações</h3>
        {cliente.observacoes ? (
          <p className="o-caixa whitespace-pre-wrap break-words">{cliente.observacoes}</p>
        ) : (
          <p className="o-mais">Nenhuma observação cadastrada.</p>
        )}

        <SecaoProximosCompromissos clienteId={cliente.id} telefoneCliente={cliente.telefone} nomeCliente={cliente.nome} />
        <SecaoHistorico clienteId={cliente.id} />

        <button type="button" className="o-excluir" onClick={aoExcluir}>
          Excluir cliente
        </button>
      </div>
    </div>
  );
}
