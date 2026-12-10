package com.kaique.crm_simples.controller;

import com.kaique.crm_simples.config.ModoDemo;
import com.kaique.crm_simples.config.CadastroRateLimiter;
import com.kaique.crm_simples.dto.ExcluirContaRequest;
import com.kaique.crm_simples.exception.MuitasTentativasException;
import com.kaique.crm_simples.model.Usuario;
import com.kaique.crm_simples.service.ContaService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import com.kaique.crm_simples.dto.AtualizarPerfilRequest;
import com.kaique.crm_simples.dto.CadastroUsuarioRequest;
import com.kaique.crm_simples.dto.UsuarioResponse;
import com.kaique.crm_simples.service.UsuarioAutenticadoService;
import com.kaique.crm_simples.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/**
 * Controller responsável pelo gerenciamento de usuários.
 *
 * Expõe endpoints para cadastro de nova conta e
 * atualização do perfil do usuário autenticado.
 */
@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioService service;
    private final UsuarioAutenticadoService usuarioAutenticadoService;
    private final ModoDemo modoDemo;
    private final ContaService contaService;
    private final CadastroRateLimiter cadastroRateLimiter;

    public UsuarioController(
            UsuarioService service,
            UsuarioAutenticadoService usuarioAutenticadoService,
            ContaService contaService,
            CadastroRateLimiter cadastroRateLimiter,
            ModoDemo modoDemo) {
        this.service = service;
        this.usuarioAutenticadoService = usuarioAutenticadoService;
        this.contaService = contaService;
        this.cadastroRateLimiter = cadastroRateLimiter;
        this.modoDemo = modoDemo;
    }

    /**
     * Cadastra um novo usuário no sistema.
     *
     * Rota pública — não precisa de token JWT.
     *
     * @param request dados recebidos na requisição.
     * @return dados públicos do usuário salvo (nunca a senha).
     */
    @PostMapping
    public UsuarioResponse cadastrar(
            @Valid @RequestBody CadastroUsuarioRequest request,
            HttpServletRequest httpRequest) {
        modoDemo.exigirDesligado("O cadastro de contas");
        if (!cadastroRateLimiter.tentativaPermitida(obterIp(httpRequest))) {
            throw new MuitasTentativasException("Muitos cadastros a partir desta conexão. Tente novamente mais tarde.");
        }
        return UsuarioResponse.de(service.cadastrar(request));
    }

    /**
     * Retorna os dados do perfil do usuário autenticado.
     *
     * @return dados do usuário autenticado.
     */
    @GetMapping("/perfil")
    public UsuarioResponse perfil() {
        return UsuarioResponse.de(usuarioAutenticadoService.obterUsuarioLogado());
    }

    /**
     * Atualiza o perfil do usuário autenticado.
     *
     * Permite alterar nome e senha.
     * O e-mail não pode ser alterado pois é o identificador da conta.
     *
     * @param request novos dados do perfil.
     * @return usuário atualizado.
     */
    @PutMapping("/perfil")
    public UsuarioResponse atualizarPerfil(@Valid @RequestBody AtualizarPerfilRequest request) {
        // A conta demo é compartilhada: nome e senha não podem ser alterados.
        modoDemo.exigirDesligado("A alteração do perfil e da senha");

        String email = usuarioAutenticadoService.obterUsuarioLogado().getEmail();
        return UsuarioResponse.de(service.atualizarPerfil(email, request));
    }

    /**
     * Direito de acesso/portabilidade (LGPD): devolve todos os dados do
     * usuário autenticado em JSON, como arquivo para download.
     */
    @GetMapping("/meus-dados")
    public ResponseEntity<Map<String, Object>> meusDados() {
        Usuario usuario = usuarioAutenticadoService.obterUsuarioLogado();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"meus-dados-orbis.json\"")
                .body(contaService.exportarDados(usuario));
    }

    /**
     * Direito de eliminação (LGPD): apaga a conta e todos os dados ligados
     * a ela. Exige a senha atual.
     */
    @DeleteMapping("/conta")
    public ResponseEntity<Void> excluirConta(@RequestBody ExcluirContaRequest request) {
        // Na demonstração a conta é compartilhada: ninguém pode apagá-la.
        modoDemo.exigirDesligado("A exclusão da conta");
        Usuario usuario = usuarioAutenticadoService.obterUsuarioLogado();
        contaService.excluirConta(usuario, request.getSenha());
        return ResponseEntity.noContent().build();
    }

    /** IP do cliente: primeiro valor de X-Forwarded-For (atrás de proxy) ou o da conexão. */
    private String obterIp(HttpServletRequest request) {
        String encaminhado = request.getHeader("X-Forwarded-For");
        if (encaminhado != null && !encaminhado.isBlank()) {
            return encaminhado.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
