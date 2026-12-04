import { ESTILOS_RELOGIO, useEstiloRelogio } from "@/lib/estiloRelogio";
import { Relogio } from "./Relogio";
import "./meu-dia.css";

/**
 * Escolha do estilo da contagem do Meu Dia. Vale só neste aparelho
 * (localStorage) e aplica na hora, sem botão de salvar; por isso funciona
 * também na demonstração pública, onde o formulário da conta é só leitura.
 */
export function SeletorEstiloRelogio() {
  const [estilo, escolher] = useEstiloRelogio();

  return (
    <fieldset>
      <legend className="sr-only">Estilo do relógio</legend>
      <div className="md-estilos">
        {ESTILOS_RELOGIO.map((e) => (
          <label key={e.valor} className="md-estilo">
            <input type="radio" name="estilo-relogio" value={e.valor} checked={estilo === e.valor} onChange={() => escolher(e.valor)} />
            <span className="md-estilo-previa" aria-hidden="true">
              <Relogio estilo={e.valor} progresso={0.62} atrasado={false} rotulo="" texto="" segundos={31} comTexto={false} />
            </span>
            <strong>{e.nome}</strong>
            <small>{e.descricao}</small>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
