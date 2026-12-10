package com.kaique.crm_simples.util;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Normalização de texto para buscas: sem acentos, sem diferença de
 * maiúsculas/minúsculas e telefone só com dígitos. Feita em Java (e não no
 * SQL) para dar o mesmo resultado no H2 do modo demo e no banco de
 * produção, sem depender de collation, extensão ou migração.
 */
public final class TextoBusca {

    private TextoBusca() {
    }

    /** "Fábio  Amostra" → "fabio  amostra" (sem acentos, minúsculas). */
    public static String normalizar(String texto) {
        if (texto == null) return "";
        String semAcento = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return semAcento.toLowerCase(Locale.ROOT);
    }

    /** "(11) 90000-0006" → "11900000006". */
    public static String somenteDigitos(String texto) {
        if (texto == null) return "";
        return texto.replaceAll("\\D+", "");
    }
}
