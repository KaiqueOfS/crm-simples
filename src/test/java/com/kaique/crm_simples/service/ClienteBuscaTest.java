package com.kaique.crm_simples.service;

import com.kaique.crm_simples.dto.ClienteResponse;
import com.kaique.crm_simples.dto.PaginaResponse;
import com.kaique.crm_simples.model.Cliente;
import com.kaique.crm_simples.model.Usuario;
import com.kaique.crm_simples.repository.ClienteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;

/** Busca de clientes sem acento, sem maiúsculas e por telefone com ou sem formatação. */
@ExtendWith(MockitoExtension.class)
class ClienteBuscaTest {

    @Mock
    private ClienteRepository repository;

    @Mock
    private UsuarioAutenticadoService usuarioAutenticadoService;

    private ClienteService service;

    @BeforeEach
    void setUp() {
        service = new ClienteService(repository, usuarioAutenticadoService);
        when(usuarioAutenticadoService.obterUsuarioLogado()).thenReturn(new Usuario());
        when(repository.listarPorUsuarioEStatus(any(), isNull())).thenReturn(List.of(
                cliente(1, "Fábio Amostra", "(11) 90000-0006", "fabio@exemplo.com"),
                cliente(2, "Ana Exemplo", "(11) 90000-0001", null),
                cliente(3, "Élisa Modelo", "(21) 98888-7777", "elisa@exemplo.com"),
                cliente(4, "João Conceição", null, null)));
    }

    private List<String> nomes(String termo) {
        PaginaResponse<ClienteResponse> r = service.listarTodos(0, 50, termo, null);
        return r.conteudo().stream().map(ClienteResponse::nome).toList();
    }

    @Test
    void acheComAcentoSemDigitarAcento() {
        assertEquals(List.of("Fábio Amostra"), nomes("fabio"));
        assertEquals(List.of("Élisa Modelo"), nomes("elisa"));
        assertEquals(List.of("João Conceição"), nomes("joao conceicao"));
    }

    @Test
    void ignoraMaiusculasEDigitandoComAcento() {
        assertEquals(List.of("Fábio Amostra"), nomes("FABIO"));
        assertEquals(List.of("Fábio Amostra"), nomes("fÁbio"));
    }

    @Test
    void achaTelefoneComESemFormatacao() {
        assertEquals(List.of("Fábio Amostra"), nomes("900000006"));
        assertEquals(List.of("Fábio Amostra"), nomes("(11) 90000-0006"));
        assertEquals(List.of("Fábio Amostra"), nomes("11900000006"));
        assertEquals(List.of("Fábio Amostra"), nomes("90000-0006"));
    }

    @Test
    void clienteSemTelefoneOuEmailNaoQuebra() {
        assertEquals(List.of("João Conceição"), nomes("conceicao"));
    }

    @Test
    void semResultadoDevolveListaVaziaComTotalZero() {
        PaginaResponse<ClienteResponse> r = service.listarTodos(0, 50, "zzz", null);
        assertEquals(0, r.totalElementos());
        assertEquals(List.of(), r.conteudo());
    }

    @Test
    void paginaOResultadoEMantemOTotal() {
        List<Cliente> muitos = new ArrayList<>();
        for (int i = 0; i < 5; i++) muitos.add(cliente(10 + i, "Maria Souza " + i, "(11) 90000-000" + i, null));
        when(repository.listarPorUsuarioEStatus(any(), isNull())).thenReturn(muitos);

        PaginaResponse<ClienteResponse> pagina1 = service.listarTodos(1, 2, "maria", null);
        assertEquals(5, pagina1.totalElementos());
        assertEquals(3, pagina1.totalPaginas());
        assertEquals(List.of("Maria Souza 2", "Maria Souza 3"),
                pagina1.conteudo().stream().map(ClienteResponse::nome).toList());
    }

    private static Cliente cliente(long id, String nome, String telefone, String email) {
        Cliente c = new Cliente();
        ReflectionTestUtils.setField(c, "id", id);
        ReflectionTestUtils.setField(c, "nome", nome);
        ReflectionTestUtils.setField(c, "telefone", telefone);
        ReflectionTestUtils.setField(c, "email", email);
        return c;
    }
}
