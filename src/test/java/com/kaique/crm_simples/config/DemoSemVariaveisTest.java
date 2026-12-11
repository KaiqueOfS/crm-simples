package com.kaique.crm_simples.config;

import com.kaique.crm_simples.CrmSimplesApplication;
import com.kaique.crm_simples.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.context.WebServerInitializedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.context.ConfigurableApplicationContext;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Sobe a aplicação com os arquivos de configuração DE PRODUÇÃO (não os de
 * teste) no perfil demo, sem nenhuma variável de banco e com o seed pedido
 * como "false", que é o que a plataforma de hospedagem pré-preenche.
 */
class DemoSemVariaveisTest {

    @Test
    void sobeSemBancoExternoECriaAContaDemoMesmoComSeedFalso() {
        AtomicBoolean contaProntaAoAbrir = new AtomicBoolean();
        ApplicationListener<WebServerInitializedEvent> aoAbrir = evento -> contaProntaAoAbrir.set(
                evento.getApplicationContext().getBean(UsuarioRepository.class).findByEmail(DemoSeeder.EMAIL).isPresent());

        try (ConfigurableApplicationContext app = new SpringApplicationBuilder(CrmSimplesApplication.class)
                .listeners(aoAbrir)
                .run("--spring.config.location=file:src/main/resources/",
                        "--spring.profiles.active=demo",
                        "--app.demo.seed.enabled=false",
                        "--DEMO_SEED_ENABLED=false",
                        "--jwt.secret=segredo-somente-para-este-teste-automatizado-123",
                        "--server.port=0")) {

            assertThat(app.getEnvironment().getProperty("spring.datasource.url")).startsWith("jdbc:h2:mem:");
            assertThat(app.getEnvironment().getProperty("spring.datasource.password")).isEmpty();
            assertThat(app.getBean(UsuarioRepository.class).findByEmail(DemoSeeder.EMAIL)).isPresent();
            assertThat(contaProntaAoAbrir).as("conta demo pronta quando o servidor abre").isTrue();
        }
    }
}
