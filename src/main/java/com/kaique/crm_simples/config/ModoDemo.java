package com.kaique.crm_simples.config;

import com.kaique.crm_simples.exception.OperacaoIndisponivelNaDemoException;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * Informa se a aplicação roda com o perfil "demo" (demonstração pública) e
 * protege as operações de conta que não devem existir nesse ambiente.
 *
 * Fora do perfil demo nada muda: {@link #exigirDesligado(String)} não faz nada.
 */
@Component
public class ModoDemo {

    private final boolean ativo;

    public ModoDemo(Environment environment) {
        this.ativo = environment.acceptsProfiles(Profiles.of("demo"));
    }

    public boolean ativo() {
        return ativo;
    }

    /** Lança HTTP 403 (via GlobalExceptionHandler) se estiver no modo demo. */
    public void exigirDesligado(String acao) {
        if (ativo) {
            throw new OperacaoIndisponivelNaDemoException(acao);
        }
    }
}
