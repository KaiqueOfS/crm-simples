import { DocumentoLegal, Secao } from "@/components/layout/DocumentoLegal";

export default function Fornecedor() {
  return (
    <DocumentoLegal titulo="Quem somos" atualizadoEm="dezembro de 2026">
      <Secao titulo="Orbis Soluções Digitais">
        <p>Fornecedora do Orbis CRM.</p>
        <p>O Orbis CRM não usa inteligência artificial.</p>
        <p>
          WhatsApp:{" "}
          <a className="o-link" href="https://wa.me/5511965882132" target="_blank" rel="noopener noreferrer">
            (11) 96588-2132
          </a>
        </p>
        <p>
          Site:{" "}
          <a className="o-link" href="https://orbisdigital.pages.dev" target="_blank" rel="noopener noreferrer">
            orbisdigital.pages.dev
          </a>
        </p>
      </Secao>
    </DocumentoLegal>
  );
}
