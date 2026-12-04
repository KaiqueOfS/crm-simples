package com.kaique.crm_simples.controller;

import com.kaique.crm_simples.config.DemoSeeder;
import com.kaique.crm_simples.config.ModoDemo;
import com.kaique.crm_simples.dto.ConfigPublicaResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Configuração pública da aplicação (rota sem token, ver SecurityConfig).
 * Permite ao frontend saber se está na demonstração pública para esconder o
 * cadastro e oferecer o acesso à conta demo.
 */
@RestController
@RequestMapping("/api/config-publica")
public class ConfigPublicaController {

    private final ModoDemo modoDemo;

    public ConfigPublicaController(ModoDemo modoDemo) {
        this.modoDemo = modoDemo;
    }

    @GetMapping
    public ConfigPublicaResponse config() {
        return modoDemo.ativo()
                ? ConfigPublicaResponse.demo(DemoSeeder.EMAIL, DemoSeeder.SENHA)
                : ConfigPublicaResponse.normal();
    }
}
