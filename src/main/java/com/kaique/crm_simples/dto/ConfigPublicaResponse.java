package com.kaique.crm_simples.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Configuração pública (sem autenticação) lida pelo frontend antes do login.
 * Fora do modo demo só "demo=false" é enviado; as credenciais da conta demo
 * existem apenas quando o perfil demo está ativo.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ConfigPublicaResponse(boolean demo, String demoEmail, String demoSenha) {

    public static ConfigPublicaResponse normal() {
        return new ConfigPublicaResponse(false, null, null);
    }

    public static ConfigPublicaResponse demo(String email, String senha) {
        return new ConfigPublicaResponse(true, email, senha);
    }
}
