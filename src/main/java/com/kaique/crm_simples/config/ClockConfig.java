package com.kaique.crm_simples.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

/**
 * Expõe o relógio do sistema como bean para que services com lógica
 * sensível a data/hora (ex.: MeuDiaService) recebam um Clock por injeção
 * em vez de chamar LocalDate.now()/LocalTime.now() diretamente — permite
 * testar essa lógica com um Clock.fixed(...) determinístico.
 *
 * O fuso é sempre America/Sao_Paulo, e não o do servidor: agendamentos
 * guardam data e hora "de parede" (sem fuso), então "hoje" e "atrasado"
 * precisam ser medidos no horário do usuário. Hospedagens como o Render
 * rodam em UTC, o que adiantaria o dia em 3 horas. Não afeta o JWT
 * (usa epoch) nem os carimbos createdAt/updatedAt (usam o relógio da JVM).
 */
@Configuration
public class ClockConfig {

    public static final ZoneId FUSO_DO_NEGOCIO = ZoneId.of("America/Sao_Paulo");

    @Bean
    public Clock clock() {
        return Clock.system(FUSO_DO_NEGOCIO);
    }
}
