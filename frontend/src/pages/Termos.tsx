import { DocumentoLegal, Secao } from "@/components/layout/DocumentoLegal";
import { useModoDemo } from "@/hooks/useModoDemo";

function TermosDoProduto() {
  return (
    <DocumentoLegal titulo="Termos de Uso" atualizadoEm="dezembro de 2026">
      <p className="text-sm">
        Ao criar uma conta no Orbis CRM você concorda com estes termos. Eles valem junto com o Aviso de Privacidade.
      </p>

      <Secao titulo="O que é o Orbis CRM">
        <p>
          Uma ferramenta para microempreendedores organizarem clientes, funil de vendas e agenda. O serviço é
          oferecido pela Orbis Soluções Digitais.
        </p>
      </Secao>

      <Secao titulo="Sua conta">
        <p>
          Você é responsável por manter sua senha em sigilo e pelo que acontece na sua conta. Informe dados
          verdadeiros no cadastro. Avise a gente se suspeitar de acesso indevido.
        </p>
      </Secao>

      <Secao titulo="Como você pode usar">
        <p>
          Use o CRM para o seu negócio, de forma lícita. Não é permitido tentar acessar dados de outras contas,
          sobrecarregar o serviço, burlar a segurança ou registrar dados de terceiros sem ter base legal para isso.
        </p>
      </Secao>

      <Secao titulo="Seus dados">
        <p>
          Os dados que você cadastra continuam sendo seus. Você pode baixá-los e excluir a conta quando quiser, como
          explica o Aviso de Privacidade.
        </p>
      </Secao>

      <Secao titulo="Disponibilidade e mudanças">
        <p>
          Trabalhamos para manter o serviço no ar, mas não garantimos funcionamento sem interrupções. Podemos
          melhorar, alterar ou encerrar funções; se algo importante mudar, avisamos com antecedência razoável.
        </p>
      </Secao>

      <Secao titulo="Responsabilidade">
        <p>
          Fazemos o possível para proteger seus dados, mas a Orbis não responde por perdas causadas por uso
          inadequado da conta, por fatos fora do nosso controle ou por decisões de negócio tomadas com base no CRM,
          nos limites da lei e do Código de Defesa do Consumidor.
        </p>
      </Secao>

      <Secao titulo="Contato">
        <p>Dúvidas ou pedidos: WhatsApp (11) 96588-2132.</p>
      </Secao>
    </DocumentoLegal>
  );
}

function TermosDaDemo() {
  return (
    <DocumentoLegal titulo="Termos de Uso" atualizadoEm="dezembro de 2026">
      <Secao titulo="É uma demonstração">
        <p>
          Este ambiente existe só para você conhecer o Orbis CRM, um produto da Orbis Soluções Digitais. Nada é
          vendido aqui: não há preço, assinatura nem cobrança.
        </p>
      </Secao>
      <Secao titulo="Sem garantia">
        <p>
          A demonstração é oferecida como está, sem garantia de funcionamento, disponibilidade ou preservação do que
          for digitado. Ela pode mudar, reiniciar ou sair do ar a qualquer momento.
        </p>
      </Secao>
      <Secao titulo="Dados fictícios">
        <p>
          Os clientes e compromissos mostrados são inventados. A conta é compartilhada: o que você digitar pode ser
          visto por outros visitantes. Não cadastre dados reais, seus ou de outras pessoas.
        </p>
      </Secao>
      <Secao titulo="Como usar">
        <p>Não tente acessar o que não é seu, sobrecarregar o serviço ou burlar a segurança.</p>
      </Secao>
      <Secao titulo="Contato">
        <p>Dúvidas: WhatsApp (11) 96588-2132.</p>
      </Secao>
    </DocumentoLegal>
  );
}

export default function Termos() {
  const demo = useModoDemo();
  if (demo === null) return null;
  return demo ? <TermosDaDemo /> : <TermosDoProduto />;
}
