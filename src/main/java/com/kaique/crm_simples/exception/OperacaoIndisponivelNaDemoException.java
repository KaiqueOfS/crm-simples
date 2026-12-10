package com.kaique.crm_simples.exception;

/**
 * Lançada quando uma operação de conta (cadastro, alteração de perfil ou
 * senha) é pedida com o perfil "demo" ativo. A conta demo é compartilhada
 * por todos os visitantes, então esses recursos ficam desligados.
 */
public class OperacaoIndisponivelNaDemoException extends RuntimeException {

    public OperacaoIndisponivelNaDemoException(String acao) {
        super(acao + " não está disponível na demonstração pública.");
    }
}
