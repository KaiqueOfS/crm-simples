import { DocumentoLegal, Secao } from "@/components/layout/DocumentoLegal";

export default function Cookies() {
  return (
    <DocumentoLegal titulo="Cookies e armazenamento local" atualizadoEm="dezembro de 2026">
      <Secao titulo="Não usamos cookies">
        <p>
          O Orbis CRM não grava cookies, nem de rastreamento, nem de publicidade, nem de análise. Por isso não há
          aviso pedindo consentimento.
        </p>
      </Secao>
      <Secao titulo="O que fica no seu navegador">
        <p>Usamos o armazenamento local do navegador, que fica só no seu aparelho:</p>
        <ul className="o-lista">
          <li><b>Token de acesso</b> (<code>orbis.jwt</code>): mantém você conectado. Vale por 24 horas e é apagado ao sair.</li>
          <li><b>Preferências</b> (nomes que começam com <code>orbis</code>): tema, cor, tamanho do texto, estilo do relógio, segundos, animações, tela inicial e mensagem do WhatsApp.</li>
          <li><b>Abertura com a logo</b>: marca na sessão para a animação não se repetir. Some ao fechar a aba.</li>
        </ul>
      </Secao>
      <Secao titulo="Como apagar">
        <p>Saia da conta para remover o token. Para apagar tudo, limpe os dados deste site nas configurações do navegador.</p>
      </Secao>
    </DocumentoLegal>
  );
}
