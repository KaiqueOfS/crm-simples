import { useEffect, useMemo, useState } from "react";
import { clientesApi, type Cliente, type Status } from "@/lib/api";

/**
 * Quantos clientes entraram no funil em cada uma das últimas 6 semanas,
 * empilhados pela etapa em que estão hoje. Tocar numa barra mostra o
 * detalhe dela. Visual inspirado no bloco Stacked bars do Bencho (MIT),
 * com as cores das etapas do Orbis.
 */

const SEMANAS = 6;
const DIA_MS = 86_400_000;

type Etapa = { status: Status; rotulo: string; cor: string };

function inicioDaSemana(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dia = (r.getDay() + 6) % 7; // segunda = 0
  return new Date(r.getTime() - dia * DIA_MS);
}

function rotuloSemana(d: Date): string {
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

export function EntradasPorSemana({ etapas }: { etapas: Etapa[] }) {
  const [clientes, setClientes] = useState<Cliente[] | null>(null);
  const [selecionada, setSelecionada] = useState(SEMANAS - 1);

  useEffect(() => {
    let ativo = true;
    clientesApi
      .list({ tamanho: 100 })
      .then((p) => ativo && setClientes(p.conteudo))
      .catch(() => ativo && setClientes([]));
    return () => {
      ativo = false;
    };
  }, []);

  const semanas = useMemo(() => {
    const atual = inicioDaSemana(new Date());
    return Array.from({ length: SEMANAS }, (_, i) => {
      const inicio = new Date(atual.getTime() - (SEMANAS - 1 - i) * 7 * DIA_MS);
      const fim = inicio.getTime() + 7 * DIA_MS;
      const porEtapa = new Map<Status, number>();
      for (const c of clientes ?? []) {
        const t = new Date(c.createdAt).getTime();
        if (t >= inicio.getTime() && t < fim) porEtapa.set(c.statusLead, (porEtapa.get(c.statusLead) ?? 0) + 1);
      }
      const total = [...porEtapa.values()].reduce((a, b) => a + b, 0);
      return { inicio, porEtapa, total };
    });
  }, [clientes]);

  if (!clientes || clientes.length === 0) return null;

  const maximo = Math.max(1, ...semanas.map((s) => s.total));
  const sel = semanas[selecionada];

  return (
    <section className="o-entradas o-sobe" style={{ "--d": "0.75s" } as React.CSSProperties} aria-labelledby="o-entradas-titulo">
      <header>
        <h2 id="o-entradas-titulo">Entradas no funil</h2>
        <p>
          {selecionada === SEMANAS - 1 ? "Esta semana" : `Semana de ${rotuloSemana(sel.inicio)}`}:{" "}
          <b>{sel.total === 1 ? "1 cliente" : `${sel.total} clientes`}</b>
        </p>
      </header>

      <div className="o-entradas-barras" role="group" aria-label="Clientes que entraram por semana">
        {semanas.map((s, i) => (
          <button
            key={i}
            type="button"
            className="o-entradas-col"
            aria-pressed={i === selecionada}
            aria-label={`Semana de ${rotuloSemana(s.inicio)}: ${s.total} ${s.total === 1 ? "cliente" : "clientes"}`}
            onClick={() => setSelecionada(i)}
          >
            <span className="o-entradas-pilha" style={{ "--h": `${(s.total / maximo) * 100}%`, "--i": i } as React.CSSProperties}>
              {etapas.map((e) => {
                const n = s.porEtapa.get(e.status) ?? 0;
                return n ? <i key={e.status} style={{ flexGrow: n, background: e.cor }} /> : null;
              })}
            </span>
            <small>{rotuloSemana(s.inicio)}</small>
          </button>
        ))}
      </div>

      <ul className="o-entradas-legenda">
        {etapas
          .filter((e) => (sel.porEtapa.get(e.status) ?? 0) > 0)
          .map((e) => (
            <li key={e.status}>
              <i style={{ background: e.cor }} />
              {e.rotulo} <b>{sel.porEtapa.get(e.status)}</b>
            </li>
          ))}
      </ul>
    </section>
  );
}
