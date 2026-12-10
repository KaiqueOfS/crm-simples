import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmarExclusaoDialog } from "@/components/ui/confirmar-exclusao-dialog";
import { AgendaHeader, type Visualizacao } from "@/components/agenda/AgendaHeader";
import { AgendaItem, compromissosDoDia, type AcoesCompromisso } from "@/components/agenda/AgendaItem";
import { VisaoSemana } from "@/components/agenda/VisaoSemana";
import { VisaoMes } from "@/components/agenda/VisaoMes";
import { CompromissoDialog } from "@/components/agenda/CompromissoDialog";
import { hoje, hojeChave, MESES, dataPorExtenso, datasDaSemana, paraChave } from "@/lib/datas";
import { agendamentosApi, type Agendamento, type AgendamentoInput } from "@/lib/api";

/**
 * Agenda — responde "quem eu preciso atender e o que eu preciso fazer?".
 * Visões Hoje, Semana e Mês dos compromissos do usuário, com cadastro,
 * edição e exclusão integrados ao backend real (`agendamentosApi`).
 *
 * Semana e Mês vivem em components/agenda/Visao{Semana,Mes}.tsx (lógica
 * substancial o bastante pra justificar arquivo próprio); Hoje é simples o
 * bastante pra ficar aqui mesmo, como função interna deste arquivo.
 *
 * Preparado para a futura integração Agenda → Meu Dia: quando o "Próximo
 * compromisso" da tela inicial passar a vir da API real em vez do mock
 * atual, ele pode reaproveitar `agendamentosApi.list()` e `AgendaItem` —
 * nada nesta fase precisa mudar para isso acontecer.
 */

/* ─── Visão: Hoje ────────────────────────────────────────── */
function VisaoHoje({
  compromissos,
  selecionadoId,
  aoSelecionar,
  aoEditar,
  aoExcluir,
  aoConcluir,
}: AcoesCompromisso & { compromissos: Agendamento[] }) {
  const doDia = compromissosDoDia(compromissos, hojeChave());
  const rotulo = dataPorExtenso(hoje());

  return (
    <div>
      <h3 className="o-h3 first-letter:uppercase">{rotulo}</h3>
      {doDia.length === 0 ? (
        <div className="o-vazio">
          <CalendarDays aria-hidden="true" />
          <b>Nenhum compromisso hoje</b>
          <em>Aproveite o dia livre!</em>
        </div>
      ) : (
        doDia.map((compromisso) => (
          <AgendaItem
            key={compromisso.id}
            compromisso={compromisso}
            selecionado={selecionadoId === compromisso.id}
            aoClicar={() => aoSelecionar(compromisso.id)}
            aoEditar={() => aoEditar(compromisso)}
            aoExcluir={() => aoExcluir(compromisso)}
            aoConcluir={() => aoConcluir(compromisso)}
          />
        ))
      )}
    </div>
  );
}

export default function Agenda() {
  const [searchParams] = useSearchParams();

  const [compromissos, setCompromissos] = useState<Agendamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [visao, setVisao] = useState<Visualizacao>("hoje");
  const [selecionadoId, setSelecionadoId] = useState<number | null>(null);
  const [dataBase, setDataBase] = useState(hoje());
  const [anoCalendario, setAnoCalendario] = useState(hoje().getFullYear());
  const [mesCalendario, setMesCalendario] = useState(hoje().getMonth());
  const [dataSelecionada, setDataSelecionada] = useState(hojeChave());

  const [formAberto, setFormAberto] = useState(false);
  const [compromissoEmEdicao, setCompromissoEmEdicao] = useState<Agendamento | null>(null);
  const [compromissoParaExcluir, setCompromissoParaExcluir] = useState<Agendamento | null>(null);

  // Evita disparar dois PATCH /concluir para o mesmo compromisso quando o
  // usuário clica duas vezes rápido antes da UI atualizar.
  const concluindoIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    void carregarCompromissos();
  }, []);

  // Deep-link vindo do Meu Dia (?compromissoId=X): seleciona/expande o
  // compromisso correspondente assim que a lista termina de carregar. Como o
  // Meu Dia só linka compromissos de hoje, a visão "Hoje" (padrão) já basta.
  useEffect(() => {
    const idParam = searchParams.get("compromissoId");
    if (!idParam) return;
    const id = Number(idParam);
    if (compromissos.some((c) => c.id === id)) {
      setSelecionadoId(id);
    }
  }, [compromissos, searchParams]);

  async function carregarCompromissos() {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await agendamentosApi.list();
      setCompromissos(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível carregar a agenda.");
    } finally {
      setCarregando(false);
    }
  }

  function alternarSelecao(id: number) {
    setSelecionadoId((atual) => (atual === id ? null : id));
  }

  // O dia selecionado acompanha o mês exibido: no mês atual é hoje; nos
  // outros, o dia 1 (senão a lista ficaria presa ao dia do mês anterior).
  function chaveInicialDoMes(ano: number, mes: number): string {
    const h = hoje();
    if (ano === h.getFullYear() && mes === h.getMonth()) return hojeChave();
    return `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
  }

  function irParaMes(ano: number, mes: number) {
    setAnoCalendario(ano);
    setMesCalendario(mes);
    setDataSelecionada(chaveInicialDoMes(ano, mes));
    setSelecionadoId(null);
  }

  function mudarVisao(nova: Visualizacao) {
    // Cada visão abre no período atual, nunca onde a anterior parou.
    setDataBase(hoje());
    setAnoCalendario(hoje().getFullYear());
    setMesCalendario(hoje().getMonth());
    setDataSelecionada(hojeChave());
    setVisao(nova);
    setSelecionadoId(null);
  }

  function periodoAnterior() {
    if (visao === "semana") {
      const d = new Date(dataBase);
      d.setDate(d.getDate() - 7);
      setDataBase(d);
    } else if (visao === "mes") {
      if (mesCalendario === 0) irParaMes(anoCalendario - 1, 11);
      else irParaMes(anoCalendario, mesCalendario - 1);
    }
  }

  function proximoPeriodo() {
    if (visao === "semana") {
      const d = new Date(dataBase);
      d.setDate(d.getDate() + 7);
      setDataBase(d);
    } else if (visao === "mes") {
      if (mesCalendario === 11) irParaMes(anoCalendario + 1, 0);
      else irParaMes(anoCalendario, mesCalendario + 1);
    }
  }

  function rotuloPeriodo(): string {
    if (visao === "hoje") {
      return hoje().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
    }
    if (visao === "semana") {
      const semana = datasDaSemana(dataBase);
      const primeiro = semana[0];
      const ultimo = semana[6];
      const mesDe = (d: Date) => MESES[d.getMonth()].toLowerCase();
      if (primeiro.getFullYear() !== ultimo.getFullYear()) {
        return `${primeiro.getDate()} de ${mesDe(primeiro)} de ${primeiro.getFullYear()} – ${ultimo.getDate()} de ${mesDe(ultimo)} de ${ultimo.getFullYear()}`;
      }
      if (primeiro.getMonth() === ultimo.getMonth()) {
        return `${primeiro.getDate()} – ${ultimo.getDate()} de ${mesDe(ultimo)} de ${ultimo.getFullYear()}`;
      }
      return `${primeiro.getDate()} de ${mesDe(primeiro)} – ${ultimo.getDate()} de ${mesDe(ultimo)} de ${ultimo.getFullYear()}`;
    }
    return `${MESES[mesCalendario]} de ${anoCalendario}`;
  }

  // Texto curto do botão entre as setas (cabe em 320 px): "29 nov – 5 dez",
  // "6 – 12 dez" ou "Dezembro 2026". O ano entra quando não é o atual.
  function rotuloNavegacao(): string {
    if (visao === "mes") return `${MESES[mesCalendario]} ${anoCalendario}`;
    const semana = datasDaSemana(dataBase);
    const primeiro = semana[0];
    const ultimo = semana[6];
    const mesCurto = (d: Date) => MESES[d.getMonth()].slice(0, 3).toLowerCase();
    const anoAtual = hoje().getFullYear();
    const virouAno = primeiro.getFullYear() !== ultimo.getFullYear();
    const sufixo = virouAno || ultimo.getFullYear() !== anoAtual ? ` ${ultimo.getFullYear()}` : "";
    if (primeiro.getMonth() === ultimo.getMonth() && !virouAno) {
      return `${primeiro.getDate()} – ${ultimo.getDate()} ${mesCurto(ultimo)}${sufixo}`;
    }
    return `${primeiro.getDate()} ${mesCurto(primeiro)} – ${ultimo.getDate()} ${mesCurto(ultimo)}${sufixo}`;
  }

  function dataPadraoParaNovoCompromisso(): string {
    if (visao === "mes") return dataSelecionada;
    if (visao === "semana") return paraChave(dataBase);
    return hojeChave();
  }

  function abrirCriacao() {
    setCompromissoEmEdicao(null);
    setFormAberto(true);
  }

  function abrirEdicao(compromisso: Agendamento) {
    setCompromissoEmEdicao(compromisso);
    setFormAberto(true);
  }

  async function salvarCompromisso(valores: AgendamentoInput) {
    try {
      if (compromissoEmEdicao) {
        await agendamentosApi.update(compromissoEmEdicao.id, valores);
        toast.success("Compromisso atualizado");
      } else {
        await agendamentosApi.create(valores);
        toast.success("Compromisso criado");
      }
      setFormAberto(false);
      setCompromissoEmEdicao(null);
      await carregarCompromissos();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o compromisso.");
    }
  }

  async function concluirCompromisso(compromisso: Agendamento) {
    if (concluindoIdsRef.current.has(compromisso.id)) return;
    concluindoIdsRef.current.add(compromisso.id);
    try {
      const atualizado = await agendamentosApi.concluir(compromisso.id);
      setCompromissos((atual) => atual.map((c) => (c.id === atualizado.id ? atualizado : c)));
      toast.success("Compromisso concluído");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível concluir o compromisso.");
    } finally {
      concluindoIdsRef.current.delete(compromisso.id);
    }
  }

  async function confirmarExclusao() {
    if (!compromissoParaExcluir) return;
    // Se a API recusar, o erro sobe para a confirmação, que mostra o motivo.
    await agendamentosApi.remove(compromissoParaExcluir.id);
    setCompromissoParaExcluir(null);
    setSelecionadoId(null);
    toast.success("Compromisso removido");
    await carregarCompromissos();
  }

  return (
    <div className="o-pg o-pg-agenda">
      <AgendaHeader
        visao={visao}
        aoMudarVisao={mudarVisao}
        rotuloPeriodo={rotuloPeriodo()}
        rotuloNavegacao={visao === "hoje" ? "" : rotuloNavegacao()}
        aoAnterior={periodoAnterior}
        aoProximo={proximoPeriodo}
        aoHoje={() => mudarVisao(visao)}
        aoNovoCompromisso={abrirCriacao}
      />

      <div className="o-sobe" style={{ "--d": "0.14s" } as React.CSSProperties}>
        {erro ? (
          <div className="o-vazio" role="alert">
            <AlertTriangle aria-hidden="true" />
            <b>Não foi possível carregar a agenda</b>
            <em className="break-words">{erro}</em>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void carregarCompromissos()}>
              Tentar novamente
            </Button>
          </div>
        ) : carregando ? (
          <div aria-busy="true" aria-label="Carregando agenda">
            {[0, 1, 2].map((k) => (
              <div key={k} className="o-row o-esqueleto" style={{ marginBottom: 9 }} />
            ))}
          </div>
        ) : (
          <>
            {visao === "hoje" && (
              <VisaoHoje
                compromissos={compromissos}
                selecionadoId={selecionadoId}
                aoSelecionar={alternarSelecao}
                aoEditar={abrirEdicao}
                aoExcluir={setCompromissoParaExcluir}
                aoConcluir={concluirCompromisso}
              />
            )}
            {visao === "semana" && (
              <VisaoSemana
                compromissos={compromissos}
                dataBase={dataBase}
                aoAnterior={periodoAnterior}
                aoProximo={proximoPeriodo}
                selecionadoId={selecionadoId}
                aoSelecionar={alternarSelecao}
                aoEditar={abrirEdicao}
                aoExcluir={setCompromissoParaExcluir}
                aoConcluir={concluirCompromisso}
              />
            )}
            {visao === "mes" && (
              <VisaoMes
                compromissos={compromissos}
                ano={anoCalendario}
                mes={mesCalendario}
                dataSelecionada={dataSelecionada}
                aoSelecionarData={(d) => { setDataSelecionada(d); setSelecionadoId(null); }}
                selecionadoId={selecionadoId}
                aoSelecionar={alternarSelecao}
                aoEditar={abrirEdicao}
                aoExcluir={setCompromissoParaExcluir}
                aoConcluir={concluirCompromisso}
              />
            )}
          </>
        )}
      </div>

      <CompromissoDialog
        aberto={formAberto}
        compromisso={compromissoEmEdicao}
        dataPadrao={dataPadraoParaNovoCompromisso()}
        aoFechar={() => { setFormAberto(false); setCompromissoEmEdicao(null); }}
        aoSalvar={salvarCompromisso}
      />

      {compromissoParaExcluir && (
        <ConfirmarExclusaoDialog
          titulo="Remover compromisso"
          nomeItem={compromissoParaExcluir.titulo}
          aoCancelar={() => setCompromissoParaExcluir(null)}
          aoConfirmar={confirmarExclusao}
        />
      )}
    </div>
  );
}
