package com.kaique.crm_simples.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Prova, de ponta a ponta (banco H2 + Flyway reais), três garantias de
 * segurança/LGPD: um usuário nunca enxerga dados de outro, o cadastro exige
 * aceite dos termos, e o titular consegue exportar e excluir a própria conta.
 */
@SpringBootTest(properties = {
        "app.rate-limit.cadastro.max-tentativas-ip=100",
        "app.rate-limit.login.max-tentativas-ip=1000",
        "app.rate-limit.login.max-tentativas-email=1000"
})
@AutoConfigureMockMvc
class IsolamentoELgpdTest {

    private static final String SENHA = "Senha1234";

    @Autowired
    private MockMvc mvc;

    private final ObjectMapper json = new ObjectMapper();

    private void cadastrar(String email, boolean aceitou) throws Exception {
        String corpo = """
                {"nome":"Maria Silva","email":"%s","senha":"%s","confirmarSenha":"%s","aceitouTermos":%s}
                """.formatted(email, SENHA, SENHA, aceitou);
        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().is(aceitou ? 200 : 422));
    }

    private String logar(String email) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, SENHA)))
                .andExpect(status().isOk()).andReturn();
        return json.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void cadastroSemAceiteDosTermosEhRecusado() throws Exception {
        cadastrar("sem.aceite@teste.com", false);
    }

    @Test
    void usuarioNaoAcessaDadosDeOutroUsuario() throws Exception {
        cadastrar("ana@teste.com", true);
        cadastrar("beto@teste.com", true);
        String tokenAna = logar("ana@teste.com");
        String tokenBeto = logar("beto@teste.com");

        MvcResult criado = mvc.perform(post("/api/clientes")
                        .header("Authorization", "Bearer " + tokenAna)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Cliente Secreta\",\"telefone\":\"11999998888\"}"))
                .andExpect(status().is2xxSuccessful()).andReturn();
        long id = json.readTree(criado.getResponse().getContentAsString()).get("id").asLong();

        // Beto não consegue ler, alterar nem apagar o cliente da Ana.
        mvc.perform(get("/api/clientes/" + id).header("Authorization", "Bearer " + tokenBeto))
                .andExpect(status().is4xxClientError());
        mvc.perform(delete("/api/clientes/" + id).header("Authorization", "Bearer " + tokenBeto))
                .andExpect(status().is4xxClientError());

        // A listagem do Beto não contém nada da Ana.
        String lista = mvc.perform(get("/api/clientes").header("Authorization", "Bearer " + tokenBeto))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(lista.contains("Cliente Secreta"));

        // A exportação do Beto também não.
        String export = mvc.perform(get("/api/usuarios/meus-dados").header("Authorization", "Bearer " + tokenBeto))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(export.contains("Cliente Secreta"));

        // A Ana continua vendo o dela.
        mvc.perform(get("/api/clientes/" + id).header("Authorization", "Bearer " + tokenAna))
                .andExpect(status().isOk());
    }

    @Test
    void rotasDeApiExigemToken() throws Exception {
        mvc.perform(get("/api/clientes")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/usuarios/meus-dados")).andExpect(status().isUnauthorized());
    }

    @Test
    void exportaEExcluiAContaDoTitular() throws Exception {
        cadastrar("carla@teste.com", true);
        String token = logar("carla@teste.com");
        mvc.perform(post("/api/clientes").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Cliente Da Carla\",\"telefone\":\"11988887777\"}"))
                .andExpect(status().is2xxSuccessful());

        String export = mvc.perform(get("/api/usuarios/meus-dados").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode dados = json.readTree(export);
        assertEquals("carla@teste.com", dados.get("usuario").get("email").asText());
        assertTrue(export.contains("Cliente Da Carla"));
        assertFalse(export.toLowerCase().contains("\"senha\""), "a exportação nunca pode conter a senha");

        // Senha errada não exclui.
        mvc.perform(delete("/api/usuarios/conta").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"senha\":\"Errada123\"}"))
                .andExpect(status().isBadRequest());

        // Senha certa exclui, e o login deixa de funcionar.
        mvc.perform(delete("/api/usuarios/conta").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"carla@teste.com\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void respostasTrazemCabecalhosDeSeguranca() throws Exception {
        mvc.perform(get("/api/health"))
                .andExpect(header().exists("Content-Security-Policy"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().exists("Referrer-Policy"));
    }
}
