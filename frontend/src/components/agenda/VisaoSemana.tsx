import { useRef } from "react";
import { cn } from "@/lib/utils";
import { AgendaItem, CATEGORIA_CFG, compromissosDoDia, type AcoesCompromisso } from "@/components/agenda/AgendaItem";
import { hojeChave, MESES, DIAS_ABREV, DIAS_COMPLETO, datasDaSemana, paraChave } from "@/lib/datas";
import type { Agendamento } from "@/lib/api";

/** Visão "Semana" (domingo a sábado): tira de dias + compromissos agrupados por dia. */
export function VisaoSemana({
  compromissos, dataBase, aoAnterior, aoProximo, selecionadoId, aoSelecionar, aoEditar, aoExcluir, aoConcluir,
}: AcoesCompromisso & { compromissos: Agendamento[]; dataBase: Date; aoAnterior: () => void; aoProximo: () => void }) {
  // Arrastar a faixa dos dias para o lado troca de semana. A faixa usa
  // touch-action: pan-y, então a rolagem vertical continua com o navegador
  // (que cancela o gesto) e só o movimento horizontal chega aqui.
  const inicio = useRef<{ x: number; y: number } | null>(null);
  function aoSoltar(e: React.PointerEvent) {
    const ini = inicio.current;
    inicio.current = null;
    if (!ini) return;
    const dx = e.clientX - ini.x;
    const dy = e.clientY - ini.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) aoProximo(); else aoAnterior();
  }
  const semana = datasDaSemana(dataBase);
  const hoje = hojeChave();
  const semAgenda = semana.every((d) => compromissosDoDia(compromissos, paraChave(d)).length === 0);

  return (
    <div>
      <div
        className="o-strip"
        onPointerDown={(e) => { inicio.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={aoSoltar}
        onPointerCancel={() => { inicio.current = null; }}
      >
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
