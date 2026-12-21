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
 * X-Forwarded-For só vale quando a conexão vem de um proxy confiável: um
 * cabeçalho forjado não pode servir para escapar dos limites de cadastro e de
 * login. Usa um servidor de verdade porque quem decide isso é o Tomcat, não o
 * MockMvc.
 */
class ProxyConfiavelTest {

    private static int enviar(int porta, String caminho, String corpo, String encaminhadoPor) throws Exception {
        HttpRequest pedido = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + porta + caminho))
                .header("Content-Type", "application/json")
                .header("X-Forwarded-For", encaminhadoPor)
                .POST(HttpRequest.BodyPublishers.ofString(corpo))
                .build();
        return HttpClient.newHttpClient().send(pedido, HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    private static int cadastrar(int porta, String encaminhadoPor) throws Exception {
        String email = "novo" + System.nanoTime() + "@teste.local";
        String corpo = ("{\"nome\":\"Pessoa Nova\",\"email\":\"%s\",\"senha\":\"senha1234\","
                + "\"confirmarSenha\":\"senha1234\",\"aceitouTermos\":true}").formatted(email);
        return enviar(porta, "/api/usuarios", corpo, encaminhadoPor);
    }

    private static int logar(int porta, String encaminhadoPor) throws Exception {
        String corpo = "{\"email\":\"ninguem" + System.nanoTime() + "@teste.local\",\"senha\":\"x\"}";
        return enviar(porta, "/api/auth/login", corpo, encaminhadoPor);
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
            properties = {"app.rate-limit.login.max-tentativas-ip=2",
                    "app.rate-limit.cadastro.max-tentativas-ip=2"})
    @DirtiesContext
    class VindoDoProxy {

        @LocalServerPort
        private int porta;

        @Test
        void cadastroForjadoNaoEscapaDoLimite() throws Exception {
            // O visitante põe IPs falsos no início; o proxy acrescenta o verdadeiro no fim.
            assertEquals(200, cadastrar(porta, "6.6.6.1, 203.0.113.1"));
            assertEquals(200, cadastrar(porta, "6.6.6.2, 203.0.113.1"));
            assertEquals(429, cadastrar(porta, "6.6.6.3, 203.0.113.1"));
            // Outro visitante de verdade continua com o seu próprio limite.
            assertEquals(200, cadastrar(porta, "203.0.113.2"));
        }

        @Test
        void loginForjadoNaoEscapaDoLimite() throws Exception {
            assertEquals(401, logar(porta, "203.0.113.11"));
            assertEquals(401, logar(porta, "203.0.113.11"));
            assertEquals(429, logar(porta, "203.0.113.11"));
            assertEquals(401, logar(porta, "203.0.113.12"));
            assertEquals(429, logar(porta, "6.6.6.6, 203.0.113.11"));
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
            properties = {"app.rate-limit.login.max-tentativas-ip=2",
                    "app.rate-limit.cadastro.max-tentativas-ip=2",
                    "server.tomcat.remoteip.internal-proxies=nenhum"})
    @DirtiesContext
    class VindoDeFora {

        @LocalServerPort
        private int porta;

        @Test
        void cabecalhoEIgnoradoNoCadastro() throws Exception {
            assertEquals(200, cadastrar(porta, "198.51.100.1"));
            assertEquals(200, cadastrar(porta, "198.51.100.2"));
            assertEquals(429, cadastrar(porta, "198.51.100.3"));
        }

        @Test
        void cabecalhoEIgnoradoNoLogin() throws Exception {
            assertEquals(401, logar(porta, "198.51.100.1"));
            assertEquals(401, logar(porta, "198.51.100.2"));
            assertEquals(429, logar(porta, "198.51.100.3"));
        }
    }
}
