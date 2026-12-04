import { cn } from "@/lib/utils";

interface OrbisLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Marca da Orbis: o anel oficial (public/logo-orbis.svg, o mesmo do site) e,
 * ao lado, o nome em Bricolage Grotesque. A cor do texto vem do contexto
 * (currentColor), então funciona em fundo claro, escuro ou sobre o degradê.
 * O anel é decorativo: o nome ao lado já identifica a marca.
 */
export function OrbisLogo({ size = 28, showWordmark = true, className }: OrbisLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 leading-none text-foreground", className)}>
      <img src="/logo-orbis.svg" width={size} height={size} alt="" decoding="async" className="shrink-0" />
      {showWordmark && (
        <span className="flex flex-col">
          <strong className="font-display font-bold tracking-tight" style={{ fontSize: size * 0.8 }}>
            Orbis
          </strong>
          <small className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-75">CRM</small>
        </span>
      )}
    </span>
  );
}
