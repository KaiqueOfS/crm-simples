import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { AgendaItem, CATEGORIA_CFG, compromissosDoDia, type AcoesCompromisso } from "@/components/agenda/AgendaItem";
import { hojeChave, DIAS_ABREV, doisDigitos, paraDataLocal } from "@/lib/datas";
import type { Agendamento } from "@/lib/api";

/** Visão "Mês" da Agenda: grade de calendário + detalhe do dia selecionado. */
export function VisaoMes({
  compromissos, ano, mes, dataSelecionada, aoSelecionarData, selecionadoId, aoSelecionar, aoEditar, aoExcluir, aoConcluir,
}: AcoesCompromisso & {
  compromissos: Agendamento[];
  ano: number; mes: number;
  dataSelecionada: string; aoSelecionarData: (d: string) => void;
}) {
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const diasNoMesAnterior = new Date(ano, mes, 0).getDate();

  const celulas: { dia: number; foraDoMes: boolean }[] = [];
  for (let i = 0; i < primeiroDiaSemana; i++) {
    celulas.push({ dia: diasNoMesAnterior - primeiroDiaSemana + 1 + i, foraDoMes: true });
  }
  for (let d = 1; d <= diasNoMes; d++) {
    celulas.push({ dia: d, foraDoMes: false });
  }
  while (celulas.length % 7 !== 0) {
    celulas.push({ dia: celulas.length - primeiroDiaSemana - diasNoMes + 1, foraDoMes: true });
  }

  const doDiaSelecionado = compromissosDoDia(compromissos, dataSelecionada);

  return (
    <div className="o-mes">
      <div className="o-cal">
        <div className="o-wk" aria-hidden="true">
          {DIAS_ABREV.map((dia, i) => (
            <span key={i}>{dia.charAt(0)}</span>
          ))}
        </div>
        <div className="o-grid">
          {celulas.map((celula, indice) => {
            if (celula.foraDoMes) return <span key={indice} />;
            const chave = `${ano}-${doisDigitos(mes + 1)}-${doisDigitos(celula.dia)}`;
            const doDia = compromissosDoDia(compromissos, chave);
            const ehHoje = chave === hojeChave();
            return (
              <button
                key={indice}
                type="button"
                onClick={() => aoSelecionarData(chave)}
                aria-pressed={chave === dataSelecionada}
                aria-label={`${celula.dia}${doDia.length ? `, ${doDia.length} compromisso(s)` : ""}`}
                className={cn("o-cell", chave === dataSelecionada && "on", ehHoje && "hoje")}
              >
                {celula.dia}
                <span aria-hidden="true">
                  {doDia.slice(0, 3).map((c, j) => (
                    <i key={j} className={`o-pt-${CATEGORIA_CFG[c.categoria].letra}`} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="o-h3 first-letter:uppercase">
          {paraDataLocal(dataSelecionada).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
        </h3>
        {doDiaSelecionado.length === 0 ? (
          <div className="o-caixa o-vazio-mini">
            <CalendarDays className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            <p>Sem compromissos neste dia</p>
          </div>
        ) : (
          doDiaSelecionado.map((compromisso) => (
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
    </div>
  );
}
