import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompromissoDialog } from "@/components/agenda/CompromissoDialog";
import { Baralho } from "@/components/meu-dia/Baralho";
import { dataPorExtenso, formatarHora, hojeChave, paraDataLocal } from "@/lib/datas";
import { agendamentosApi, type Agendamento, type AgendamentoInput } from "@/lib/api";
import { useEstiloRelogio } from "@/lib/estiloRelogio";
import { plural } from "@/lib/meuDia";
import { segundosDaHora, situacaoDaCarta, textoAtrasoDaLinha } from "@/lib/relogioMeuDia";
import { useMeuDia } from "@/hooks/useMeuDia";
import { useAgoraSaoPaulo } from "@/hooks/useAgoraSaoPaulo";
import { useAbrirWhatsappDoCliente } from "@/hooks/useAbrirWhatsappDoCliente";
import "@/components/meu-dia/meu-dia.css";

/**
 * Meu Dia (/hoje): os compromissos pendentes de hoje como um baralho de
 * cartas, com contagem em tempo real, e a lista do dia logo abaixo.
 *
 * Os dados vêm de GET /api/meu-dia (o backend decide qual é "hoje" no fuso
 * de São Paulo). Concluir é otimista: a carta sai na hora, a API confirma, e
 * o aviso oferece "Desfazer" (volta o status para PENDENTE). Se a API falhar,
 * a carta volta e o erro aparece.
 */

type Estado = "pendente" | "atrasado" | "concluido" | "cancelado";

const porHora = (a: Agendamento, b: Agendamento) => segundosDaHora(a.hora) - segundosDaHora(b.hora) || a.id - b.id;

function mensagemDeErro(err: unknown, padrao: string): string {
  return err instanceof Error && err.message ? err.message : padrao;
}

function Esqueleto() {
  const bloco = "animate-pulse rounded-full bg-surface-2";
  return (
    <div className="md-pagina" aria-busy="true" aria-label="Carregando seu dia">
      <div className={`${bloco} h-3.5 w-44`} />
      <div className={`${bloco} mt-3 h-8 w-64`} />
      <div className={`${bloco} mt-5 h-[5px] w-full`} />
      <div className="mt-5 h-[474px] animate-pulse rounded-[30px] bg-surface-2" />
      <div className="mt-8 space-y-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${bloco} h-4 w-full`} />
        ))}
      </div>
    </div>
  );
}

export default function Hoje() {
  const { dados, carregando, erro, recarregar } = useMeuDia();
  const agora = useAgoraSaoPaulo();
  const [estilo] = useEstiloRelogio();
  const { abrirWhatsapp, abrindoWhatsapp } = useAbrirWhatsappDoCliente();

  const [reagendando, setReagendando] = useState<Agendamento | null>(null);
  // Concluídos que a tela já tirou do baralho, mas que o painel ainda traz como pendentes.
  const [escondidos, setEscondidos] = useState<Set<number>>(new Set());
  // Carta da frente escolhida pelo usuário (null = a mais cedo).
  const [frenteId, setFrenteId] = useState<number | null>(null);
  const emConclusao = useRef(new Set<number>());

  const lista = useMemo(() => [...(dados?.compromissosHoje ?? [])].sort(porHora), [dados]);
  const pendentes = useMemo(() => lista.filter((a) => a.status === "PENDENTE" && !escondidos.has(a.id)), [lista, escondidos]);

  // Quando o painel confirma que o compromisso já não é pendente, ele deixa de precisar ficar escondido.
  useEffect(() => {
    if (!dados) return;
    setEscondidos((atual) => {
      if (atual.size === 0) return atual;
      const aindaPendentes = new Set(dados.compromissosHoje.filter((a) => a.status === "PENDENTE" && atual.has(a.id)).map((a) => a.id));
      return aindaPendentes.size === atual.size ? atual : aindaPendentes;
    });
  }, [dados]);

  // Baralho: mesma ordem do dia (os atrasados vêm antes, por terem horário menor), girada até a carta da frente.
  const fila = useMemo(() => {
    if (pendentes.length === 0) return [];
    const i = Math.max(0, frenteId == null ? 0 : pendentes.findIndex((a) => a.id === frenteId));
    return [...pendentes.slice(i), ...pendentes.slice(0, i)];
  }, [pendentes, frenteId]);
  const posicao = fila.length > 0 ? pendentes.findIndex((a) => a.id === fila[0].id) + 1 : 0;

  const atrasados = pendentes.filter((a) => situacaoDaCarta(a.data, a.hora, agora).atrasado).length;
  const concluidos = lista.filter((a) => a.status === "CONCLUIDO" || (a.status === "PENDENTE" && escondidos.has(a.id))).length;
  const total = concluidos + pendentes.length;

  function esconder(id: number, ocultar: boolean) {
    setEscondidos((atual) => {
      const novo = new Set(atual);
      if (ocultar) novo.add(id);
      else novo.delete(id);
      return novo;
    });
  }

  async function concluir(a: Agendamento) {
    if (emConclusao.current.has(a.id)) return;
    emConclusao.current.add(a.id);
    const seguinte = fila.find((c) => c.id !== a.id)?.id ?? null;
    esconder(a.id, true);
    setFrenteId(seguinte);
    try {
      await agendamentosApi.concluir(a.id);
    } catch (err) {
      esconder(a.id, false);
      setFrenteId(a.id);
      toast.error(mensagemDeErro(err, "Não foi possível concluir o compromisso."));
      emConclusao.current.delete(a.id);
      return;
    }
    emConclusao.current.delete(a.id);
    toast(`${a.pessoa}: concluído`, {
      duration: 6000,
      action: { label: "Desfazer", onClick: () => void desfazer(a) },
    });
    await recarregar();
  }

  /** Volta o compromisso para PENDENTE com os mesmos dados; o horário decide se reaparece como atrasado. */
  async function desfazer(a: Agendamento) {
    const valores: AgendamentoInput = {
      titulo: a.titulo,
      pessoa: a.pessoa,
      clienteId: a.clienteId,
      data: a.data,
      hora: a.hora,
      categoria: a.categoria,
      lembrete: a.lembrete,
      status: "PENDENTE",
      localAtendimento: a.localAtendimento ?? undefined,
    };
    try {
      await agendamentosApi.update(a.id, valores);
    } catch (err) {
      toast.error(`Não foi possível desfazer. ${mensagemDeErro(err, "Tente de novo.")}`);
      return;
    }
    esconder(a.id, false);
    setFrenteId(null);
    toast.success("Compromisso reaberto");
    await recarregar();
  }

  async function salvarReagendamento(valores: AgendamentoInput) {
    if (!reagendando) return;
    try {
      await agendamentosApi.update(reagendando.id, valores);
      toast.success("Compromisso atualizado");
      setReagendando(null);
      await recarregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, "Não foi possível salvar o compromisso."));
    }
  }

  /* ── Erro na primeira carga ── */
  if (!dados && erro && !carregando) {
    return (
      <div className="md-pagina">
        <div className="md-erro" role="alert">
          <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-orbis-red/70" strokeWidth={1.5} />
          <p className="text-sm font-semibold text-foreground">Não foi possível carregar seus compromissos</p>
          <p className="mt-1 break-words text-xs text-muted-foreground">{erro}</p>
          <Button variant="outline" size="sm" className="mt-4 min-h-11" onClick={() => void recarregar()}>
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  /* ── Carregando ── */
  if (!dados) return <Esqueleto />;

  const vazio = total === 0;
  const emOrdem = !vazio && pendentes.length === 0;
  const barras = Math.min(total, 10);
  const barrasCheias = total === 0 ? 0 : Math.round((concluidos / total) * barras);

  return (
    <div className="md-pagina">
      {erro && (
        <div className="md-aviso" role="alert">
          <span>Não consegui atualizar agora. Mostrando o último painel carregado.</span>
          <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => void recarregar()}>
            Atualizar
          </Button>
        </div>
      )}

      <p className="md-data">{dataPorExtenso(paraDataLocal(agora.data))}</p>
      <h1 className="md-titulo" aria-live="polite">
        {vazio ? (
          "Nada marcado para hoje"
        ) : emOrdem ? (
          "Tudo concluído por hoje"
        ) : (
          <>
            <span className="md-n">{pendentes.length}</span> para hoje,{" "}
            {atrasados > 0 ? (
              <>
                <span className="md-n md-n-atraso">{atrasados}</span> {plural(atrasados, "atrasado", "atrasados")}
              </>
            ) : (
              "nada atrasado"
            )}
          </>
        )}
      </h1>

      {total > 0 && (
        <div className="md-progresso">
          <div className="md-barras" aria-hidden="true">
            {Array.from({ length: barras }, (_, k) => (
              <i key={k} className={k < barrasCheias ? "f" : undefined} />
            ))}
          </div>
          <small>
            {concluidos} de {total} {plural(total, "feito", "feitos")}
          </small>
        </div>
      )}

      {fila.length > 0 ? (
        <Baralho
          fila={fila}
          posicao={posicao}
          total={pendentes.length}
          agora={agora}
          estilo={estilo}
          abrindoWhatsapp={abrindoWhatsapp}
          aoConcluir={(a) => void concluir(a)}
          aoReagendar={setReagendando}
          aoWhatsapp={(a) => void abrirWhatsapp(a.clienteId)}
          aoPassar={() => setFrenteId(fila[1]?.id ?? null)}
        />
      ) : (
        <div className="md-vazio">
          <img src="/logo-orbis.svg" alt="" />
          <h2>{vazio ? "Agenda livre" : "Dia em ordem"}</h2>
          <p>
            {vazio
              ? "Que tal marcar um retorno ou um novo atendimento?"
              : `Você concluiu ${concluidos} ${plural(concluidos, "compromisso", "compromissos")} hoje. Nada mais para hoje.`}
          </p>
          {vazio && <Link to="/agenda">Abrir a agenda</Link>}
        </div>
      )}

      <div className="md-secao">
        <h2>Seu dia</h2>
        <Link to="/agenda">Ver agenda</Link>
      </div>

      {lista.length === 0 ? (
        <p className="md-vazio-lista">Nenhum compromisso para hoje.</p>
      ) : (
        <ol className="md-lista" aria-label="Compromissos de hoje">
          {lista.map((a) => {
            const feito = a.status === "CONCLUIDO" || escondidos.has(a.id);
            const sit = a.status === "PENDENTE" && !feito ? situacaoDaCarta(a.data, a.hora, agora) : null;
            const estado: Estado = feito ? "concluido" : a.status === "CANCELADO" ? "cancelado" : sit?.atrasado ? "atrasado" : "pendente";
            const oQue = a.localAtendimento === "EXTERNO" ? `${a.titulo}, externo` : a.titulo;
            return (
              <li key={a.id} className="md-linha" data-estado={estado}>
                <time dateTime={a.hora.slice(0, 5)}>{formatarHora(a.hora)}</time>
                <i aria-hidden="true" />
                <div className="md-quem">
                  <b>{a.pessoa}</b>
                  <em>
                    {estado === "concluido"
                      ? `Concluído · ${oQue}`
                      : estado === "cancelado"
                        ? `Cancelado · ${oQue}`
                        : estado === "atrasado"
                          ? `${textoAtrasoDaLinha(a.data, a.hora, agora)} · ${oQue}`
                          : oQue}
                  </em>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <CompromissoDialog
        aberto={reagendando !== null}
        compromisso={reagendando}
        dataPadrao={hojeChave()}
        aoFechar={() => setReagendando(null)}
        aoSalvar={salvarReagendamento}
      />
    </div>
  );
}
