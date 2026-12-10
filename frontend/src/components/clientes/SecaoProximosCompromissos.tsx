import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CATEGORIA_CFG } from "@/components/agenda/AgendaItem";
import { hojeChave, formatarDataCurta, formatarHora } from "@/lib/datas";
import { agendamentosApi, type Agendamento } from "@/lib/api";
import { linkWhatsapp } from "@/lib/utils/whatsapp";

/**
 * Seção "Próximos compromissos" do painel de detalhes do cliente — usa o
 * vínculo real `clienteId` (Fase 7) via GET /api/agendamentos/cliente/{id}.
 * Mostra só hoje em diante e com status PENDENTE (Fase 9.2); compromissos
 * passados ou já concluídos ficam para uma futura seção de Histórico (fora
 * do escopo desta fase).
 *
 * `telefoneCliente` vem como prop (o painel-pai já tem o Cliente completo
 * carregado) em vez de uma busca própria — todo compromisso aqui já é,
 * por definição, deste mesmo cliente, então o telefone é sempre o mesmo.
 */
export function SecaoProximosCompromissos({
  clienteId,
  telefoneCliente,
  nomeCliente,
}: {
  clienteId: number;
  telefoneCliente: string;
  nomeCliente?: string;
}) {
  const navigate = useNavigate();
  const [compromissos, setCompromissos] = useState<Agendamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    setCarregando(true);
    setErro(null);

    agendamentosApi
      .listarPorCliente(clienteId)
      .then((lista) => {
        if (cancelado) return;
        // Concluídos ficam para uma futura seção de Histórico, não aqui.
        setCompromissos(lista.filter((c) => c.data >= hojeChave() && c.status === "PENDENTE"));
      })
      .catch((err) => {
        if (cancelado) return;
        setErro(err instanceof Error ? err.message : "Não foi possível carregar os compromissos.");
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => { cancelado = true; };
  }, [clienteId]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="o-h3">Próximos compromissos</h3>
        <Button variant="ghost" size="sm" onClick={() => navigate("/agenda")}>
          Ver agenda
        </Button>
      </div>

      {erro ? (
        <p className="o-caixa o-mais">{erro}</p>
      ) : carregando ? (
        <p className="o-caixa o-mais">Carregando compromissos…</p>
      ) : compromissos.length === 0 ? (
        <div className="o-caixa o-vazio-mini">
          <CalendarDays className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          <p>Nenhum compromisso agendado</p>
        </div>
      ) : (
        <ul className="o-comps">
          {compromissos.map((compromisso) => {
            const cfg = CATEGORIA_CFG[compromisso.categoria];
            return (
              <li key={compromisso.id} className="o-caixa o-comp">
                <div className="min-w-0 flex-1">
                  <p className="o-mais">
                    {formatarDataCurta(compromisso.data)} · {formatarHora(compromisso.hora)}
                  </p>
                  <p className="line-clamp-2 break-words font-semibold text-foreground">{compromisso.titulo}</p>
                </div>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium", cfg.selo)}>
                  {cfg.rotulo}
                </span>
                <button
                  onClick={() => window.open(linkWhatsapp(telefoneCliente, nomeCliente), "_blank", "noopener,noreferrer")}
                  aria-label="Abrir WhatsApp"
                  className="o-comp-wa"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
