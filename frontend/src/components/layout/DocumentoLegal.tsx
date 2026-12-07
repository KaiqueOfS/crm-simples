import { Link } from "react-router-dom";
import { OrbisLogo } from "@/components/ui/orbis-logo";

/** Casca simples e legível para páginas de texto jurídico (Termos, Privacidade). */
export function DocumentoLegal({
  titulo,
  atualizadoEm,
  children,
}: {
  titulo: string;
  atualizadoEm: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between p-4">
          <Link to="/" aria-label="Voltar para o início"><OrbisLogo /></Link>
          <Link to="/auth" className="text-sm text-orbis-blue underline">Entrar</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-6 p-4 py-10 leading-relaxed">
        <h1 className="text-3xl font-semibold">{titulo}</h1>
        <p className="text-sm text-muted-foreground">Última atualização: {atualizadoEm}</p>
        {children}
      </main>
    </div>
  );
}

export function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-semibold">{titulo}</h2>
      <div className="space-y-2 text-sm text-foreground/90">{children}</div>
    </section>
  );
}
