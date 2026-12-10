import { useModoDemo } from "@/hooks/useModoDemo";

export const TEXTO_AVISO_DEMO =
  "Demonstração com dados fictícios. Tudo é apagado periodicamente. Não cadastre dados reais.";

/** Faixa que só existe com o perfil demo ativo. */
export function AvisoDemo() {
  if (!useModoDemo()) return null;
  return (
    <p className="o-aviso-demo" role="note">
      {TEXTO_AVISO_DEMO}
    </p>
  );
}
