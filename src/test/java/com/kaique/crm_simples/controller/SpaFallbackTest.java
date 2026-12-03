package com.kaique.crm_simples.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Garante que rotas do React Router (F5 ou link direto em /agenda, /auth...)
 * recebem o index.html em vez de um 404 JSON, sem mascarar 404 reais.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SpaFallbackTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void rotaDaSpaEncaminhaParaIndexHtml() throws Exception {
        mockMvc.perform(get("/agenda"))
                .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void rotaAninhadaDaSpaEncaminhaParaIndexHtml() throws Exception {
        mockMvc.perform(get("/clientes/42/editar"))
                .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void arquivoEstaticoInexistenteContinuaRetornando404Json() throws Exception {
        mockMvc.perform(get("/assets/nao-existe.js"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").value("Recurso não encontrado."));
    }

    @Test
    void faviconInexistenteContinuaRetornando404Json() throws Exception {
        mockMvc.perform(get("/favicon.ico"))
                .andExpect(status().isNotFound());
    }

    @Test
    void rotaDeApiInexistenteNaoEncaminhaParaASpa() throws Exception {
        // Sem token a segurança responde 401 antes de qualquer fallback.
        mockMvc.perform(get("/api/rota-que-nao-existe"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void metodoDiferenteDeGetNaoEncaminhaParaASpa() throws Exception {
        mockMvc.perform(post("/agenda"))
                .andExpect(result -> {
                    if ("/index.html".equals(result.getResponse().getForwardedUrl())) {
                        throw new AssertionError("POST não deveria cair no fallback da SPA");
                    }
                });
    }
}
