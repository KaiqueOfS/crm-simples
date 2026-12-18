import { type MouseEvent } from "react";
import { Building2, MapPin, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { type Agendamento, type CategoriaAgendamento, type LocalAtendimento, type StatusAgendamento } from "@/lib/api";
import { useAbrirWhatsappDoCliente } from "@/hooks/useAbrirWhatsappDoCliente";
import { formatarHora, hojeChave } from "@/lib/datas";

/**
 * Configuração visual por categoria — cor do indicador, do selo de tipo e
 * rótulo. `categoria` já existe no backend (`Agendamento.categoria`); é o
 * que sustenta o "tipo" e o "status visual" de cada compromisso.
 */
export const CATEGORIA_CFG: Record<CategoriaAgendamento, { rotulo: string; ponto: string; selo: string; letra: string }> = {
  atendimento: { rotulo: "Atendimento", ponto: "bg-orbis-blue",   selo: "bg-orbis-blue-tint text-orbis-blue", letra: "b"     },
  retorno:     { rotulo: "Retorno",     ponto: "bg-orbis-purple", selo: "bg-orbis-purple-tint text-orbis-purple", letra: "p" },
  orcamento:   { rotulo: "Orçamento",   ponto: "bg-orbis-amber",  selo: "bg-orbis-amber-tint text-orbis-amber", letra: "a"   },
  reuniao:     { rotulo: "Reunião",     ponto: "bg-orbis-green",  selo: "bg-orbis-green-tint text-orbis-green", letra: "g"   },
  urgente:     { rotulo: "Urgente",     ponto: "bg-orbis-red",    selo: "bg-orbis-red-tint text-orbis-red", letra: "r"       },
  outro:       { rotulo: "Outro",       ponto: "bg-surface-2",    selo: "bg-surface-2 text-muted-foreground", letra: "n"     },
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

/** Passou do horário e ainda está pendente: o cartão fica vermelho, como no protótipo. */
function estaAtrasado(c: Agendamento): boolean {
  if (c.status !== "PENDENTE") return false;
  const hoje = hojeChave();
  if (c.data < hoje) return true;
  if (c.data > hoje) return false;
  const agora = new Date();
  const [h, m] = formatarHora(c.hora).split(":").map(Number);
  return h * 60 + m < agora.getHours() * 60 + agora.getMinutes();
}

/**
 * Cartão de um compromisso: a linha com horário, título, cliente e tipo abre
 * e fecha os detalhes (conteúdo oculto fica fora do foco do teclado).
 */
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
  const atrasado = estaAtrasado(compromisso);
  const cor = atrasado ? "r" : cfg.letra;

  // O compromisso só guarda o clienteId — o telefone vive no Cliente, então
  // é buscado sob demanda (só quando o usuário clica), sem correspondência
  // por nome e sem carregar a lista de clientes inteira para cada item.
  function abrirWhatsapp(e: MouseEvent) {
    e.stopPropagation();
    void abrirWhatsappDoCliente(compromisso.clienteId);
  }

  return (
    <div
      className={cn("o-ev", `o-ev-${cor}`, selecionado && "open", compromisso.status === "CONCLUIDO" && "done")}
    >
      <button type="button" className="o-evh" aria-expanded={selecionado} onClick={aoClicar}>
        <time>{formatarHora(compromisso.hora)}</time>
        <span className="o-rt">
          <b>{compromisso.titulo}</b>
          {compromisso.pessoa && <em>{compromisso.pessoa}</em>}
        </span>
        <span className={cn("o-tag", `o-tag-${cfg.letra}`)}>{cfg.rotulo}</span>
      </button>

      <div className="o-evx">
        <div>
          <p>
            {compromisso.localAtendimento ? LOCAL_ATENDIMENTO_CFG[compromisso.localAtendimento].rotulo : "Compromisso"}
            <span>{atrasado ? "Atrasado" : statusCfg.rotulo}</span>
          </p>
          <div className="o-acts">
            {compromisso.status === "PENDENTE" && (
              <button type="button" className="o-mb o-mb-azul" onClick={aoConcluir}>
                Concluir
              </button>
            )}
            <button type="button" className="o-mb" onClick={aoEditar}>
              Editar
            </button>
            {compromisso.clienteId != null && (
              <button type="button" className="o-mb" onClick={abrirWhatsapp} disabled={abrindoWhatsapp}>
                <MessageCircle aria-hidden="true" />
                WhatsApp
              </button>
            )}
            <button type="button" className="o-mb o-mb-verm" onClick={aoExcluir}>
              Excluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
