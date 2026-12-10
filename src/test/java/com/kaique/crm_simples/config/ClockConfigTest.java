package com.kaique.crm_simples.config;

import com.kaique.crm_simples.dto.AgendamentoResponse;
import com.kaique.crm_simples.dto.MeuDiaResponse;
import com.kaique.crm_simples.model.enums.StatusAgendamento;
import com.kaique.crm_simples.service.AgendamentoService;
import com.kaique.crm_simples.service.MeuDiaService;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * O servidor de produção (Render) roda em UTC; "hoje" e "atrasado" precisam
 * seguir o horário de Brasília. Aqui o instante é fixo e a zona vem do bean
 * real, então o teste não depende do fuso da máquina que o executa.
 */
class ClockConfigTest {

    // 01:30 UTC de 31/07 = 22:30 de 30/07 em São Paulo.
    private static final Instant INSTANTE = Instant.parse("2026-07-31T01:30:00Z");

    @Test
    void relogioDoSistemaUsaOFusoDeSaoPaulo() {
        Clock clock = new ClockConfig().clock();

        assertThat(clock.getZone()).isEqualTo(ZoneId.of("America/Sao_Paulo"));
    }

    @Test
    void meuDiaMedeHojeEAtrasoNoHorarioDeSaoPauloEmServidorUtc() {
        Clock relogio = Clock.fixed(INSTANTE, new ClockConfig().clock().getZone());
        LocalDate hojeEmSaoPaulo = LocalDate.of(2026, 7, 30);

        AgendamentoService agendamentos = mock(AgendamentoService.class);
        AgendamentoResponse passou = agendamento(1L, hojeEmSaoPaulo, LocalTime.of(22, 0));
        AgendamentoResponse vem = agendamento(2L, hojeEmSaoPaulo, LocalTime.of(23, 0));
        // Se o dia fosse o de UTC (31/07), esta consulta é que seria feita.
        when(agendamentos.listarPorData(hojeEmSaoPaulo)).thenReturn(List.of(passou, vem));

        MeuDiaResponse painel = new MeuDiaService(agendamentos, relogio).montarPainel();

        assertThat(painel.compromissosHoje()).containsExactly(passou, vem);
        assertThat(painel.totalAtrasados()).isEqualTo(1);
        assertThat(painel.proximoCompromisso()).isEqualTo(vem);
    }

    private static AgendamentoResponse agendamento(Long id, LocalDate data, LocalTime hora) {
        return new AgendamentoResponse(
                id, "Compromisso " + id, "Cliente " + id, id, data, hora,
                "atendimento", 0, StatusAgendamento.PENDENTE, null, null, null);
    }
}
