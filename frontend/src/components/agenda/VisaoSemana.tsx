import { cn } from "@/lib/utils";
import { AgendaItem, CATEGORIA_CFG, compromissosDoDia, type AcoesCompromisso } from "@/components/agenda/AgendaItem";
import { hojeChave, MESES, DIAS_ABREV, DIAS_COMPLETO, datasDaSemana, paraChave } from "@/lib/datas";
import type { Agendamento } from "@/lib/api";

/** Visão "Semana" (domingo a sábado): tira de dias + compromissos agrupados por dia. */
export function VisaoSemana({
  compromissos, dataBase, selecionadoId, aoSelecionar, aoEditar, aoExcluir, aoConcluir,
}: AcoesCompromisso & { compromissos: Agendamento[]; dataBase: Date }) {
  const semana = datasDaSemana(dataBase);
  const hoje = hojeChave();
  const semAgenda = semana.every((d) => compromissosDoDia(compromissos, paraChave(d)).length === 0);

  return (
    <div>
      <div className="o-strip">
        {semana.map((dia, indice) => {
          const chave = paraChave(dia);
          const doDia = compromissosDoDia(compromissos, chave);
          return (
            <div key={indice} className={cn("o-day", chave === hoje && "on")}>
              <small>{DIAS_ABREV[indice].toLowerCase()}</small>
              <b>{dia.getDate()}</b>
              <span aria-hidden="true">
                {doDia.slice(0, 3).map((c, j) => (
                  <i key={j} className={`o-pt-${CATEGORIA_CFG[c.categoria].letra}`} />
                ))}
              </span>
              {doDia.length > 0 && <span className="sr-only">{doDia.length} compromisso(s)</span>}
            </div>
          );
        })}
      </div>

      {semAgenda && <p className="o-mais mt-4">Nenhum compromisso nesta semana.</p>}

      {semana.map((dia, indice) => {
        const chave = paraChave(dia);
        const doDia = compromissosDoDia(compromissos, chave);
        if (doDia.length === 0) return null;
        return (
          <section key={indice}>
            <h3 className="o-h3">
              {DIAS_COMPLETO[indice]}, {dia.getDate()} de {MESES[dia.getMonth()].toLowerCase()}
              {chave === hoje && " · hoje"}
            </h3>
            {doDia.map((compromisso) => (
              <AgendaItem
                key={compromisso.id}
                compromisso={compromisso}
                selecionado={selecionadoId === compromisso.id}
                aoClicar={() => aoSelecionar(compromisso.id)}
                aoEditar={() => aoEditar(compromisso)}
                aoExcluir={() => aoExcluir(compromisso)}
                aoConcluir={() => aoConcluir(compromisso)}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}
