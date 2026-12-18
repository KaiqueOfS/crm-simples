import { lerPreferencias } from "@/lib/preferencias";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi, configPublicaApi, getToken, setToken, type ConfigPublica } from "@/lib/api";
import { bloquearTeclaInvalidaNome, filtrarNome } from "@/lib/utils";
import { toast } from "sonner";

type Modo = "login" | "cadastro";

// Mesma regra do backend (CadastroUsuarioRequest): mínimo de 8 caracteres,
// com pelo menos 1 letra e 1 número.
const SENHA_VALIDA = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Mesma regra do backend (UsuarioService.validarNome), na mesma ordem:
// caracteres inválidos → nome incompleto.
const NOME_CARACTERES_VALIDOS = /^[\p{L}\s'-]+$/u;
const NOME_COMPLETO = /^[\p{L}'-]+(?:\s[\p{L}'-]+)+$/u;

type Forca = "fraca" | "média" | "forte";

function forcaSenha(senha: string): Forca | null {
  if (!senha) return null;

  let pontos = 0;
  if (senha.length >= 8) pontos++;
  if (senha.length >= 12) pontos++;
  if (/[a-z]/.test(senha) && /[A-Z]/.test(senha)) pontos++;
  if (/\d/.test(senha)) pontos++;
  if (/[^A-Za-z0-9]/.test(senha)) pontos++;

  if (pontos <= 1) return "fraca";
  if (pontos <= 3) return "média";
  return "forte";
}

function BotaoSenha({ visivel, aoAlternar }: { visivel: boolean; aoAlternar: () => void }) {
  return (
    <button type="button" onClick={aoAlternar} aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}>
      {visivel ? "Ocultar" : "Mostrar"}
    </button>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const location = useLocation();

  // A Landing envia o modo inicial via router state (Link `state={{ modo }}`),
  // sem precisar de query string nem de uma rota nova para cada CTA.
  const modoInicial: Modo = (location.state as { modo?: Modo } | null)?.modo === "cadastro"
    ? "cadastro"
    : "login";

  const [modoEscolhido, setModo] = useState<Modo>(modoInicial);

  // Demonstração pública: o cadastro é fechado (o backend também recusa com 403)
  // e a tela oferece a conta demo. Sem resposta da API, assume modo normal.
  const [config, setConfig] = useState<ConfigPublica | null>(null);
  const demo = config?.demo === true;
  const modo: Modo = demo ? "login" : modoEscolhido;

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);

  const forca = modo === "cadastro" ? forcaSenha(senha) : null;

  useEffect(() => {
    if (getToken()) navigate(lerPreferencias().inicio, { replace: true });
  }, [navigate]);

  useEffect(() => {
    let ativo = true;
    configPublicaApi
      .get()
      .then((c) => {
        if (ativo) setConfig(c);
      })
      .catch(() => {
        // Falha ao ler a config não bloqueia o login: segue como modo normal.
      });
    return () => {
      ativo = false;
    };
  }, []);

  function preencherContaDemo() {
    if (!config?.demoEmail || !config.demoSenha) return;
    setEmail(config.demoEmail);
    setSenha(config.demoSenha);
  }

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setOcupado(true);
    try {
      if (modo === "login") {
        const { token } = await authApi.login(email, senha);
        setToken(token);
        navigate(lerPreferencias().inicio, { replace: true });
      } else {
        // Remove espaços nas extremidades e colapsa espaços duplos —
        // evita nomes como "   Maria   Silva   " indo pro banco.
        const nomeNormalizado = nome.trim().replace(/\s+/g, " ");
        const emailNormalizado = email.trim().toLowerCase();

        if (!nomeNormalizado) {
          toast.error("Informe seu nome.");
          return;
        }

        if (!NOME_CARACTERES_VALIDOS.test(nomeNormalizado)) {
          toast.error("O nome deve conter apenas letras.");
          return;
        }

        if (!NOME_COMPLETO.test(nomeNormalizado)) {
          toast.error("Informe seu nome completo (nome e sobrenome).");
          return;
        }

        if (!SENHA_VALIDA.test(senha)) {
          toast.error("A senha deve ter no mínimo 8 caracteres, incluindo letras e números.");
          return;
        }

        if (senha !== confirmarSenha) {
          toast.error("As senhas não coincidem.");
          return;
        }

        if (!aceitouTermos) {
          toast.error("Para criar a conta, aceite os Termos de Uso e o Aviso de Privacidade.");
          return;
        }

        await authApi.cadastrar(nomeNormalizado, emailNormalizado, senha, confirmarSenha, aceitouTermos);

        // Após cadastrar, autentica automaticamente para não obrigar
        // o usuário a digitar tudo de novo na tela de login.
        const { token } = await authApi.login(emailNormalizado, senha);
        setToken(token);
        toast.success("Conta criada com sucesso!");
        navigate(lerPreferencias().inicio, { replace: true });
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : modo === "login"
            ? "Falha no login"
            : "Não foi possível criar a conta",
      );
    } finally {
      setOcupado(false);
    }
  }

  const tituloForca = forca ? `Senha ${forca}` : "Mínimo de 8, com letras e números";
  const niveis = forca === "forte" ? 3 : forca === "média" ? 2 : forca === "fraca" ? 1 : 0;
  const corForca = forca === "forte" ? "var(--orbis-green)" : forca === "média" ? "var(--orbis-amber)" : "var(--orbis-red)";

  return (
    <div className="o-auth">
      <main className="o-pg o-auth-pg">
        <header className="o-auth-topo">
          <Link to="/" className="o-auth-marca" aria-label="Orbis, página inicial">
            <img src="/logo-orbis.svg" width={32} height={32} alt="" decoding="async" />
            <b>Orbis</b>
          </Link>
        </header>

        <div className="o-sobe" style={{ "--d": "0.05s" } as React.CSSProperties}>
          <h1 className="o-d o-titulo o-titulo-auth">{modo === "login" ? "Bom te ver de novo." : "Vamos começar."}</h1>
          <p className="o-sub">{modo === "login" ? "Entre para ver o seu dia." : "Crie sua conta para organizar o dia."}</p>
        </div>

        {demo && (
          <div className="o-nota o-auth-demo">
            <b>Demonstração pública</b>
            <span>
              Todos os dados são fictícios e apagados quando o servidor reinicia. O cadastro de novas contas está desativado.
            </span>
            <button type="button" className="o-btn o-suave" onClick={preencherContaDemo}>
              Usar a conta de demonstração
            </button>
          </div>
        )}

        <form onSubmit={enviar} className="o-auth-form o-sobe" style={{ "--d": "0.15s" } as React.CSSProperties}>
          {modo === "cadastro" && (
            <label className="o-fl">
              <span>Nome completo</span>
              <input
                id="nome"
                className="o-campo"
                required
                maxLength={100}
                value={nome}
                onChange={(e) => setNome(filtrarNome(e.target.value))}
                onKeyDown={bloquearTeclaInvalidaNome}
                placeholder="Digite seu nome"
                autoComplete="name"
              />
            </label>
          )}

          <label className="o-fl">
            <span>E-mail</span>
            <input
              id="email"
              className="o-campo"
              type="email"
              required
              maxLength={255}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
          </label>

          <label className="o-fl">
            <span>Senha</span>
            <span className="o-pw">
              <input
                id="senha"
                className="o-campo"
                type={mostrarSenha ? "text" : "password"}
                required
                minLength={modo === "cadastro" ? 8 : 6}
                autoComplete={modo === "login" ? "current-password" : "new-password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua senha"
              />
              <BotaoSenha visivel={mostrarSenha} aoAlternar={() => setMostrarSenha((v) => !v)} />
            </span>
          </label>

          {modo === "cadastro" && (
            <>
              <div className="o-str" aria-live="polite">
                {[0, 1, 2].map((i) => (
                  <i key={i} style={{ background: i < niveis ? corForca : undefined }} />
                ))}
                <small>{tituloForca}</small>
              </div>
              <label className="o-fl">
                <span>Confirmar senha</span>
                <span className="o-pw">
                  <input
                    id="confirmar-senha"
                    className="o-campo"
                    type={mostrarConfirmarSenha ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Digite a senha novamente"
                  />
                  <BotaoSenha visivel={mostrarConfirmarSenha} aoAlternar={() => setMostrarConfirmarSenha((v) => !v)} />
                </span>
              </label>
            </>
          )}

          {modo === "login" && !demo && (
            <div className="o-auth-esqueci">
              <button type="button" className="o-link" onClick={() => toast.info("Recuperação de senha ainda não disponível.")}>
                Esqueci minha senha
              </button>
            </div>
          )}

          {modo === "cadastro" && (
            <label className="o-aceite">
              <input
                type="checkbox"
                checked={aceitouTermos}
                onChange={(e) => setAceitouTermos(e.target.checked)}
              />
              <span>
                Li e aceito os{" "}
                <a href="/termos" target="_blank" rel="noopener noreferrer" className="o-link">
                  Termos de Uso
                </a>{" "}
                e o{" "}
                <a href="/privacidade" target="_blank" rel="noopener noreferrer" className="o-link">
                  Aviso de Privacidade
                </a>
                .
              </span>
            </label>
          )}

          <button type="submit" className="o-btn o-azul o-auth-enviar" disabled={ocupado}>
            {ocupado ? "Aguarde…" : modo === "login" ? "Entrar" : "Criar conta"}
          </button>
        </form>

        {!demo && (
          <p className="o-auth-troca">
            {modo === "login" ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
            <button type="button" className="o-link" onClick={() => setModo(modo === "login" ? "cadastro" : "login")}>
              {modo === "login" ? "Criar conta" : "Entrar"}
            </button>
          </p>
        )}
      </main>
    </div>
  );
}
