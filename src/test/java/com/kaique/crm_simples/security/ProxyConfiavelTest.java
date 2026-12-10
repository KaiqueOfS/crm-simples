package com.kaique.crm_simples.security;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * X-Forwarded-For só vale quando a conexão vem de um proxy confiável. Usa um
 * servidor de verdade porque quem decide isso é o Tomcat, não o MockMvc.
 */
class ProxyConfiavelTest {

    private static int logar(int porta, String encaminhadoPor) throws Exception {
        HttpRequest pedido = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + porta + "/api/auth/login"))
                .header("Content-Type", "application/json")
                .header("X-Forwarded-For", encaminhadoPor)
                .POST(HttpRequest.BodyPublishers.ofString("{\"email\":\"ninguem" + System.nanoTime() + "@teste.local\",\"senha\":\"x\"}"))
                .build();
        return HttpClient.newHttpClient().send(pedido, HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
            properties = "app.rate-limit.login.max-tentativas-ip=2")
    @DirtiesContext
    class VindoDoProxy {

        @LocalServerPort
        private int porta;

        @Test
        void cadaVisitanteTemSeuLimiteEOValorForjadoNaoConta() throws Exception {
            assertEquals(401, logar(porta, "203.0.113.1"));
            assertEquals(401, logar(porta, "203.0.113.1"));
            assertEquals(429, logar(porta, "203.0.113.1"));
            assertEquals(401, logar(porta, "203.0.113.2"));
            // O visitante põe um IP falso; o proxy acrescenta o verdadeiro no fim.
            assertEquals(429, logar(porta, "6.6.6.6, 203.0.113.1"));
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
            properties = {"app.rate-limit.login.max-tentativas-ip=2",
                    "server.tomcat.remoteip.internal-proxies=nenhum"})
    @DirtiesContext
    class VindoDeFora {

        @LocalServerPort
        private int porta;

        @Test
        void cabecalhoEIgnorado() throws Exception {
            assertEquals(401, logar(porta, "198.51.100.1"));
            assertEquals(401, logar(porta, "198.51.100.2"));
            assertEquals(429, logar(porta, "198.51.100.3"));
        }
    }
}
