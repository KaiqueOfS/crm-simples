package com.kaique.crm_simples.service;

import com.kaique.crm_simples.dto.AgendamentoResponse;
import com.kaique.crm_simples.dto.ClienteResponse;
import com.kaique.crm_simples.dto.UsuarioResponse;
import com.kaique.crm_simples.exception.SenhaIncorretaException;
import com.kaique.crm_simples.model.Usuario;
import com.kaique.crm_simples.repository.AgendamentoRepository;
import com.kaique.crm_simples.repository.ClienteRepository;
import com.kaique.crm_simples.repository.ConfiguracaoUsuarioRepository;
import com.kaique.crm_simples.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Direitos do titular (LGPD, art. 18): exportar os próprios dados e
 * excluir a conta com todos os dados vinculados.
 */
@Service
public class ContaService {

    private static final Logger log = LoggerFactory.getLogger(ContaService.class);

    private final ClienteRepository clienteRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final ConfiguracaoUsuarioRepository configuracaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public ContaService(
            ClienteRepository clienteRepository,
            AgendamentoRepository agendamentoRepository,
            ConfiguracaoUsuarioRepository configuracaoRepository,
            UsuarioRepository usuarioRepository,
            BCryptPasswordEncoder passwordEncoder) {
        this.clienteRepository = clienteRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.configuracaoRepository = configuracaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /** Todos os dados do próprio usuário, em JSON. Nunca inclui a senha. */
    @Transactional(readOnly = true)
    public Map<String, Object> exportarDados(Usuario usuario) {
        List<ClienteResponse> clientes = clienteRepository.findByUsuarioOrderByIdAsc(usuario)
                .stream().map(ClienteResponse::de).toList();
        List<AgendamentoResponse> agendamentos = agendamentoRepository
                .findByUsuarioOrderByDataAscHoraAsc(usuario)
                .stream().map(AgendamentoResponse::de).toList();

        Map<String, Object> dados = new LinkedHashMap<>();
        dados.put("geradoEm", LocalDateTime.now().toString());
        dados.put("usuario", UsuarioResponse.de(usuario));
        dados.put("aceiteTermosEm", usuario.getAceiteTermosEm());
        dados.put("versaoTermos", usuario.getVersaoTermos());
        dados.put("clientes", clientes);
        dados.put("agendamentos", agendamentos);
        return dados;
    }

    /** Apaga a conta e tudo que está ligado a ela. Exige a senha atual como confirmação. */
    @Transactional
    public void excluirConta(Usuario usuario, String senha) {
        if (senha == null || senha.isBlank()
                || !passwordEncoder.matches(senha, usuario.getSenha())) {
            throw new SenhaIncorretaException();
        }
        Long id = usuario.getId();
        // Ordem importa: agendamentos apontam para clientes e usuário.
        agendamentoRepository.deleteByUsuario(usuario);
        clienteRepository.deleteByUsuario(usuario);
        configuracaoRepository.deleteByUsuario(usuario);
        usuarioRepository.delete(usuario);
        log.info("Conta excluída a pedido do titular: usuario={}", id);
    }
}
