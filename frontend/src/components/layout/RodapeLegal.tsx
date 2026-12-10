import { Link } from "react-router-dom";

/** Links das páginas públicas (termos, privacidade, cookies e fornecedor). */
export function RodapeLegal() {
  return (
    <footer className="o-rodape">
      <nav aria-label="Informações legais">
        <Link to="/termos">Termos de Uso</Link>
        <Link to="/privacidade">Privacidade</Link>
        <Link to="/cookies">Cookies</Link>
        <Link to="/fornecedor">Quem somos</Link>
      </nav>
      <p>Orbis Soluções Digitais</p>
    </footer>
  );
}
