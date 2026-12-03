import { type MouseEvent } from "react";
import { Building2, MapPin, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { type Agendamento, type CategoriaAgendamento, type LocalAtendimento, type StatusAgendamento } from "@/lib/api";
import { useAbrirWhatsappDoCliente } from "@/hooks/useAbrirWhatsappDoCliente";
import { formatarHora } from "@/lib/datas";

/**
 * Configuração visual por categoria — cor do indicador, do selo de tipo e
 * rótulo. `categoria` já existe no backend (`Agendamento.categoria`); é o
 * que sustenta o "tipo" e o "status visual" de cada compromisso.
 */
export const CATEGORIA_CFG: Record<CategoriaAgendamento, { rotulo: string; ponto: string; selo: string }> = {
  atendimento: { rotulo: "Atendimento", ponto: "bg-orbis-blue",   selo: "bg-orbis-blue-tint text-orbis-blue"     },
  retorno:     { rotulo: "Retorno",     ponto: "bg-orbis-purple", selo: "bg-orbis-purple-tint text-orbis-purple" },
  orcamento:   { rotulo: "Orçamento",   ponto: "bg-orbis-amber",  selo: "bg-orbis-amber-tint text-orbis-amber"   },
  reuniao:     { rotulo: "Reunião",     ponto: "bg-orbis-green",  selo: "bg-orbis-green-tint text-orbis-green"   },
  urgente:     { rotulo: "Urgente",     ponto: "bg-orbis-red",    selo: "bg-orbis-red-tint text-orbis-red"       },
  outro:       { rotulo: "Outro",       ponto: "bg-surface-2",    selo: "bg-surface-2 text-muted-foreground"     },
};

/** Configuração visual por status do compromisso (Fase 9.1/9.2). */
export const STATUS_AGENDAMENTO_CFG: Record<StatusAgendamento, { rotulo: string; selo: string }> = {
  PENDENTE:  { rotulo: "Pendente",   selo: "bg-orbis-amber-tint text-orbis-amber" },
  CONCLUIDO: { rotulo: "Concluído",  selo: "bg-orbis-green-tint text-orbis-green" },
  CANCELADO: { rotulo: "Cancelado", selo: "bg-orbis-red-tint text-orbis-red"     },
};

/**
 * Configuração visual por local de atendimento (Sprint 15.2). Ícone é o
 * diferenciador principal — cor neutra de propósito, para não competir com
 * os selos de categoria/status que já carregam significado por cor.
 */
export const LOCAL_ATENDIMENTO_CFG: Record<LocalAtendimento, { rotulo: string; icone: typeof Building2 }> = {
  ESTABELECIMENTO: { rotulo: "Estabelecimento", icone: Building2 },
  EXTERNO:         { rotulo: "Externo",         icone: MapPin    },
};

/**
 * Badge compacto do local de atendimento. Não renderiza nada quando
 * `localAtendimento` é `null` (agendamentos criados antes da Sprint 15.1,
 * que não tinham esse campo) — sem placeholder, sem erro.
 */
export function LocalAtendimentoBadge({
  localAtendimento,
  className,
}: {
  localAtendimento: LocalAtendimento | null;
  className?: string;
}) {
  if (!localAtendimento) return null;
  const cfg = LOCAL_ATENDIMENTO_CFG[localAtendimento];
  const Icone = cfg.icone;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-surface-1 px-2 py-0.5 text-[10px] font-medium text-muted-foreground",
        className,
      )}
    >
      <Icone className="h-3 w-3" strokeWidth={1.75} />
      {cfg.rotulo}
    </span>
  );
}

/** Filtra e ordena os compromissos de um dia específico — usado pelas três visões (Hoje/Semana/Mês). */
export function compromissosDoDia(compromissos: Agendamento[], data: string): Agendamento[] {
  return compromissos
    .filter((c) => c.data === data)
    .sort((a, b) => a.hora.localeCompare(b.hora));
}

/** Ações compartilhadas pelas três visões da Agenda ao interagir com um compromisso. */
export type AcoesCompromisso = {
  selecionadoId: number | null;
  aoSelecionar: (id: number) => void;
  aoEditar: (compromisso: Agendamento) => void;
  aoExcluir: (compromisso: Agendamento) => void;
  aoConcluir: (compromisso: Agendamento) => void;
};

/** Cartão de um compromisso na agenda: horário, título, cliente, tipo e status. */
export function AgendaItem({
  compromisso,
  selecionado,
  aoClicar,
  aoEditar,
  aoExcluir,
  aoConcluir,
}: {
  compromisso: Agendamento;
  selecionado: boolean;
  aoClicar: () => void;
  aoEditar: () => void;
  aoExcluir: () => void;
  aoConcluir: () => void;
}) {
  const cfg = CATEGORIA_CFG[compromisso.categoria];
  const statusCfg = STATUS_AGENDAMENTO_CFG[compromisso.status];
  const { abrirWhatsapp: abrirWhatsappDoCliente, abrindoWhatsapp } = useAbrirWhatsappDoCliente();

  // O compromisso só guarda o clienteId — o telefone vive no Cliente, então
  // é buscado sob demanda (só quando o usuário clica), sem correspondência
  // por nome e sem carregar a lista de clientes inteira para cada item.
  function abrirWhatsapp(e: MouseEvent) {
    e.stopPropagation();
    void abrirWhatsappDoCliente(compromisso.clienteId);
  }

  return (
    <div
      onClick={aoClicar}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border p-3 orbis-transition",
        selecionado ? "border-border bg-accent" : "border-border bg-card hover:bg-accent/60",
      )}
    >
      <div className={cn("mt-1 min-h-[32px] w-1 shrink-0 self-stretch rounded-full", cfg.ponto)} />

      <div className="min-w-0 flex-1">
        {/* No celular os selos descem para baixo do título (senão disputam a
            largura e o título/cliente ficam cortados); a partir de sm voltam
            para a direita. */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
          <div className="min-w-0">
            <p className="mb-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">{formatarHora(compromisso.hora)}</p>
            <p className="break-words text-sm font-medium text-foreground sm:truncate">{compromisso.titulo}</p>
            {compromisso.pessoa && <p className="break-words text-xs text-muted-foreground sm:truncate">{compromisso.pessoa}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-1 sm:shrink-0 sm:justify-end">
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", cfg.selo)}>
              {cfg.rotulo}
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", statusCfg.selo)}>
              {statusCfg.rotulo}
            </span>
            <LocalAtendimentoBadge localAtendimento={compromisso.localAtendimento} />
          </div>
        </div>

        {selecionado && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Tipo</p>
                <p className="font-medium text-foreground">{cfg.rotulo}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Horário</p>
                <p className="font-medium text-foreground">{formatarHora(compromisso.hora)}</p>
              </div>
              {compromisso.localAtendimento && (
                <div>
                  <p className="text-muted-foreground">Local</p>
                  <p className="font-medium text-foreground">{LOCAL_ATENDIMENTO_CFG[compromisso.localAtendimento].rotulo}</p>
                </div>
              )}
              {compromisso.pessoa && (
                <div>
                  <p className="text-muted-foreground">Cliente</p>
                  <p className="font-medium text-foreground">{compromisso.pessoa}</p>
                </div>
              )}
              <div>
                <p className="text-muted-foreground">Status</p>
                <p className="font-medium text-foreground">{statusCfg.rotulo}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {compromisso.status === "PENDENTE" && (
                <Button
                  variant="success"
                  size="sm"
                  className="flex-1"
                  onClick={(e) => { e.stopPropagation(); aoConcluir(); }}
                >
                  Concluir
                </Button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); aoEditar(); }}
                className="flex-1 rounded-lg bg-primary py-2 text-xs font-medium text-primary-foreground orbis-transition hover:opacity-90"
              >
                Editar
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); aoExcluir(); }}
                className="flex-1 rounded-lg border border-border bg-background py-2 text-xs font-medium text-muted-foreground orbis-transition hover:bg-accent"
              >
                Excluir
              </button>
              {compromisso.clienteId != null && (
                <button
                  onClick={abrirWhatsapp}
                  disabled={abrindoWhatsapp}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background py-2 text-xs font-medium text-muted-foreground orbis-transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  WhatsApp
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
