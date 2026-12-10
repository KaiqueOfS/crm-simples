package com.kaique.crm_simples.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kaique.crm_simples.config.DemoSeeder;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Com o perfil "demo" o cadastro, a alteração de perfil/senha e a exclusão da conta
 * ficam bloqueados (a conta demo é compartilhada); sem ele nada muda.
 */
class ModoDemoTest {

    private static final String CADASTRO = """
            {"nome": "Pessoa Nova", "email": "nova@teste.local", "senha": "senha1234", "confirmarSenha": "senha1234", "aceitouTermos": true}
            """;

    @Nested
    @SpringBootTest
    @AutoConfigureMockMvc
    @ActiveProfiles("demo")
    class ComPerfilDemo {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @Test
        void cadastroPublicoEBloqueadoComForbidden() throws Exception {
            mockMvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON).content(CADASTRO))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.erro").value("O cadastro de contas não está disponível na demonstração pública."));
        }

        @Test
        void contaDemoConsegueEntrar() throws Exception {
            login().andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
        }

        @Test
        void contaDemoNaoPodeTrocarSenha() throws Exception {
            String token = token();
            mockMvc.perform(put("/api/usuarios/perfil")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"nome": "Usuário Demonstração", "novaSenha": "outra1234", "confirmarSenha": "outra1234"}
                                    """))
                    .andExpect(status().isForbidden());

            // A senha original continua valendo.
            login().andExpect(status().isOk());
        }

        @Test
        void contaDemoNaoPodeAlterarONome() throws Exception {
            mockMvc.perform(put("/api/usuarios/perfil")
                            .header("Authorization", "Bearer " + token())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"nome\": \"Outro Nome\"}"))
                    .andExpect(status().isForbidden());
        }

        @Test
        void contaDemoNaoPodeSerExcluida() throws Exception {
            // Um login só: o limite de tentativas vale também para os que dão certo.
            String token = token();
            mockMvc.perform(delete("/api/usuarios/conta")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"senha\": \"%s\"}".formatted(DemoSeeder.SENHA)))
                    .andExpect(status().isForbidden());

            // A conta continua lá.
            mockMvc.perform(get("/api/usuarios/perfil").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
        }

        @Test
        void contaDemoNaoEsbarraNoLimitePorEmail() throws Exception {
            for (int i = 1; i <= 12; i++) {
                logarDe("10.20.0." + i, DemoSeeder.EMAIL, DemoSeeder.SENHA).andExpect(status().isOk());
            }
        }

        @Test
        void outrosEmailsContinuamComOLimiteNormal() throws Exception {
            for (int i = 1; i <= 5; i++) {
                logarDe("10.30.0." + i, "outra@teste.local", "x").andExpect(status().isUnauthorized());
            }
            logarDe("10.30.0.9", "outra@teste.local", "x").andExpect(status().isTooManyRequests());
        }

        private org.springframework.test.web.servlet.ResultActions logarDe(String ip, String email, String senha) throws Exception {
            return mockMvc.perform(post("/api/auth/login")
                    .with(r -> {
                        r.setRemoteAddr(ip);
                        return r;
                    })
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\": \"%s\", \"senha\": \"%s\"}".formatted(email, senha)));
        }

        @Test
        void configPublicaInformaModoDemoECredenciais() throws Exception {
            mockMvc.perform(get("/api/config-publica"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.demo").value(true))
                    .andExpect(jsonPath("$.demoEmail").value(DemoSeeder.EMAIL))
                    .andExpect(jsonPath("$.demoSenha").value(DemoSeeder.SENHA));
        }

        private org.springframework.test.web.servlet.ResultActions login() throws Exception {
            return mockMvc.perform(post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\": \"%s\", \"senha\": \"%s\"}".formatted(DemoSeeder.EMAIL, DemoSeeder.SENHA)));
        }

        private String token() throws Exception {
            MvcResult result = login().andExpect(status().isOk()).andReturn();
            return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
        }
    }

    @Nested
    @SpringBootTest
    @AutoConfigureMockMvc
    class SemPerfilDemo {

        @Autowired
        private MockMvc mockMvc;

        @Test
        void cadastroContinuaFuncionando() throws Exception {
            mockMvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON).content(CADASTRO))
                    .andExpect(status().isOk());
        }

        @Test
        void configPublicaNaoExpoeCredenciais() throws Exception {
            mockMvc.perform(get("/api/config-publica"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.demo").value(false))
                    .andExpect(jsonPath("$.demoEmail").doesNotExist())
                    .andExpect(jsonPath("$.demoSenha").doesNotExist());
        }
    }
}
