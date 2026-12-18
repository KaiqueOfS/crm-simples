package com.kaique.crm_simples.dto;

/** Senha atual, enviada para confirmar a exclusão da conta. */
public class ExcluirContaRequest {

    private String senha;

    public String getSenha() { return senha; }

    public void setSenha(String senha) { this.senha = senha; }
}
