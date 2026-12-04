import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, CalendarDays, Check, Clock, MessageCircle, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CompromissoDialog } from "@/components/agenda/CompromissoDialog";
import { dataPorExtenso, formatarHora, hojeChave } from "@/lib/datas";
import { agendamentosApi, type Agendamento, type AgendamentoInput } from "@/lib/api";
import { iniciais, minutosAgora, minutosDoDia, plural, textoAtraso, textoFaltam } from "@/lib/meuDia";
import { useMeuDia } from "@/hooks/useMeuDia";
import { useAbrirWhatsappDoCliente } from "@/hooks/useAbrirWhatsappDoCliente";
import {
  useAberturaUmaVez,
  useAgora,
  useAnimarMudanca,
  useRecemConcluidos,
  useTrocaSuave,
} from "@/hooks/useMeuDiaMotion";
import { esperaDaAberturaEmSegundos } from "@/components/ui/splash-orbis";
import "./meu-dia.css";

/**
 * Meu Dia — central operacional do Orbis (Fase 12), no desenho do protótipo
 * meu-dia-prototipo.html.
 *
 * Toda a agregação (próximo compromisso, pendentes, concluídos, atrasados)
 * vem pronta de GET /api/meu-dia via useMeuDia. "Atrasado" na linha do tempo
 * segue a regra do backend: pendente que vem ANTES do próximo compromisso (ou
 * qualquer pendente, quando não há próximo). O relógio do aparelho só serve
 * para os textos ("em 56 min", "há 49 min") e para o marcador de agora.
 *
 * Ações reais: Concluir (PUT /concluir), Reagendar (mesmo diálogo da Agenda,
 * PUT do compromisso) e WhatsApp (telefone do cliente).
 */

type Estado = "pendente" | "atrasado" | "concluido" | "cancelado";

type ConteudoCartao =
  | { tipo: "proximo"; compromisso: Agendamento }
  | { tipo: "sem-proximo"; atrasados: number }
  | { tipo: "em-ordem"; concluidos: number }
  | { tipo: "vazio" };

const chaveCartao = (c: ConteudoCartao | null) => (c === null ? "nada" : c.tipo === "proximo" ? `p${c.compromisso.id}` : c.tipo);

/** Atrasos de entrada de cada linha: lacunas que encolhem (não é um metrônomo). */
const ATRASOS_LINHAS = [0.4, 0.5, 0.58, 0.65, 0.71, 0.76];
const DURACAO_ABERTURA_MS = 2200;

/** Mistura âmbar → azul ao longo da linha do tempo (decorativo, usa os tokens). */
function corDaLinha(fracao: number): string {
  const p = Math.round((1 - fracao) * 100);
  return `color-mix(in oklch, var(--orbis-amber) ${p}%, var(--orbis-blue))`;
}

/** Como no protótipo: o cartão diz onde acontece; a linha só marca o que sai do comum ("externo"). */
function textoCartao(c: Agendamento): string {
  if (c.localAtendimento === "ESTABELECIMENTO") return `${c.titulo} no estabelecimento`;
  if (c.localAtendimento === "EXTERNO") return `${c.titulo}, externo`;
  return c.titulo;
}
function textoLinha(c: Agendamento): string {
  return c.localAtendimento === "EXTERNO" ? `${c.titulo}, externo` : c.titulo;
}

/* ─── Esqueleto: mesma forma da tela pronta ──────────────── */
function Esqueleto() {
  const bloco = "animate-pulse rounded-full bg-surface-2";
  return (
    <div className="md-page" aria-busy="true" aria-label="Carregando seu dia">
      <div className={cn(bloco, "h-3.5 w-44")} />
      <div className={cn(bloco, "mt-3 h-7 w-64")} />
      <div className={cn(bloco, "mt-5 h-[5px] w-full")} />
      <div className="mt-5 animate-pulse rounded-[24px] bg-surface-2 p-[18px]">
        <div className="h-4 w-32 rounded-full bg-surface-3" />
        <div className="mt-5 flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-surface-3" />
          <div className="space-y-2">
            <div className="h-5 w-40 rounded-full bg-surface-3" />
            <div className="h-3.5 w-52 rounded-full bg-surface-3" />
          </div>
        </div>
        <div className="mt-5 h-[50px] rounded-2xl bg-surface-3" />
        <div className="mt-2 h-[46px]" />
      </div>
      <div className={cn(bloco, "mt-8 h-5 w-24")} />
      <div className="mt-4 space-y-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className={cn(bloco, "h-3.5 w-10")} />
            <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-surface-2" />
            <div className={cn(bloco, "h-4 flex-1")} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Hoje() {
  const navigate = useNavigate();
  const { dados, carregando, erro, recarregar } = useMeuDia();
  const agora = useAgora();

  const [reagendando, setReagendando] = useState<Agendamento | null>(null);
  const [concluindo, setConcluindo] = useState(false);
  const { abrirWhatsapp, abrindoWhatsapp } = useAbrirWhatsappDoCliente();
  // Guard síncrono: setState só reflete no próximo render, então dois
  // cliques disparados antes do React re-renderizar ainda veriam
  // `concluindo` desatualizado. O ref é atualizado na hora.
  const concluindoRef = useRef(false);

  const proximo = dados?.proximoCompromisso ?? null;
  const totalPendentes = dados?.totalPendentes ?? 0;
  const totalConcluidos = dados?.totalConcluidos ?? 0;
  const totalAtrasados = dados?.totalAtrasados ?? 0;
  const total = totalPendentes + totalConcluidos;
  const agoraMin = minutosAgora(agora);

  const conteudoAlvo = useMemo<ConteudoCartao | null>(() => {
    if (!dados) return null;
    if (dados.proximoCompromisso) return { tipo: "proximo", compromisso: dados.proximoCompromisso };
    if (dados.totalPendentes > 0) return { tipo: "sem-proximo", atrasados: dados.totalPendentes };
    if (dados.totalConcluidos > 0) return { tipo: "em-ordem", concluidos: dados.totalConcluidos };
    return { tipo: "vazio" };
  }, [dados]);
  const { conteudo: cartao, fase } = useTrocaSuave(conteudoAlvo, chaveCartao);

  const recemConcluidos = useRecemConcluidos(dados);
  const refTotal = useAnimarMudanca<HTMLSpanElement>(totalPendentes);
  const refAtrasados = useAnimarMudanca<HTMLSpanElement>(totalAtrasados);

  const tocando = useAberturaUmaVez(dados !== null, DURACAO_ABERTURA_MS);
  const base = useMemo(() => (tocando ? esperaDaAberturaEmSegundos() : 0), [tocando]);

  // Linha do tempo: estado de cada item + posição do marcador "agora".
  const linhas = useMemo(() => {
    const lista = dados?.compromissosHoje ?? [];
    const idxProximo = proximo ? lista.findIndex((a) => a.id === proximo.id) : -1;
    const itens = lista.map((a, i) => {
      let estado: Estado = "pendente";
      if (a.status === "CONCLUIDO") estado = "concluido";
      else if (a.status === "CANCELADO") estado = "cancelado";
      else if (proximo ? idxProximo >= 0 && i < idxProximo : true) estado = "atrasado";
      return { a, estado };
    });
    let marcador = itens.findIndex(({ a }) => minutosDoDia(a.hora) > agoraMin);
    if (marcador === -1) marcador = itens.length;
    return { itens, marcador };
  }, [dados, proximo, agoraMin]);

  async function concluirProximo(compromisso: Agendamento) {
    if (concluindoRef.current) return;
    concluindoRef.current = true;
    setConcluindo(true);
    try {
      await agendamentosApi.concluir(compromisso.id);
      toast.success("Compromisso concluído");
      await recarregar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível concluir o compromisso.");
    } finally {
      concluindoRef.current = false;
      setConcluindo(false);
    }
  }

  async function salvarReagendamento(valores: AgendamentoInput) {
    if (!reagendando) return;
    try {
      await agendamentosApi.update(reagendando.id, valores);
      toast.success("Compromisso atualizado");
      setReagendando(null);
      await recarregar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o compromisso.");
    }
  }

  /* ── Erro na primeira carga ── */
  if (!dados && erro && !carregando) {
    return (
      <div className="md-page">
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

  const concluidosParaBarras = Math.min(total, 10);
  const barrasCheias = total === 0 ? 0 : Math.round((totalConcluidos / total) * concluidosParaBarras);
  const ordemDia = totalPendentes === 0 && totalConcluidos > 0;
  const vazio = total === 0;

  const filhos: Array<{ tipo: "item"; indice: number } | { tipo: "agora" }> = [];
  linhas.itens.forEach((_, i) => {
    if (i === linhas.marcador) filhos.push({ tipo: "agora" });
    filhos.push({ tipo: "item", indice: i });
  });
  if (linhas.marcador >= linhas.itens.length && linhas.itens.length > 0) filhos.push({ tipo: "agora" });

  return (
    <div className={cn("md-page", tocando && "md-play")} style={{ "--md-base": `${base}s` } as CSSProperties}>
      {erro && (
        <div className="md-aviso" role="alert">
          <span>Não consegui atualizar agora. Mostrando o último painel carregado.</span>
          <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => void recarregar()}>
            Atualizar
          </Button>
        </div>
      )}

      {/* Data e título */}
      <div className="md-up" style={{ "--d": "0.05s" } as CSSProperties}>
        <p className="md-date">{dataPorExtenso(agora)}</p>
        <h1 className="md-title" aria-live="polite">
          {vazio ? (
            "Nada marcado para hoje"
          ) : ordemDia ? (
            "Tudo concluído por hoje"
          ) : (
            <>
              <span ref={refTotal} className="md-n">
                {totalPendentes}
              </span>{" "}
              para hoje,{" "}
              {totalAtrasados > 0 ? (
                <>
                  <span ref={refAtrasados} className="md-n">
                    {totalAtrasados}
                  </span>{" "}
                  {plural(totalAtrasados, "atrasado", "atrasados")}
                </>
              ) : (
                "nada atrasado"
              )}
            </>
          )}
        </h1>
      </div>

      {/* Progresso */}
      {total > 0 && (
        <div className="md-prog md-up" style={{ "--d": "0.1s" } as CSSProperties}>
          <div className="md-bars" aria-hidden="true">
            {Array.from({ length: concluidosParaBarras }, (_, k) => (
              <i key={k} className={k < barrasCheias ? "f" : undefined} />
            ))}
          </div>
          <small>
            {totalConcluidos} de {total} feitos
          </small>
        </div>
      )}

      {/* Próximo atendimento (e seus estados vazios) */}
      <section className={cn("md-next md-up", cartao && cartao.tipo !== "proximo" && "md-next-vazio")} style={{ "--d": "0.15s" } as CSSProperties} aria-label="Próximo atendimento">
        <div className="md-next-body" data-fase={fase}>
          {cartao?.tipo === "proximo" && (
            <CartaoProximo
              compromisso={cartao.compromisso}
              minutosFaltam={minutosDoDia(cartao.compromisso.hora) - agoraMin}
              concluindo={concluindo}
              abrindoWhatsapp={abrindoWhatsapp}
              aoConcluir={() => void concluirProximo(cartao.compromisso)}
              aoReagendar={() => setReagendando(cartao.compromisso)}
              aoWhatsapp={() => void abrirWhatsapp(cartao.compromisso.clienteId)}
            />
          )}
          {cartao?.tipo === "sem-proximo" && (
            <CartaoSimples
              rotulo="Sem próximo atendimento"
              chip="hoje"
              iniciais={<AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden />}
              titulo="Nenhum horário pela frente"
              texto={`${cartao.atrasados} ${plural(cartao.atrasados, "compromisso passou", "compromissos passaram")} do horário. Chame ${plural(cartao.atrasados, "o cliente", "os clientes")} na lista abaixo.`}
            />
          )}
          {cartao?.tipo === "em-ordem" && (
            <CartaoSimples
              rotulo="Tudo concluído"
              chip="pronto"
              iniciais={<PartyPopper className="h-6 w-6" strokeWidth={2} aria-hidden />}
              titulo="Dia em ordem"
              texto={`Você concluiu ${cartao.concluidos} ${plural(cartao.concluidos, "compromisso", "compromissos")} hoje. Não há outro para hoje.`}
            />
          )}
          {cartao?.tipo === "vazio" && (
            <CartaoSimples
              rotulo="Dia livre"
              chip="vazio"
              iniciais={<CalendarDays className="h-6 w-6" strokeWidth={2} aria-hidden />}
              titulo="Agenda livre"
              texto="Que tal marcar um retorno ou um novo atendimento?"
              acao={
                <Button variant="ghost" className="md-wa md-press mt-4 mb-2" onClick={() => navigate("/agenda")}>
                  Abrir a agenda
                </Button>
              }
            />
          )}
        </div>
      </section>

      {/* Seu dia */}
      <div className="md-sec md-up" style={{ "--d": "0.25s" } as CSSProperties}>
        <h2>Seu dia</h2>
        <Button variant="ghost" className="md-sec-link" onClick={() => navigate("/agenda")}>
          Ver agenda
        </Button>
      </div>

      {linhas.itens.length === 0 ? (
        <p className="md-vazio">Nenhum compromisso para hoje.</p>
      ) : (
        <ol className="md-list" aria-label="Compromissos de hoje">
          {filhos.map((filho, pos) => {
            const delay = `${ATRASOS_LINHAS[Math.min(pos, ATRASOS_LINHAS.length - 1)]}s`;
            if (filho.tipo === "agora") {
              return (
                <li key="agora" className="md-now" style={{ "--d": delay } as CSSProperties} aria-label={`Agora são ${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`}>
                  <i>
                    {String(agora.getHours()).padStart(2, "0")}:{String(agora.getMinutes()).padStart(2, "0")}
                  </i>
                  <s aria-hidden="true" />
                </li>
              );
            }
            const { a, estado } = linhas.itens[filho.indice];
            const n = linhas.itens.length;
            const minutosAtraso = agoraMin - minutosDoDia(a.hora);
            const seg = `linear-gradient(${corDaLinha(filho.indice / n)}, ${corDaLinha((filho.indice + 1) / n)})`;
            return (
              <li
                key={a.id}
                className={cn("md-li", recemConcluidos.has(a.id) && "md-pop")}
                data-estado={estado}
                data-primeiro={filho.indice === 0 ? "" : undefined}
                data-ultimo={filho.indice === n - 1 ? "" : undefined}
                style={{ "--d": delay, "--seg": seg } as CSSProperties}
              >
                <time dateTime={a.hora.slice(0, 5)}>{formatarHora(a.hora)}</time>
                <span className="md-dot" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <div className="md-info">
                  <b title={a.pessoa}>{a.pessoa}</b>
                  <em>
                    {estado === "atrasado" && <span className="md-atraso">{textoAtraso(minutosAtraso)}</span>}
                    <span className="md-tt" title={a.titulo}>
                      {estado === "cancelado" ? `${a.titulo}, cancelado` : estado === "concluido" ? `${textoLinha(a)}, concluído` : textoLinha(a)}
                    </span>
                  </em>
                </div>
                {estado === "atrasado" && a.clienteId != null ? (
                  <Button
                    variant="ghost"
                    className="md-act md-chase md-press"
                    disabled={abrindoWhatsapp}
                    aria-label={`Chamar ${a.pessoa} no WhatsApp`}
                    onClick={() => void abrirWhatsapp(a.clienteId)}
                  >
                    <MessageCircle className="md-ico" strokeWidth={2} aria-hidden />
                    <span className="md-chase-txt">Chamar</span>
                  </Button>
                ) : (
                  <span />
                )}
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

/* ─── Cartão: próximo compromisso ────────────────────────── */
function CartaoProximo({
  compromisso: c,
  minutosFaltam,
  concluindo,
  abrindoWhatsapp,
  aoConcluir,
  aoReagendar,
  aoWhatsapp,
}: {
  compromisso: Agendamento;
  minutosFaltam: number;
  concluindo: boolean;
  abrindoWhatsapp: boolean;
  aoConcluir: () => void;
  aoReagendar: () => void;
  aoWhatsapp: () => void;
}) {
  const quem = (
    <>
      <span className="md-ini" aria-hidden="true">
        {iniciais(c.pessoa) || <Clock className="h-5 w-5" />}
      </span>
      <div className="md-who-txt">
        <div className="md-name" title={c.pessoa}>
          {c.pessoa}
        </div>
        <p className="md-what">{textoCartao(c)}</p>
      </div>
    </>
  );

  return (
    <>
      <div className="md-top">
        <small>Próximo, às {formatarHora(c.hora)}</small>
        <span className="md-chip">{textoFaltam(minutosFaltam)}</span>
      </div>
      {c.clienteId != null ? (
        <Link to={`/clientes?clienteId=${c.clienteId}`} className="md-who md-who-link" aria-label={`Ver o cliente ${c.pessoa}`}>
          {quem}
        </Link>
      ) : (
        <div className="md-who">{quem}</div>
      )}
      {c.clienteId != null && (
        <Button variant="ghost" className="md-wa md-press" disabled={abrindoWhatsapp} onClick={aoWhatsapp}>
          <MessageCircle className="md-ico" strokeWidth={2} aria-hidden />
          Chamar no WhatsApp
        </Button>
      )}
      <div className="md-two">
        <Button variant="ghost" className="md-press" disabled={concluindo} onClick={aoConcluir}>
          <Check className="md-ico" strokeWidth={2} aria-hidden />
          {concluindo ? "Concluindo…" : "Concluir"}
        </Button>
        <Button variant="ghost" className="md-press" onClick={aoReagendar}>
          <Clock className="md-ico" strokeWidth={2} aria-hidden />
          Reagendar
        </Button>
      </div>
    </>
  );
}

/* ─── Cartão: estados sem próximo compromisso ────────────── */
function CartaoSimples({
  rotulo,
  chip,
  iniciais: icone,
  titulo,
  texto,
  acao,
}: {
  rotulo: string;
  chip: string;
  iniciais: React.ReactNode;
  titulo: string;
  texto: string;
  acao?: React.ReactNode;
}) {
  return (
    <>
      <div className="md-top">
        <small>{rotulo}</small>
        <span className="md-chip">{chip}</span>
      </div>
      <div className="md-who" style={{ marginBottom: acao ? 0 : 6 }}>
        <span className="md-ini" aria-hidden="true">
          {icone}
        </span>
        <div className="md-who-txt">
          <div className="md-name">{titulo}</div>
          <p className="md-what">{texto}</p>
        </div>
      </div>
      {acao}
    </>
  );
}
