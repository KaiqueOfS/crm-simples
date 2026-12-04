import { definirPreferencias, usePreferencias, type EstiloRelogio } from "@/lib/preferencias";

export type { EstiloRelogio };

export const ESTILOS_RELOGIO: { valor: EstiloRelogio; nome: string; descricao: string }[] = [
  { valor: "orbita", nome: "Órbita", descricao: "Anel que enche com um ponto em órbita" },
  { valor: "logo", nome: "Logo", descricao: "A logo gira e vai se completando" },
  { valor: "mare", nome: "Maré", descricao: "Água que sobe até o horário" },
  { valor: "mostrador", nome: "Mostrador", descricao: "Marcas de minuto, como um relógio" },
];

/** Estilo escolhido em /perfil, guardado só neste aparelho (localStorage). */
export function useEstiloRelogio(): [EstiloRelogio, (novo: EstiloRelogio) => void] {
  const { estiloRelogio } = usePreferencias();
  return [estiloRelogio, (novo) => definirPreferencias({ estiloRelogio: novo })];
}
