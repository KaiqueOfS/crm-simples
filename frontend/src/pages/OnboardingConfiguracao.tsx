import { lerPreferencias } from "@/lib/preferencias";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Car, Repeat } from "lucide-react";
import { configuracaoUsuarioApi, type TipoAtendimento } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const OPCOES: {
  valor: TipoAtendimento;
  icone: typeof Building2;
  titulo: string;
  descricao: string;
}[] = [
  {
    valor: "NO_ESTABELECIMENTO",
    icone: Building2,
    titulo: "Tenho um local",
    descricao: "Meus clientes vêm até mim.",
  },
  {
    valor: "EXTERNO",
    icone: Car,
    titulo: "Vou até meus clientes",
    descricao: "Presto atendimento externo.",
  },
  {
    valor: "AMBOS",
    icone: Repeat,
    titulo: "Ambos",
    descricao: "Atendo no meu espaço e também fora.",
  },
];

export default function OnboardingConfiguracao() {
  const navigate = useNavigate();
  const [selecionado, setSelecionado] = useState<TipoAtendimento | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function continuar() {
    if (!selecionado) return;
    setOcupado(true);
    try {
      await configuracaoUsuarioApi.salvar(selecionado);
      navigate(lerPreferencias().inicio, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar sua configuração.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="o-auth">
      <main className="o-pg o-auth-pg">
        <header className="o-auth-topo o-auth-topo-curto">
          <span className="o-auth-marca">
            <img src="/logo-orbis.svg" width={32} height={32} alt="" decoding="async" />
            <b>Orbis</b>
          </span>
        </header>

        <div className="o-sobe" style={{ "--d": "0.05s" } as React.CSSProperties}>
          <h1 className="o-d o-titulo" id="onb-titulo">Como você atende seus clientes?</h1>
          <p className="o-sub">Uma pergunta rápida antes de começar.</p>
        </div>

        <div
          role="radiogroup"
          aria-labelledby="onb-titulo"
          className="o-opts o-sobe"
          style={{ "--d": "0.15s" } as React.CSSProperties}
        >
          {OPCOES.map(({ valor, icone: Icone, titulo, descricao }) => (
            <label key={valor} className={cn("o-opt", selecionado === valor && "on")}>
              <input
                type="radio"
                name="tipo-atendimento"
                checked={selecionado === valor}
                onChange={() => setSelecionado(valor)}
              />
              <span className="o-ob">
                <Icone aria-hidden="true" strokeWidth={1.75} />
              </span>
              <span className="min-w-0">
                <b>{titulo}</b>
                <em>{descricao}</em>
              </span>
              <span className="o-rd" aria-hidden="true" />
            </label>
          ))}
        </div>

        <button type="button" className="o-btn o-azul o-auth-enviar" disabled={!selecionado || ocupado} onClick={continuar}>
          {ocupado ? "Salvando…" : "Continuar"}
        </button>
      </main>
    </div>
  );
}
