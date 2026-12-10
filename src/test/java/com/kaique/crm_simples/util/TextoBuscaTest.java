package com.kaique.crm_simples.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class TextoBuscaTest {

    @Test
    void removeAcentosEIgnoraMaiusculas() {
        assertEquals("fabio amostra", TextoBusca.normalizar("Fábio Amostra"));
        assertEquals("joao conceicao", TextoBusca.normalizar("JOÃO Conceição"));
        assertEquals("", TextoBusca.normalizar(null));
    }

    @Test
    void telefoneFicaSoComDigitos() {
        assertEquals("11900000006", TextoBusca.somenteDigitos("(11) 90000-0006"));
        assertEquals("", TextoBusca.somenteDigitos(null));
    }
}
