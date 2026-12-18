package com.kaique.crm_simples.config;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Configuração de segurança da aplicação.
 *
 * Todas as rotas de API vivem sob /api/**. Tudo que não é /api/** é
 * o front-end React (arquivos estáticos ou rotas do React Router que
 * caem no fallback do SpaFallbackController) e fica liberado, porque
 * o próprio HTML da tela precisa carregar sem token — quem exige
 * token são as chamadas fetch() para /api/**, feitas pelo JavaScript
 * com o header Authorization.
 */
@Configuration
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
                // Desativa CSRF — não precisamos porque usamos JWT,
                // não cookies de sessão
                .cors(cors -> {})
                .csrf(csrf -> csrf.disable())

                // Cabeçalhos de segurança (requisito 4): o front-end é servido por
                // este mesmo backend, então a política vale para a página inteira.
                // 'unsafe-inline' só em estilos (a UI usa style="" em componentes);
                // scripts só do próprio domínio.
                .headers(headers -> headers
                        .contentSecurityPolicy(csp -> csp.policyDirectives(
                                "default-src 'self'; script-src 'self'; "
                                        + "style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
                                        + "font-src 'self' data:; connect-src 'self'; object-src 'none'; "
                                        + "base-uri 'self'; form-action 'self'; frame-ancestors 'none'"))
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(ref -> ref.policy(
                                org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter
                                        .ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .httpStrictTransportSecurity(hsts -> hsts
                                .includeSubDomains(true).maxAgeInSeconds(31536000))
                        .permissionsPolicyHeader(pp -> pp.policy(
                                "camera=(), microphone=(), geolocation=()")))

                // Define que a aplicação não guarda sessão no servidor.
                // Cada requisição precisa enviar o token JWT.
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS))

                .authorizeHttpRequests(auth -> auth

                        // Health check de produção — precisa responder sem token para
                        // load balancer/orquestrador conseguir checar a aplicação. Só
                        // "health" é exposto (ver application.properties), sem detalhe
                        // de infraestrutura interna.
                        .requestMatchers("/actuator/health").permitAll()

                        // Health check próprio da API (corpo JSON customizado,
                        // ver HealthController) — também público, sem token.
                        .requestMatchers("/api/health").permitAll()

                        // Configuração pública (flag de demonstração) lida pelo
                        // frontend antes do login.
                        .requestMatchers("/api/config-publica").permitAll()

                        // Rotas públicas de autenticação
                        .requestMatchers("/api/auth/**").permitAll()

                        // Apenas o cadastro de usuário é público
                        .requestMatchers(HttpMethod.POST, "/api/usuarios").permitAll()

                        // Qualquer outra rota de API exige token
                        .requestMatchers("/api/**").authenticated()

                        // Tudo que não é /api/** é o front-end (HTML/JS/CSS
                        // servidos como estático, ou rota do React Router
                        // que cai no fallback do SpaFallbackController)
                        .anyRequest().permitAll())

                // Sem isso, requisição sem token (ou com token inválido) ou
                // acesso negado devolvia a Whitelabel Error Page do Spring
                // Boot (HTML) em vez de JSON — inconsistente com o resto da
                // API, que sempre responde JSON.
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint((request, response, authException) ->
                                escreverErroJson(response, HttpServletResponse.SC_UNAUTHORIZED, "Não autenticado."))
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                escreverErroJson(response, HttpServletResponse.SC_FORBIDDEN, "Acesso negado.")))

                // Registra o filtro JWT antes do filtro padrão do Spring Security
                // Isso garante que o token seja validado em toda requisição
                .addFilterBefore(
                        jwtFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    private void escreverErroJson(HttpServletResponse response, int status, String mensagem) throws java.io.IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"erro\":\"" + mensagem + "\"}");
    }
}