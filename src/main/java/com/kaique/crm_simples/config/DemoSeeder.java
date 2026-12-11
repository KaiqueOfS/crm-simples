package com.kaique.crm_simples.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kaique.crm_simples.dto.AgendamentoRequest;
import com.kaique.crm_simples.dto.ClienteRequest;
import com.kaique.crm_simples.dto.ClienteResponse;
import com.kaique.crm_simples.dto.ConfiguracaoUsuarioRequest;
import com.kaique.crm_simples.model.StatusLead;
import com.kaique.crm_simples.model.Usuario;
import com.kaique.crm_simples.model.enums.LocalAtendimento;
import com.kaique.crm_simples.model.enums.StatusAgendamento;
import com.kaique.crm_simples.model.enums.TipoAtendimento;
import com.kaique.crm_simples.repository.UsuarioRepository;
import com.kaique.crm_simples.service.AgendamentoService;
import com.kaique.crm_simples.service.ClienteService;
import com.kaique.crm_simples.service.ConfiguracaoUsuarioService;
import com.kaique.crm_simples.service.UsuarioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Popula uma conta demo (Sprint 16.1) para apresentação da aplicação.
 *
 * Desligado por padrão ({@code app.demo.seed.enabled=false}) — só roda no
 * perfil "demo" (sempre) ou quando habilitado via variável de ambiente
 * {@code DEMO_SEED_ENABLED=true}, e só se o e-mail demo ainda não existir
 * (idempotente: seguro rodar em todo restart, nunca duplica dados).
 *
 * Não duplica nenhuma regra de negócio: reaproveita os mesmos services que
 * a API real usa (UsuarioService, ConfiguracaoUsuarioService, ClienteService,
 * AgendamentoService) — mesmas validações, mesma criptografia de senha,
 * mesmo cálculo de onboarding/local de atendimento que um cadastro real.
 *
 * ClienteService/AgendamentoService/ConfiguracaoUsuarioService resolvem o
 * dono via UsuarioAutenticadoService, que lê o usuário autenticado do
 * SecurityContextHolder — populado hoje só pelo JwtFilter a partir de um
 * token real. Como este seeder roda no startup (sem requisição HTTP), ele
 * monta o mesmo tipo de Authentication que o JwtFilter cria (ver
 * JwtFilter.doFilterInternal), só para o dono desses registros ser
 * resolvido corretamente — nenhum atalho novo, é o mecanismo padrão do
 * Spring Security para código que precisa agir como um usuário fora de uma
 * requisição.
 */
@Component
public class DemoSeeder implements SmartInitializingSingleton, ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoSeeder.class);

    private static final String DEMO_NOME = "Usuário Demonstração";
    // Credenciais públicas da conta demo (dado fictício; example.com é domínio
    // reservado para documentação). Expostas ao frontend só no perfil demo.
    public static final String EMAIL = "demo@example.com";
    public static final String SENHA = "Orbis123";
    private static final String DEMO_EMAIL = EMAIL;
    private static final String DEMO_SENHA = SENHA;

    private final boolean habilitado;
    private final boolean demo;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final ConfiguracaoUsuarioService configuracaoUsuarioService;
    private final ClienteService clienteService;
    private final AgendamentoService agendamentoService;
    private final Clock clock;
    private final ObjectMapper objectMapper;

    public DemoSeeder(
            @Value("${app.demo.seed.enabled:false}") boolean habilitado,
            ModoDemo modoDemo,
            UsuarioRepository usuarioRepository,
            UsuarioService usuarioService,
            ConfiguracaoUsuarioService configuracaoUsuarioService,
            ClienteService clienteService,
            AgendamentoService agendamentoService,
            Clock clock,
            ObjectMapper objectMapper) {
        // No perfil demo a conta é obrigatória: sem ela ninguém entra. Vale
        // mesmo que a plataforma preencha a variável de seed com "false".
        this.habilitado = habilitado || modoDemo.ativo();
        this.demo = modoDemo.ativo();
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
        this.configuracaoUsuarioService = configuracaoUsuarioService;
        this.clienteService = clienteService;
        this.agendamentoService = agendamentoService;
        this.clock = clock;
        this.objectMapper = objectMapper;
    }

    // No perfil demo a conta é criada ANTES de o servidor web abrir: assim o
    // health check só responde UP quando o login demo já funciona.
    @Override
    public void afterSingletonsInstantiated() {
        if (demo) {
            semear();
        }
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!demo) {
            semear();
        }
    }

    private void semear() {
        if (!habilitado) {
            return;
        }
        if (usuarioRepository.findByEmail(DEMO_EMAIL).isPresent()) {
            log.info("Conta demo ({}) já existe — seed ignorado.", DEMO_EMAIL);
            return;
        }

        log.info("Criando conta demo ({})...", DEMO_EMAIL);
        try {
            criarContaDemo();
            log.info("Conta demo criada com sucesso.");
        } catch (Exception e) {
            // Falha no seed não pode derrubar a aplicação — é um recurso de
            // apresentação, não uma dependência funcional do sistema.
            log.error("Falha ao criar conta demo — a aplicação continua normalmente.", e);
        }
    }

    private void criarContaDemo() throws Exception {
        // Usuario.senha só aceita valor via desserialização JSON (WRITE_ONLY,
        // sem setter público — ver Usuario.java) — o mesmo caminho que
        // UsuarioController.cadastrar() usa para @RequestBody Usuario.
        Usuario usuario = objectMapper.readValue(
                """
                {"nome": "%s", "email": "%s", "senha": "%s"}
                """.formatted(DEMO_NOME, DEMO_EMAIL, DEMO_SENHA),
                Usuario.class);
        usuarioService.salvar(usuario);

        autenticarComo(DEMO_EMAIL);
        try {
            ConfiguracaoUsuarioRequest configuracao = new ConfiguracaoUsuarioRequest();
            configuracao.setTipoAtendimento(TipoAtendimento.AMBOS);
            configuracaoUsuarioService.salvar(configuracao);

            Map<String, Long> clientePorNome = criarClientes();
            criarAgendamentos(clientePorNome);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    /** Mesmo tipo de Authentication que o JwtFilter cria a partir de um JWT válido. */
    private void autenticarComo(String email) {
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(email, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    /*
     * Todos os dados abaixo são CLARAMENTE FICTÍCIOS: nomes com sobrenomes como
     * "Exemplo", "Teste" e "Fictício", e-mails em example.com (domínio reservado
     * pela IANA para documentação) e telefones 90000-xxxx, que não existem. Nunca
     * coloque aqui dado de pessoa ou empresa real.
     */
    private record ClienteSeed(String nome, String telefone, String email, String observacoes, StatusLead status) {}

    private static ClienteSeed cliente(int numero, String nome, String observacoes, StatusLead status) {
        String sufixo = "%04d".formatted(numero);
        return new ClienteSeed(
                nome,
                "(11) 90000-" + sufixo,
                "contato" + sufixo + "@example.com",
                "[Dado fictício] " + observacoes,
                status);
    }

    private Map<String, Long> criarClientes() {
        List<ClienteSeed> seeds = List.of(
                cliente(1, "Ana Exemplo", "Chegou pelo Instagram, ainda não retornamos.", StatusLead.NOVO),
                cliente(2, "Bruno Teste", "Pediu informações de preço pelo site.", StatusLead.NOVO),
                cliente(3, "Carla Demonstração", "Já conversamos por WhatsApp, aguarda confirmar horário.", StatusLead.CONTATADO),
                cliente(4, "Daniel Fictício", "Primeiro contato feito, pediu para ligar na semana que vem.", StatusLead.CONTATADO),
                cliente(5, "Elisa Modelo", "Negociando um pacote mensal de manutenção.", StatusLead.NEGOCIACAO),
                cliente(6, "Fábio Amostra", "Comparando valores com outro fornecedor.", StatusLead.NEGOCIACAO),
                cliente(7, "Gabriela Ilustrativa", "Orçamento enviado, aguardando aprovação.", StatusLead.PROPOSTA),
                cliente(8, "Hugo Simulado", "Proposta revisada após pedido de desconto.", StatusLead.PROPOSTA),
                cliente(9, "Padaria Exemplo Ltda", "Cliente fechado, atendimento recorrente todo mês.", StatusLead.GANHO),
                cliente(10, "Estúdio Fictício Ltda", "Contrato anual assinado.", StatusLead.GANHO),
                cliente(11, "Igor Protótipo", "Fechou o primeiro serviço e já pediu retorno.", StatusLead.GANHO),
                cliente(12, "Joana Hipotética", "Achou o valor alto e decidiu não seguir.", StatusLead.PERDIDO),
                cliente(13, "Mercado Teste ME", "Optou por outro fornecedor.", StatusLead.PERDIDO));

        Map<String, Long> ids = new LinkedHashMap<>();
        for (ClienteSeed seed : seeds) {
            ClienteRequest request = new ClienteRequest();
            request.setNome(seed.nome());
            request.setTelefone(seed.telefone());
            request.setEmail(seed.email());
            request.setObservacoes(seed.observacoes());
            request.setStatusLead(seed.status());

            ClienteResponse salvo = clienteService.salvar(request);
            ids.put(seed.nome(), salvo.id());
        }
        return ids;
    }

    private record AgendamentoSeed(
            String titulo, String clienteNome, LocalDate data, LocalTime hora,
            String categoria, LocalAtendimento local, StatusAgendamento status) {}

    /**
     * Horário deslocado em minutos a partir de "agora", arredondado para 5 min
     * e limitado a 00:05–23:55 para nunca virar o dia. Os compromissos de hoje
     * usam isto para que "Meu Dia" sempre mostre um concluído, um atrasado e
     * um próximo compromisso, a qualquer hora em que o app seja aberto.
     */
    static LocalTime horaRelativa(LocalTime agora, int deslocamentoMinutos) {
        int minutoDoDia = agora.getHour() * 60 + agora.getMinute() + deslocamentoMinutos;
        int arredondado = Math.round(minutoDoDia / 5f) * 5;
        int limitado = Math.max(5, Math.min(arredondado, 23 * 60 + 55));
        return LocalTime.of(limitado / 60, limitado % 60);
    }

    private void criarAgendamentos(Map<String, Long> clientePorNome) {
        LocalDate hoje = LocalDate.now(clock);
        LocalTime agora = LocalTime.now(clock).truncatedTo(ChronoUnit.MINUTES);

        LocalAtendimento loja = LocalAtendimento.ESTABELECIMENTO;
        LocalAtendimento externo = LocalAtendimento.EXTERNO;
        StatusAgendamento pendente = StatusAgendamento.PENDENTE;
        StatusAgendamento concluido = StatusAgendamento.CONCLUIDO;

        List<AgendamentoSeed> seeds = List.of(
                // Hoje: um concluído, um atrasado e dois por vir.
                new AgendamentoSeed("Atendimento mensal", "Padaria Exemplo Ltda",
                        hoje, horaRelativa(agora, -150), "atendimento", loja, concluido),
                new AgendamentoSeed("Retorno de contato", "Carla Demonstração",
                        hoje, horaRelativa(agora, -45), "retorno", loja, pendente),
                new AgendamentoSeed("Reunião de negociação", "Elisa Modelo",
                        hoje, horaRelativa(agora, 60), "reuniao", loja, pendente),
                new AgendamentoSeed("Entrega de orçamento", "Gabriela Ilustrativa",
                        hoje, horaRelativa(agora, 180), "orcamento", externo, pendente),

                // Próximos dias.
                new AgendamentoSeed("Visita técnica", "Fábio Amostra",
                        hoje.plusDays(1), LocalTime.of(10, 0), "atendimento", externo, pendente),
                new AgendamentoSeed("Retorno da proposta", "Hugo Simulado",
                        hoje.plusDays(1), LocalTime.of(15, 0), "retorno", loja, pendente),
                new AgendamentoSeed("Orçamento para reforma", "Gabriela Ilustrativa",
                        hoje.plusDays(2), LocalTime.of(11, 0), "orcamento", externo, pendente),
                new AgendamentoSeed("Reunião de renovação", "Estúdio Fictício Ltda",
                        hoje.plusDays(3), LocalTime.of(9, 30), "reuniao", loja, pendente),
                new AgendamentoSeed("Primeiro atendimento", "Ana Exemplo",
                        hoje.plusDays(5), LocalTime.of(14, 0), "atendimento", loja, pendente),
                new AgendamentoSeed("Chamado urgente", "Bruno Teste",
                        hoje.plusDays(6), LocalTime.of(16, 0), "urgente", externo, pendente),

                // Passado: alimenta o histórico dos clientes.
                new AgendamentoSeed("Atendimento mensal", "Padaria Exemplo Ltda",
                        hoje.minusDays(1), LocalTime.of(9, 0), "atendimento", loja, concluido),
                new AgendamentoSeed("Assinatura de contrato", "Estúdio Fictício Ltda",
                        hoje.minusDays(3), LocalTime.of(14, 0), "reuniao", loja, concluido),
                new AgendamentoSeed("Serviço inicial", "Igor Protótipo",
                        hoje.minusDays(7), LocalTime.of(10, 30), "atendimento", externo, concluido),
                new AgendamentoSeed("Reunião de apresentação", "Joana Hipotética",
                        hoje.minusDays(10), LocalTime.of(15, 0), "reuniao", loja, StatusAgendamento.CANCELADO),
                new AgendamentoSeed("Retorno mensal", "Padaria Exemplo Ltda",
                        hoje.minusDays(14), LocalTime.of(11, 0), "retorno", loja, concluido));

        for (AgendamentoSeed seed : seeds) {
            AgendamentoRequest request = new AgendamentoRequest();
            request.setTitulo(seed.titulo());
            request.setPessoa(seed.clienteNome());
            request.setClienteId(clientePorNome.get(seed.clienteNome()));
            request.setData(seed.data());
            request.setHora(seed.hora());
            request.setCategoria(seed.categoria());
            request.setLembrete(0);
            request.setLocalAtendimento(seed.local());
            request.setStatus(seed.status());

            agendamentoService.salvar(request);
        }
    }
}
