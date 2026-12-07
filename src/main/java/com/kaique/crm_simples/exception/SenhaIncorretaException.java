package com.kaique.crm_simples.exception;

/** Senha informada para confirmar uma ação sensível (ex.: excluir a conta) não confere. */
public class SenhaIncorretaException extends RuntimeException {
    public SenhaIncorretaException() {
        super("Senha incorreta.");
    }
}
