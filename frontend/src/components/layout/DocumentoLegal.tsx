import { useEffect } from "react";
import { Link } from "react-router-dom";
import { RodapeLegal } from "@/components/layout/RodapeLegal";

/** Casca das páginas de texto (termos, privacidade, cookies e fornecedor), no visual Orbis. */
export function DocumentoLegal({
  titulo,
  atualizadoEm,
  children,
}: {
  titulo: string;
  atualizadoEm: string;
  children: React.ReactNode;
}) {
  useEffect(() => window.scrollTo(0, 0), [titulo]);
  return (
    <div className="o-auth">
      <main className="o-pg o-doc">
        <header className="o-auth-topo o-doc-topo">
          <Link to="/" className="o-auth-marca" aria-label="Orbis, página inicial">
            <img src="/logo-orbis.svg" width={32} height={32} alt="" decoding="async" />
            <b>Orbis</b>
          </Link>
          <Link to="/auth" className="o-link">Entrar</Link>
        </header>
        <h1 className="o-d o-titulo o-titulo-auth">{titulo}</h1>
        <p className="o-sub">Última atualização: {atualizadoEm}</p>
        {children}
        <RodapeLegal />
      </main>
    </div>
  );
}

export function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="o-grp">
      <h2 className="o-d">{titulo}</h2>
      {children}
    </section>
  );
}
