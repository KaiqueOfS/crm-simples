import { useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { clearToken, configPublicaApi, type Usuario, usuariosApi } from "@/lib/api";
import { ESTILOS_RELOGIO } from "@/lib/estiloRelogio";
import { CORES, definirPreferencias, MENSAGEM_PADRAO, usePreferencias, type Preferencias } from "@/lib/preferencias";
import { bloquearTeclaInvalidaNome, filtrarNome } from "@/lib/utils";
import { iniciais } from "@/lib/meuDia";
import { Button } from "@/components/ui/button";

// Mesma regra do backend (AtualizarPerfilRequest/CadastroUsuarioRequest):
// mínimo de 8 caracteres, com pelo menos 1 letra e 1 número.
const SENHA_VALIDA = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

/** Grupo de opções (uma só escolha): rádios de verdade, então o teclado funciona de graça. */
function Chips<V extends string | number>({
  legenda,
  nome,
  valor,
  opcoes,
  aoEscolher,
}: {
  legenda: string;
  nome: string;
  valor: V;
  opcoes: { valor: V; rotulo: string }[];
  aoEscolher: (v: V) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby={`lb-${nome}`}>
      <span id={`lb-${nome}`} className="o-lb">{legenda}</span>
      <div className="o-chips">
        {opcoes.map((o) => (
          <label key={String(o.valor)} className="o-chip">
            <input type="radio" name={nome} checked={valor === o.valor} onChange={() => aoEscolher(o.valor)} />
            {o.rotulo}
          </label>
        ))}
      </div>
    </div>
  );
}

function Interruptor({ rotulo, detalhe, ligado, aoMudar }: { rotulo: string; detalhe: string; ligado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <button type="button" className="o-linha" role="switch" aria-checked={ligado} onClick={() => aoMudar(!ligado)}>
      <span>
        {rotulo}
        <em>{detalhe}</em>
      </span>
      <span className="o-sw" aria-hidden="true" />
    </button>
  );
}

/**
 * Ajustes (/perfil). As preferências ficam neste aparelho (localStorage) e
 * valem também na demonstração; nome e senha vão para a API, como antes.
 */
export default function Perfil() {
  const navigate = useNavigate();
  const prefs = usePreferencias();
  const idMensagem = useId();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [nome, setNome] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [contaAberta, setContaAberta] = useState(false);
  // Na demonstração pública a conta é compartilhada: perfil e senha ficam somente leitura.
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    void carregarPerfil();
    configPublicaApi.get().then((c) => setDemo(c.demo)).catch(() => setDemo(false));
  }, []);

  async function carregarPerfil() {
    setCarregando(true);
    setErro(null);
    try {
      const perfil = await usuariosApi.perfil();
      setUsuario(perfil);
      setNome(perfil.nome);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível carregar o perfil.");
    } finally {
      setCarregando(false);
    }
  }

  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [senhaExclusao, setSenhaExclusao] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  async function baixarMeusDados() {
    try {
      const dados = await usuariosApi.meusDados();
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "meus-dados-orbis.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível baixar seus dados.");
    }
  }

  async function excluirConta() {
    setExcluindo(true);
    try {
      await usuariosApi.excluirConta(senhaExclusao);
      clearToken();
      toast.success("Sua conta e seus dados foram excluídos.");
      navigate("/", { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível excluir a conta.");
    } finally {
      setExcluindo(false);
    }
  }

  async function salvar(evento: React.FormEvent) {
    evento.preventDefault();

    if (novaSenha && !SENHA_VALIDA.test(novaSenha)) {
      toast.error("A nova senha deve ter no mínimo 8 caracteres, incluindo letras e números.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      toast.error("A confirmação de senha não confere.");
      return;
    }

    setSalvando(true);
    try {
      const atualizado = await usuariosApi.atualizarPerfil({ nome, novaSenha, confirmarSenha });
      setUsuario(atualizado);
      setNovaSenha("");
      setConfirmarSenha("");
      toast.success("Perfil atualizado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar perfil");
    } finally {
      setSalvando(false);
    }
  }

  function sair() {
    clearToken();
    navigate("/auth", { replace: true });
  }

  const escolher = <K extends keyof Preferencias>(k: K) => (v: Preferencias[K]) => definirPreferencias({ [k]: v } as Partial<Preferencias>);
  const iniciaisUsuario = iniciais(usuario?.nome ?? nome);

  return (
    <div className="o-pg">
      <div className="o-eu o-sobe" style={{ "--d": "0.04s" } as React.CSSProperties}>
        <span className="o-ini o-eu-ini">{iniciaisUsuario || "·"}</span>
        <div className="min-w-0">
          <h1 className="o-d o-eu-nome">{usuario?.nome ?? (carregando ? "Carregando…" : "Ajustes")}</h1>
          <div className="o-sub break-all">{usuario?.email ?? ""}</div>
        </div>
      </div>

      {erro && (
        <div className="o-grp text-center" role="alert">
          <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-orbis-red/70" strokeWidth={1.5} />
          <p className="text-sm font-semibold">Não foi possível carregar o perfil</p>
          <p className="mt-1 break-words text-xs text-muted-foreground">{erro}</p>
          <Button variant="outline" size="sm" className="mt-4 min-h-11" onClick={() => void carregarPerfil()}>
            Tentar novamente
          </Button>
        </div>
      )}

      <section className="o-grp o-sobe" style={{ "--d": "0.1s" } as React.CSSProperties} aria-labelledby="aj-aparencia">
        <h2 id="aj-aparencia" className="o-d">Aparência</h2>
        <Chips
          legenda="Tema"
          nome="tema"
          valor={prefs.tema}
          aoEscolher={escolher("tema")}
          opcoes={[
            { valor: "claro", rotulo: "Claro" },
            { valor: "escuro", rotulo: "Escuro" },
            { valor: "auto", rotulo: "Automático" },
          ]}
        />
        <div role="radiogroup" aria-labelledby="lb-cor">
          <span id="lb-cor" className="o-lb">Sua cor</span>
          <div className="o-cores">
            {CORES.map((c) => (
              <label key={c.valor} className="o-cor" style={{ "--k": c.valor } as React.CSSProperties} title={c.nome}>
                <input type="radio" name="cor" aria-label={c.nome} checked={prefs.cor === c.valor} onChange={() => definirPreferencias({ cor: c.valor })} />
              </label>
            ))}
          </div>
        </div>
        <Chips
          legenda="Tamanho do texto"
          nome="texto"
          valor={prefs.texto}
          aoEscolher={escolher("texto")}
          opcoes={[
            { valor: 1, rotulo: "Normal" },
            { valor: 1.1, rotulo: "Grande" },
          ]}
        />
      </section>

      <section className="o-grp o-sobe" style={{ "--d": "0.16s" } as React.CSSProperties} aria-labelledby="aj-meudia">
        <h2 id="aj-meudia" className="o-d">Meu Dia</h2>
        <Chips
          legenda="Estilo do relógio"
          nome="relogio"
          valor={prefs.estiloRelogio}
          aoEscolher={escolher("estiloRelogio")}
          opcoes={ESTILOS_RELOGIO.map((e) => ({ valor: e.valor, rotulo: e.nome }))}
        />
        <Interruptor rotulo="Contar os segundos" detalhe="Desligue para um relógio mais calmo" ligado={prefs.segundos} aoMudar={escolher("segundos")} />
        <Interruptor rotulo="Animações" detalhe="Cartas, órbita e transições" ligado={prefs.animacoes} aoMudar={escolher("animacoes")} />
        <Chips
          legenda="Abrir o app em"
          nome="inicio"
          valor={prefs.inicio}
          aoEscolher={escolher("inicio")}
          opcoes={[
            { valor: "/hoje", rotulo: "Meu Dia" },
            { valor: "/clientes", rotulo: "Clientes" },
            { valor: "/agenda", rotulo: "Agenda" },
          ]}
        />
      </section>

      <section className="o-grp o-sobe" style={{ "--d": "0.22s" } as React.CSSProperties} aria-labelledby="aj-whats">
        <h2 id="aj-whats" className="o-d">Mensagem do WhatsApp</h2>
        <label className="o-fl" htmlFor={idMensagem}>
          <span>Use {"{nome}"} para o nome do cliente</span>
        </label>
        <textarea
          id={idMensagem}
          className="o-campo"
          rows={3}
          maxLength={500}
          value={prefs.mensagem}
          onChange={(e) => definirPreferencias({ mensagem: e.target.value })}
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="o-sub text-xs">Prévia, com o nome “Maria”</span>
          {prefs.mensagem !== MENSAGEM_PADRAO && (
            <button type="button" className="o-link" onClick={() => definirPreferencias({ mensagem: MENSAGEM_PADRAO })}>
              Usar a mensagem original
            </button>
          )}
        </div>
        <div className="o-balao mt-2" aria-live="polite">
          {prefs.mensagem.split("{nome}").join("Maria").trim() || "Sem mensagem: o WhatsApp abre a conversa em branco."}
        </div>
      </section>

      <section className="o-grp o-sobe" style={{ "--d": "0.28s" } as React.CSSProperties} aria-labelledby="aj-conta">
        <h2 id="aj-conta" className="o-d">Conta</h2>
        <button type="button" className="o-linha" aria-expanded={contaAberta} aria-controls="aj-conta-form" onClick={() => setContaAberta((v) => !v)}>
          <span>
            Nome e senha
            <em>Alterar seus dados</em>
          </span>
          <span aria-hidden="true">{contaAberta ? "−" : "＋"}</span>
        </button>
        {contaAberta && (
          <div id="aj-conta-form" className="py-3">
            {carregando ? (
              <p className="o-sub">Carregando perfil…</p>
            ) : usuario ? (
              <form onSubmit={salvar}>
                <label className="o-fl">
                  <span>Nome</span>
                  <input
                    className="o-campo"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    disabled={demo}
                    value={nome}
                    onChange={(e) => setNome(filtrarNome(e.target.value))}
                    onKeyDown={bloquearTeclaInvalidaNome}
                  />
                </label>
                <label className="o-fl">
                  <span>E-mail</span>
                  <input className="o-campo" type="email" disabled autoComplete="email" value={usuario.email} />
                </label>
                {demo ? (
                  <p className="o-nota">Demonstração pública: a conta é compartilhada, então nome e senha não podem ser alterados.</p>
                ) : (
                  <>
                    <label className="o-fl">
                      <span>Nova senha</span>
                      <input className="o-campo" type="password" minLength={8} autoComplete="new-password" placeholder="Opcional" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
                    </label>
                    <label className="o-fl">
                      <span>Confirmar nova senha</span>
                      <input className="o-campo" type="password" minLength={8} autoComplete="new-password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} />
                    </label>
                  </>
                )}
                <button type="submit" className="o-btn o-azul" disabled={salvando || demo}>
                  {salvando ? "Salvando…" : "Salvar"}
                </button>
              </form>
            ) : null}
          </div>
        )}
        <button type="button" className="o-linha" onClick={sair}>
          <span>Sair da conta</span>
          <span aria-hidden="true">›</span>
        </button>
      </section>

      <section className="o-grp o-sobe" style={{ "--d": "0.34s" } as React.CSSProperties} aria-labelledby="aj-privacidade">
        <h2 id="aj-privacidade" className="o-d">Privacidade e seus dados</h2>
        <p className="o-sub py-2">
          Você pode baixar uma cópia de tudo que está na sua conta ou excluí-la de vez. Veja também o{" "}
          <Link to="/privacidade" className="o-link">Aviso de Privacidade</Link> e os{" "}
          <Link to="/termos" className="o-link">Termos de Uso</Link>.
        </p>
        <button type="button" className="o-linha" onClick={() => void baixarMeusDados()}>
          <span>
            Baixar meus dados
            <em>Arquivo JSON com tudo da sua conta</em>
          </span>
          <span aria-hidden="true">›</span>
        </button>
        {!confirmandoExclusao ? (
          <button type="button" className="o-linha" onClick={() => setConfirmandoExclusao(true)}>
            <span>
              Excluir minha conta
              <em>Apaga a conta, os clientes e os agendamentos</em>
            </span>
            <span aria-hidden="true">›</span>
          </button>
        ) : (
          <div className="py-3">
            <p className="o-nota">
              Isso apaga sua conta, seus clientes e seus agendamentos. <strong>Não dá para desfazer.</strong> Digite sua senha para confirmar.
            </p>
            <label className="o-fl">
              <span>Senha atual</span>
              <input
                className="o-campo"
                type="password"
                autoComplete="current-password"
                value={senhaExclusao}
                onChange={(e) => setSenhaExclusao(e.target.value)}
              />
            </label>
            <div className="mt-2 flex gap-2">
              <button type="button" className="o-btn o-azul" disabled={excluindo || !senhaExclusao} onClick={() => void excluirConta()}>
                {excluindo ? "Excluindo…" : "Excluir definitivamente"}
              </button>
              <button type="button" className="o-btn" onClick={() => { setConfirmandoExclusao(false); setSenhaExclusao(""); }}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
