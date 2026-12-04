import { useCallback, useState } from "react";

export type EstiloRelogio = "orbita" | "logo" | "mare" | "mostrador";

export const ESTILOS_RELOGIO: { valor: EstiloRelogio; nome: string; descricao: string }[] = [
  { valor: "orbita", nome: "Órbita", descricao: "Anel que enche com um ponto em órbita" },
  { valor: "logo", nome: "Logo", descricao: "A logo gira e vai se completando" },
  { valor: "mare", nome: "Maré", descricao: "Água que sobe até o horário" },
  { valor: "mostrador", nome: "Mostrador", descricao: "Marcas de minuto, como um relógio" },
];

export const CHAVE_ESTILO_RELOGIO = "orbis.estilo-relogio";
const PADRAO: EstiloRelogio = "orbita";

function valido(v: unknown): v is EstiloRelogio {
  return ESTILOS_RELOGIO.some((e) => e.valor === v);
}

export function lerEstiloRelogio(): EstiloRelogio {
  try {
    const salvo = window.localStorage.getItem(CHAVE_ESTILO_RELOGIO);
    return valido(salvo) ? salvo : PADRAO;
  } catch {
    return PADRAO;
  }
}

/** Estilo escolhido em /perfil, guardado só neste aparelho (localStorage). */
export function useEstiloRelogio(): [EstiloRelogio, (novo: EstiloRelogio) => void] {
  const [estilo, setEstilo] = useState<EstiloRelogio>(lerEstiloRelogio);
  const escolher = useCallback((novo: EstiloRelogio) => {
    setEstilo(novo);
    try {
      window.localStorage.setItem(CHAVE_ESTILO_RELOGIO, novo);
    } catch {
      /* sem localStorage: vale até fechar a tela */
    }
  }, []);
  return [estilo, escolher];
}
