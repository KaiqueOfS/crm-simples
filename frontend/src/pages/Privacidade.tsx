import { Link } from "react-router-dom";
import { DocumentoLegal, Secao } from "@/components/layout/DocumentoLegal";
import { useModoDemo } from "@/hooks/useModoDemo";

function PrivacidadeDoProduto() {
  return (
    <DocumentoLegal titulo="Política de Privacidade" atualizadoEm="dezembro de 2026">
      <p className="text-sm">
        Este aviso explica quais dados o Orbis CRM trata, para quê, por quanto tempo e como você exerce seus
        direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).
      </p>

      <Secao titulo="Quem somos">
        <p>
          O Orbis CRM é um produto da Orbis Soluções Digitais. Para dúvidas e pedidos sobre seus dados, fale com a
          gente pelo WhatsApp (11) 96588-2132.
        </p>
      </Secao>

      <Secao titulo="Dados que tratamos">
        <p><strong>Dados da sua conta:</strong> nome, e-mail e senha (a senha é guardada de forma criptografada, nunca em texto).</p>
        <p>
          <strong>Dados que você cadastra:</strong> clientes (nome, telefone, e-mail, observações, etapa do funil) e
          agendamentos. Esses dados são seus: você decide o que registrar.
        </p>
        <p>
          <strong>Registro do aceite:</strong> guardamos a data e a versão dos Termos e deste Aviso que você aceitou
          no cadastro.
        </p>
        <p>Não usamos anúncios, cookies de rastreamento nem ferramentas de análise de comportamento.</p>
      </Secao>

      <Secao titulo="Para que usamos">
        <p>Para criar e manter sua conta, entregar as funções do CRM (clientes, agenda, painel) e manter o serviço seguro.</p>
        <p>Base legal: execução do contrato de uso do serviço e cumprimento de obrigações legais.</p>
      </Secao>

      <Secao titulo="Os dados dos seus clientes">
        <p>
          Quando você cadastra dados de pessoas que atende, <strong>você é o controlador</strong> desses dados e a
          Orbis atua como operadora: tratamos esses dados só para fazer o CRM funcionar para você, seguindo as suas
          instruções. É sua responsabilidade ter base legal para registrar essas pessoas.
        </p>
      </Secao>

      <Secao titulo="Com quem compartilhamos">
        <p>
          Não vendemos nem cedemos seus dados. Eles ficam em servidores de provedores de hospedagem e banco de dados
          contratados apenas para manter o serviço no ar. Podemos divulgar dados se uma lei ou ordem judicial exigir.
        </p>
      </Secao>

      <Secao titulo="Por quanto tempo guardamos">
        <p>
          Enquanto sua conta existir. Ao excluir a conta, apagamos seus dados do sistema na hora. Cópias de segurança
          que ainda contenham esses dados são descartadas em até 30 dias.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Você pode confirmar que tratamos seus dados, acessá-los, corrigi-los, levá-los com você, pedir a exclusão e
          revogar o consentimento. No app, em <strong>Meu perfil &gt; Privacidade e seus dados</strong>, você baixa uma
          cópia dos dados e exclui a conta sozinho. Para qualquer outro pedido, use o WhatsApp acima. Você também pode
          reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </Secao>

      <Secao titulo="Segurança">
        <p>
          Senhas criptografadas, conexão protegida (HTTPS), limite de tentativas de login e cada conta enxerga apenas
          os próprios dados. Mantemos o seu acesso no navegador por um token de sessão, que expira em 24 horas.
        </p>
        <p>Se houver um incidente de segurança que possa afetar você, avisaremos você e a ANPD, como a lei exige.</p>
      </Secao>

      <Secao titulo="Mudanças neste aviso">
        <p>Se algo importante mudar, atualizamos esta página e a data acima.</p>
      </Secao>
    </DocumentoLegal>
  );
}

function PrivacidadeDaDemo() {
  return (
    <DocumentoLegal titulo="Política de Privacidade" atualizadoEm="dezembro de 2026">
      <Secao titulo="Não coletamos dados pessoais">
        <p>
          A demonstração não pede nome, e-mail, telefone nem documento seu. O acesso é por uma conta pronta, com
          dados fictícios. Por isso não cadastre dados reais.
        </p>
      </Secao>
      <Secao titulo="O que fica no seu navegador">
        <p>
          Ao entrar com a conta demo, fica guardado o token de acesso, além das preferências que você mudar (tema,
          cor, tamanho do texto). Veja a página <Link to="/cookies" className="o-link">Cookies</Link>.
        </p>
      </Secao>
      <Secao titulo="Nada é guardado para sempre">
        <p>
          O banco de dados fica em memória. A cada reinício do servidor tudo é apagado e os dados fictícios são
          criados de novo.
        </p>
      </Secao>
      <Secao titulo="Dados técnicos">
        <p>
          O endereço IP é usado, só em memória, para limitar tentativas de login. A empresa que hospeda a
          demonstração pode manter registros técnicos de acesso, conforme as regras dela.
        </p>
      </Secao>
      <Secao titulo="Seus direitos e contato">
        <p>
          A Lei Geral de Proteção de Dados (Lei 13.709/2018) garante acesso, correção e exclusão de dados pessoais.
          Para dúvidas ou pedidos, fale com a Orbis Soluções Digitais pelo WhatsApp (11) 96588-2132.
        </p>
      </Secao>
    </DocumentoLegal>
  );
}

export default function Privacidade() {
  const demo = useModoDemo();
  if (demo === null) return null;
  return demo ? <PrivacidadeDaDemo /> : <PrivacidadeDoProduto />;
}
