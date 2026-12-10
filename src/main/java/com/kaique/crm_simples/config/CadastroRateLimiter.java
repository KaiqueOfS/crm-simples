package com.kaique.crm_simples.config;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.Refill;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limita cadastros por IP (padrão: 5 por hora), para dificultar criação em
 * massa de contas e enumeração de e-mails pelo formulário de cadastro.
 */
@Component
public class CadastroRateLimiter {

    private final int limitePorIp;
    private final Duration janela;
    private final ConcurrentHashMap<String, Bucket> bucketsPorIp = new ConcurrentHashMap<>();

    public CadastroRateLimiter(
            @Value("${app.rate-limit.cadastro.max-tentativas-ip:5}") int limitePorIp,
            @Value("${app.rate-limit.cadastro.janela-segundos:3600}") long janelaSegundos) {
        this.limitePorIp = limitePorIp;
        this.janela = Duration.ofSeconds(janelaSegundos);
    }

    public boolean tentativaPermitida(String ip) {
        String chave = (ip == null || ip.isBlank()) ? "desconhecido" : ip;
        return bucketsPorIp.computeIfAbsent(chave, k -> {
            Bandwidth limite = Bandwidth.classic(limitePorIp, Refill.greedy(limitePorIp, janela));
            return Bucket.builder().addLimit(limite).build();
        }).tryConsume(1);
    }
}
