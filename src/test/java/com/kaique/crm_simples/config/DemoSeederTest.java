package com.kaique.crm_simples.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Roda o DemoSeeder de verdade (banco H2 próprio, isolado dos demais testes)
 * e confere que a conta demo nasce com dados variados e fictícios.
 */
@SpringBootTest(properties = {
        "app.demo.seed.enabled=true",
        "spring.datasource.url=jdbc:h2:mem:demo_seeder_test;DB_CLOSE_DELAY=-1"
})
class DemoSeederTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void criaContaDemoComClientesEmTodasAsEtapasDoFunil() {
        Integer usuarios = jdbc.queryForObject(
                "SELECT COUNT(*) FROM usuarios WHERE email = 'demo@orbiscrm.com'", Integer.class);
        assertThat(usuarios).isEqualTo(1);

        for (String etapa : new String[] {"NOVO", "CONTATADO", "NEGOCIACAO", "PROPOSTA", "GANHO", "PERDIDO"}) {
            Integer total = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM clientes WHERE status = ?", Integer.class, etapa);
            assertThat(total).as("clientes na etapa " + etapa).isGreaterThan(0);
        }
    }

    @Test
    void usaSomenteContatosClaramenteFicticios() {
        Integer foraDoPadrao = jdbc.queryForObject(
                "SELECT COUNT(*) FROM clientes WHERE email NOT LIKE '%@example.com' "
                        + "OR telefone NOT LIKE '(11) 90000-%' OR observacoes NOT LIKE '[Dado fictício]%'",
                Integer.class);
        assertThat(foraDoPadrao).isZero();
    }

    @Test
    void criaCompromissosPendentesConcluidosECancelados() {
        for (String status : new String[] {"PENDENTE", "CONCLUIDO", "CANCELADO"}) {
            Integer total = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM agendamentos WHERE status = ?", Integer.class, status);
            assertThat(total).as("compromissos " + status).isGreaterThan(0);
        }
    }

    @Test
    void horaRelativaArredondaECortaNosLimitesDoDia() {
        assertThat(DemoSeeder.horaRelativa(LocalTime.of(10, 2), 60)).isEqualTo(LocalTime.of(11, 0));
        assertThat(DemoSeeder.horaRelativa(LocalTime.of(10, 0), -45)).isEqualTo(LocalTime.of(9, 15));
        assertThat(DemoSeeder.horaRelativa(LocalTime.of(23, 40), 180)).isEqualTo(LocalTime.of(23, 55));
        assertThat(DemoSeeder.horaRelativa(LocalTime.of(0, 10), -150)).isEqualTo(LocalTime.of(0, 5));
    }
}
