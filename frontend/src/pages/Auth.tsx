import { useEffect, useLayoutEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi, configPublicaApi, getToken, setToken, type ConfigPublica } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OrbisLogo } from "@/components/ui/orbis-logo";
import { aplicarTema, temaEscuroInicial } from "@/lib/tema";
import { bloquearTeclaInvalidaNome, cn, filtrarNome } from "@/lib/utils";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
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
  const [ocupado, setOcupado] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);

  const forca = modo === "cadastro" ? forcaSenha(senha) : null;

  useEffect(() => {
    if (getToken()) navigate("/hoje", { replace: true });
  }, [navigate]);

  // A tela de entrada segue o tema escolhido no app (ou o do sistema), sem
  // gravar nada: só o botão de tema do app grava a preferência.
  useLayoutEffect(() => {
    aplicarTema(temaEscuroInicial(), false);
  }, []);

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
        navigate("/hoje", { replace: true });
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

        await authApi.cadastrar(nomeNormalizado, emailNormalizado, senha, confirmarSenha);

        // Após cadastrar, autentica automaticamente para não obrigar
        // o usuário a digitar tudo de novo na tela de login.
        const { token } = await authApi.login(emailNormalizado, senha);
        setToken(token);
        toast.success("Conta criada com sucesso!");
        navigate("/hoje", { replace: true });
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

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">

      {/* Marca: faixa no topo no celular, coluna inteira no desktop */}
      <aside className="relative overflow-hidden bg-brand-gradient px-6 pb-8 pt-[max(1.75rem,env(safe-area-inset-top))] text-on-brand lg:flex lg:min-h-dvh lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 grid h-[360px] w-[360px] place-items-center lg:-right-32 lg:top-1/2 lg:h-[560px] lg:w-[560px] lg:-translate-y-1/2">
          <span className="orbis-orbita h-full w-full" />
          <span className="orbis-orbita orbis-orbita-2 h-[78%] w-[78%]" />
        </div>

        <OrbisLogo size={36} className="relative text-on-brand" />

        <div className="relative mt-8 lg:mt-0">
          <p className="font-display max-w-[16ch] text-[2rem] font-bold leading-[1.05] tracking-tight text-on-brand sm:text-4xl lg:text-5xl">
            Seu dia, em ordem.
          </p>
          <p className="mt-3 max-w-[34ch] text-base text-on-brand-muted lg:text-lg">
            Clientes, compromissos e pendências em um só lugar, sem complicação.
          </p>
        </div>

        <p className="relative hidden text-sm text-on-brand-muted lg:block">Orbis Soluções Digitais</p>
      </aside>

      <main className="flex items-start justify-center px-5 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 lg:items-center lg:py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground sm:text-[1.75rem]">
            {modo === "login" ? "Entrar na sua conta" : "Criar sua conta"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {modo === "login" ? "Use seu e-mail e sua senha para continuar." : "Preencha os dados abaixo para começar."}
          </p>
        </div>

        {demo && (
          <div className="mb-6 rounded-2xl border border-border bg-secondary p-4 text-center">
            <p className="text-sm font-semibold text-foreground">Demonstração pública</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Todos os dados são fictícios e apagados quando o servidor reinicia. O cadastro de novas contas está desativado.
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-3 h-auto rounded-full px-4 py-2" onClick={preencherContaDemo}>
              Usar a conta de demonstração
            </Button>
          </div>
        )}

        {!demo && (
        <div className="mb-6 grid grid-cols-2 gap-1 rounded-full border border-border bg-secondary p-1">
          <button
            type="button"
            onClick={() => setModo("login")}
            className={cn(
              "rounded-full py-2.5 text-sm font-semibold orbis-transition",
              modo === "login"
                ? "bg-card text-foreground shadow-[var(--shadow-sm)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setModo("cadastro")}
            className={cn(
              "rounded-full py-2.5 text-sm font-semibold orbis-transition",
              modo === "cadastro"
                ? "bg-card text-foreground shadow-[var(--shadow-sm)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Criar conta
          </button>
        </div>
        )}

        <form onSubmit={enviar} className="space-y-4">
          {modo === "cadastro" && (
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome</Label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.75}
                />
                <Input
                  id="nome"
                  required
                  maxLength={100}
                  value={nome}
                  onChange={(e) => setNome(filtrarNome(e.target.value))}
                  onKeyDown={bloquearTeclaInvalidaNome}
                  placeholder="Digite seu nome"
                  autoComplete="name"
                  className="h-12 rounded-full pl-11"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                id="email"
                type="email"
                required
                maxLength={255}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Digite seu e-mail"
                className="h-12 rounded-full pl-11"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="senha">Senha</Label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                required
                minLength={modo === "cadastro" ? 8 : 6}
                autoComplete={modo === "login" ? "current-password" : "new-password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua senha"
                className="h-12 rounded-full pl-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground orbis-transition hover:text-foreground"
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                {mostrarSenha ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
            {forca && (
              <div className="flex items-center gap-2 px-1">
                <div className="flex h-1 flex-1 gap-1">
                  {(["fraca", "média", "forte"] as const).map((nivel, i) => {
                    const atingiu =
                      (forca === "fraca" && i === 0) ||
                      (forca === "média" && i <= 1) ||
                      (forca === "forte" && i <= 2);
                    return (
                      <span
                        key={nivel}
                        className="h-full flex-1 rounded-full orbis-transition"
                        style={{
                          backgroundColor: atingiu
                            ? forca === "fraca"
                              ? "var(--orbis-red)"
                              : forca === "média"
                                ? "var(--orbis-amber)"
                                : "var(--orbis-green)"
                            : "var(--border)",
                        }}
                      />
                    );
                  })}
                </div>
                <span className="text-muted-foreground" style={{ fontSize: "var(--font-size-xs)" }}>
                  Senha {forca}
                </span>
              </div>
            )}
          </div>

          {modo === "cadastro" && (
            <div className="space-y-1.5">
              <Label htmlFor="confirmar-senha">Confirmar senha</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.75}
                />
                <Input
                  id="confirmar-senha"
                  type={mostrarConfirmarSenha ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Digite a senha novamente"
                  className="h-12 rounded-full pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setMostrarConfirmarSenha((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground orbis-transition hover:text-foreground"
                  aria-label={mostrarConfirmarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarConfirmarSenha ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>
          )}

          {modo === "login" && !demo && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => toast.info("Recuperação de senha ainda não disponível.")}
                className="py-2 text-orbis-blue orbis-transition hover:underline"
                style={{ fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-medium)" }}
              >
                Esqueci minha senha
              </button>
            </div>
          )}

          <Button
            type="submit"
            loading={ocupado}
            className="w-full rounded-full"
            style={{
              height: "52px",
              boxShadow: "0 12px 28px -10px color-mix(in srgb, var(--action) 60%, transparent)",
            }}
          >
            {modo === "login" ? "Entrar" : "Criar conta"}
          </Button>
        </form>

        {!demo && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {modo === "login" ? (
            <>
              Não tem conta?{" "}
              <button
                type="button"
                onClick={() => setModo("cadastro")}
                className="py-2 font-semibold text-orbis-blue orbis-transition hover:underline"
              >
                Criar conta
              </button>
            </>
          ) : (
            <>
              Já tem conta?{" "}
              <button
                type="button"
                onClick={() => setModo("login")}
                className="py-2 font-semibold text-orbis-blue orbis-transition hover:underline"
              >
                Entrar
              </button>
            </>
          )}
        </p>
        )}
      </div>
      </main>
    </div>
  );
}
