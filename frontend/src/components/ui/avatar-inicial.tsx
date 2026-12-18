import { cn } from "@/lib/utils";
import { iniciais } from "@/lib/meuDia";

type Tamanho = "sm" | "md" | "lg";

const TAMANHOS: Record<Tamanho, string> = {
  sm: "h-9 w-9 rounded-xl text-xs",
  md: "h-11 w-11 rounded-[15px] text-sm",
  lg: "h-12 w-12 rounded-2xl text-base",
};

// Três degradês, escolhidos pelo nome: o mesmo cliente tem sempre a mesma cor.
const CORES = ["o-ini-s0", "o-ini-s1", "o-ini-s2"] as const;
function corDoNome(nome: string): string {
  let soma = 0;
  for (const c of nome) soma += c.charCodeAt(0);
  return CORES[soma % CORES.length];
}

interface AvatarProps {
  nome: string;
  tamanho?: Tamanho;
  className?: string;
}

/** Quadrado com as iniciais do nome (sem órbita) — listas de clientes e detalhes. */
export function Avatar({ nome, tamanho = "sm", className }: AvatarProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center font-bold", corDoNome(nome), TAMANHOS[tamanho], className)}
    >
      {iniciais(nome) || nome.charAt(0).toUpperCase()}
    </div>
  );
}
