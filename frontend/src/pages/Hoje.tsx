import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, Calendar, CalendarClock, CalendarDays, CheckCircle2, FileText, MessageCircle, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { CATEGORIA_CFG, LocalAtendimentoBadge, STATUS_AGENDAMENTO_CFG } from "@/components/agenda/AgendaItem";
import { CompromissoDialog } from "@/components/agenda/CompromissoDialog";
import { hojeChave, dataPorExtenso, formatarHora } from "@/lib/datas";
import { agendamentosApi, type AgendamentoInput } from "@/lib/api";
import { useMeuDia } from "@/hooks/useMeuDia";
import { useAbrirWhatsappDoCliente } from "@/hooks/useAbrirWhatsappDoCliente";

/**
 * Meu Dia — central operacional do Orbis (Fase 12).
 * Toda a agregação (próximo compromisso, pendentes, concluídos, atrasados)
 * vem pronta de GET /api/meu-dia via useMeuDia — esta página só renderiza e
 * dispara ações (concluir, reagendar, WhatsApp, ver cliente), recarregando
 * o painel depois de cada uma.
 *
 * "Orçamentos" ainda não existe como módulo: o card continua aqui, mas
 * mostra o estado real vindo do backend (disponivel=false), sem nenhum
 * dado de exemplo.
 */

function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

/* ─── Skeleton discreto de carregamento ──────────────────── */
function SkeletonProximoCompromisso() {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="mb-4 h-2.5 w-36 animate-pulse rounded-full bg-surface-2" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-9 w-20 animate-pulse rounded-lg bg-surface-2" />
          <div className="h-4 w-40 animate-pulse rounded-full bg-surface-2" />
          <div className="h-3 w-28 animate-pulse rounded-full bg-surface-2" />
        </div>
        <div className="h-8 w-24 animate-pulse rounded-xl bg-surface-2" />
      </div>
    </div>
  );
}

export default function Hoje() {
  const navigate = useNavigate();
  const { dados, carregando, erro, recarregar } = useMeuDia();

  const [formAberto, setFormAberto] = useState(false);
  const [concluindo, setConcluindo] = useState(false);
  const { abrirWhatsapp: abrirWhatsappProximo, abrindoWhatsapp } = useAbrirWhatsappDoCliente();
  // Guard síncrono: setState só reflete no próximo render, então dois
  // cliques disparados antes do React re-renderizar ainda veriam
  // `concluindo` desatualizado. O ref é atualizado na hora.
  const concluindoRef = useRef(false);

  const proximo = dados?.proximoCompromisso ?? null;
  const totalPendentes = dados?.totalPendentes ?? 0;
  const totalConcluidos = dados?.totalConcluidos ?? 0;
  const totalAtrasados = dados?.totalAtrasados ?? 0;
  const compromissosHoje = dados?.compromissosHoje ?? [];

  async function concluirProximo() {
    if (!proximo || concluindoRef.current) return;
    concluindoRef.current = true;
    setConcluindo(true);
    try {
      await agendamentosApi.concluir(proximo.id);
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
    if (!proximo) return;
    try {
      await agendamentosApi.update(proximo.id, valores);
      toast.success("Compromisso atualizado");
      setFormAberto(false);
      await recarregar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o compromisso.");
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] p-4 sm:p-6 lg:p-8">

      <div className="mb-6 sm:mb-8">
        <p className="text-sm font-semibold text-orbis-blue">{dataPorExtenso(new Date())}</p>
        <h1 className="mt-1 text-[1.75rem] font-bold leading-[1.1] text-foreground sm:text-4xl">
          {saudacao()}, tudo pronto para hoje?
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Resumo do seu dia: compromissos e pendências em um só lugar.
        </p>
      </div>

      {/* Métricas do dia */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:mb-6 sm:grid-cols-3">
        <StatCard
          icon={Calendar}
          color="blue"
          label="Agenda hoje"
          value={totalPendentes}
          sub={`${totalConcluidos} concluído${totalConcluidos === 1 ? "" : "s"} hoje`}
        />
        <StatCard
          icon={AlertTriangle}
          color={totalAtrasados > 0 ? "red" : "default"}
          label="Atrasados"
          value={totalAtrasados}
          sub={totalAtrasados > 0 ? "Precisam de atenção" : "Nenhum atraso"}
        />
        <StatCard
          className="col-span-2 sm:col-span-1"
          icon={FileText}
          color="default"
          label="Orçamentos"
          value={dados?.orcamentos.disponivel ? "—" : "Em breve"}
          sub="Módulo ainda não disponível"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">

        {/* Coluna principal: próximo compromisso */}
        <div className="flex flex-col gap-4">
          {erro ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-orbis-red-tint py-16 text-center">
              <AlertTriangle className="mb-2 h-8 w-8 text-orbis-red/70" strokeWidth={1.5} />
              <p className="text-sm font-medium text-foreground">Não foi possível carregar seus compromissos</p>
              <p className="mt-1 text-xs text-muted-foreground">{erro}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => void recarregar()}>
                Tentar novamente
              </Button>
            </div>
          ) : carregando ? (
            <SkeletonProximoCompromisso />
          ) : proximo ? (
            <div className="dark relative overflow-hidden rounded-3xl bg-brand-gradient p-5 text-on-brand shadow-[var(--shadow-lg)] sm:p-7">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full border border-[#3B568F]" />
              <div aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full border border-[#3B568F]" />
              <p className="relative mb-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-cyan">
                Próximo compromisso
              </p>
              <div className="relative">
                <p className="font-display text-6xl font-bold leading-none tracking-tight tabular-nums text-on-brand sm:text-7xl">{formatarHora(proximo.hora)}</p>
                <p className="mt-3 text-xl font-semibold text-on-brand">{proximo.titulo}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="text-sm text-on-brand-muted">{proximo.pessoa}</p>
                  <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", CATEGORIA_CFG[proximo.categoria].selo)}>
                    {CATEGORIA_CFG[proximo.categoria].rotulo}
                  </span>
                  <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", STATUS_AGENDAMENTO_CFG[proximo.status].selo)}>
                    {STATUS_AGENDAMENTO_CFG[proximo.status].rotulo}
                  </span>
                  <LocalAtendimentoBadge localAtendimento={proximo.localAtendimento} />
                </div>
              </div>

              <div className="relative mt-5 flex flex-wrap gap-2">
                <Button variant="success" size="sm" className="h-10 px-5" disabled={concluindo} onClick={() => void concluirProximo()}>
                  {concluindo ? "Concluindo…" : "Concluir"}
                </Button>
                {proximo.clienteId != null && (
                  <Button variant="outline" size="sm" className="h-10 gap-1.5 px-4" disabled={abrindoWhatsapp} onClick={() => void abrirWhatsappProximo(proximo.clienteId)}>
                    <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                    WhatsApp
                  </Button>
                )}
                {proximo.clienteId != null && (
                  <Button variant="outline" size="sm" className="h-10 gap-1.5 px-4" onClick={() => navigate(`/clientes?clienteId=${proximo.clienteId}`)}>
                    <Users className="h-4 w-4" strokeWidth={1.75} />
                    Cliente
                  </Button>
                )}
                <Button variant="outline" size="sm" className="h-10 gap-1.5 px-4" onClick={() => setFormAberto(true)}>
                  <CalendarClock className="h-4 w-4" strokeWidth={1.75} />
                  Reagendar
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
              <CalendarDays className="mb-2 h-8 w-8 text-muted-foreground/50" strokeWidth={1.5} />
              <p className="text-sm font-medium text-foreground">Você concluiu todos os compromissos de hoje.</p>
              <p className="mt-1 text-xs text-muted-foreground">Nenhum compromisso restante para hoje.</p>
            </div>
          )}
        </div>

        {/* Coluna lateral: agenda completa do dia, sem dado de exemplo */}
        <div className="flex flex-col gap-4">

          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-xs)]">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-lg font-bold text-foreground">Compromissos de hoje</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {compromissosHoje.length} agendado{compromissosHoje.length === 1 ? "" : "s"}
              </p>
            </div>
            {compromissosHoje.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
                <CheckCircle2 className="mb-2 h-6 w-6 text-muted-foreground/40" strokeWidth={1.5} />
                <p className="text-xs text-muted-foreground">Nenhum compromisso para hoje.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {compromissosHoje.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 px-5 py-4 orbis-transition hover:bg-accent">
                    <span className="font-display w-12 shrink-0 pt-px text-base font-bold tabular-nums text-orbis-blue">{formatarHora(item.hora)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug text-foreground">{item.titulo}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.pessoa}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_AGENDAMENTO_CFG[item.status].selo)}>
                          {STATUS_AGENDAMENTO_CFG[item.status].rotulo}
                        </span>
                        <LocalAtendimentoBadge localAtendimento={item.localAtendimento} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      <CompromissoDialog
        aberto={formAberto}
        compromisso={proximo}
        dataPadrao={hojeChave()}
        aoFechar={() => setFormAberto(false)}
        aoSalvar={salvarReagendamento}
      />
    </div>
  );
}
