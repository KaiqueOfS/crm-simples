import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Calendar, ChartNoAxesColumn, Home, Moon, SlidersHorizontal, Sun, User, Users, X } from "lucide-react";
import { clearToken, SESSION_EXPIRED_EVENT } from "@/lib/api";
import { aplicarTema, temaEscuroInicial } from "@/lib/tema";
import { cn } from "@/lib/utils";
import { OrbisLogo } from "@/components/ui/orbis-logo";
import { iniciais } from "@/lib/meuDia";
import { toast } from "sonner";
import "./barra-inferior.css";

/* ─── Navegação ──────────────────────────────────────────── */
// "curto" é o rótulo da barra inferior do celular (5 colunas em 375 px);
// o nome completo continua no aria-label e no menu lateral do desktop.
// Os ícones e rótulos curtos seguem o protótipo do Meu Dia.
const NAV_PRINCIPAL = [
  { para: "/hoje",      icone: Home,      rotulo: "Meu Dia",       curto: "Meu Dia"    },
  { para: "/clientes",  icone: Users,     rotulo: "Clientes",      curto: "Clientes"   },
  { para: "/agenda",    icone: Calendar,  rotulo: "Agenda",        curto: "Agenda"     },
  { para: "/dashboard", icone: ChartNoAxesColumn, rotulo: "Relatórios", curto: "Relatórios" },
  { para: "/perfil",    icone: SlidersHorizontal, rotulo: "Configurações", curto: "Ajustes" },
] as const;

/* ─── Componente ─────────────────────────────────────────── */
export function AppShell({ children, nomeUsuario }: { children: React.ReactNode; nomeUsuario?: string }) {
  const navigate = useNavigate();
  const { pathname: path } = useLocation();
  // Sem nome (perfil não carregou) mantém o rótulo genérico de antes.
  const nomeExibido = nomeUsuario?.trim() || "Minha conta";
  // Iniciais reais do nome (primeira e última palavra). Sem nome (perfil não
  // carregou) mostra um ícone neutro, em vez de uma letra inventada.
  const inicial = iniciais(nomeUsuario);
  const avatar = inicial || <User className="h-4 w-4" strokeWidth={2} aria-hidden />;

  const [contaAberta, setContaAberta] = useState(false);
  const [modoEscuro, setModoEscuro] = useState(temaEscuroInicial);

  // Aplica classe dark no <html>
  useEffect(() => {
    aplicarTema(modoEscuro);
  }, [modoEscuro]);

  // Fecha o painel da conta ao navegar (mobile)
  useEffect(() => {
    setContaAberta(false);
  }, [path]);

  // Escuta expiração de sessão em qualquer página protegida
  useEffect(() => {
    function aoExpirar() {
      toast.error("Sua sessão expirou. Faça login novamente.");
      navigate("/auth", { replace: true });
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, aoExpirar);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, aoExpirar);
  }, [navigate]);

  // Esc fecha o painel da conta
  useEffect(() => {
    if (!contaAberta) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && setContaAberta(false);
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [contaAberta]);

  function sair() {
    clearToken();
    navigate("/auth", { replace: true });
  }

  function estaAtivo(para: string): boolean {
    if (para === "/hoje") return path === "/hoje";
    return path.startsWith(para);
  }

  const indiceAtivo = NAV_PRINCIPAL.findIndex((item) => estaAtivo(item.para));

  /* ── Bloco da conta (usuário, tema, sair) — igual no desktop e no painel do celular ── */
  const blocoConta = (
    <div className="shrink-0 border-t border-sidebar-border p-2">
      <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full avatar-gradient text-xs font-bold text-white">
          {avatar}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-none text-foreground" title={nomeExibido}>{nomeExibido}</p>
        </div>
        <button
          onClick={() => setModoEscuro((v) => !v)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground orbis-transition hover:bg-accent hover:text-foreground"
          aria-label={modoEscuro ? "Usar tema claro" : "Usar tema escuro"}
        >
          {modoEscuro ? <Sun className="h-4 w-4" strokeWidth={1.75} /> : <Moon className="h-4 w-4" strokeWidth={1.75} />}
        </button>
      </div>
      <button
        onClick={sair}
        className="mt-1 w-full rounded-xl px-2.5 py-2.5 text-left text-sm text-muted-foreground orbis-transition hover:bg-accent hover:text-foreground"
      >
        Sair da conta
      </button>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Fundo do painel da conta (celular) */}
      {contaAberta && (
        <div
          className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm lg:hidden"
          onClick={() => setContaAberta(false)}
          aria-hidden="true"
        />
      )}

      {/* Barra lateral (desktop). No celular a mesma coluna vira o painel da
          conta e traz só a conta: os itens de navegação ficam na barra
          inferior, para não aparecerem duas vezes. */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col",
          "bg-sidebar border-r border-sidebar-border",
          "transition-transform duration-200 ease-out will-change-transform",
          "lg:static lg:w-60 lg:translate-x-0",
          contaAberta ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Conta e navegação"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border pl-5 pr-3 pt-[env(safe-area-inset-top)] lg:pt-0">
          <OrbisLogo size={30} />
          <button
            onClick={() => setContaAberta(false)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground orbis-transition hover:bg-accent hover:text-foreground lg:hidden"
            aria-label="Fechar painel da conta"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="hidden flex-1 space-y-1 overflow-y-auto px-3 py-4 lg:block" aria-label="Principal">
          {NAV_PRINCIPAL.map((item) => {
            const Icone = item.icone;
            const ativo = estaAtivo(item.para);
            return (
              <Link
                key={item.para}
                to={item.para}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm select-none orbis-transition",
                  ativo
                    ? "bg-orbis-blue-tint font-semibold text-orbis-blue"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {ativo && <span aria-hidden className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-orbis-blue" />}
                <Icone className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item.rotulo}</span>
              </Link>
            );
          })}
        </nav>

        {/* No celular o painel não tem links: o espaço fica vazio acima da conta */}
        <p className="flex-1 px-5 pt-5 text-sm text-muted-foreground lg:hidden">Conta e preferências</p>

        <div className="pb-[env(safe-area-inset-bottom)]">{blocoConta}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Cabeçalho (celular): marca à esquerda, conta à direita */}
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-background px-4 pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="flex h-14 items-center">
            <OrbisLogo size={28} />
          </div>
          <button
            onClick={() => setContaAberta(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full"
            aria-label="Abrir conta e preferências"
            aria-expanded={contaAberta}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full avatar-gradient text-[13px] font-bold text-white">
              {avatar}
            </span>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>

        {/* Barra inferior (celular). Fica no fluxo, abaixo do conteúdo, então
            nunca cobre botões ou listas; respeita a área segura do iPhone.
            O traço azul desliza até a aba ativa (um só elemento, só transform). */}
        <nav aria-label="Principal" className="md-nav shrink-0 pb-[env(safe-area-inset-bottom)] lg:hidden">
          <span
            aria-hidden
            className="md-ind"
            style={{
              transform: `translateX(${Math.max(indiceAtivo, 0) * 100}%)`,
              opacity: indiceAtivo < 0 ? 0 : 1,
            }}
          />
          <ul className="grid grid-cols-5">
            {NAV_PRINCIPAL.map((item) => {
              const Icone = item.icone;
              const ativo = estaAtivo(item.para);
              return (
                <li key={item.para}>
                  <Link
                    to={item.para}
                    aria-label={item.rotulo}
                    aria-current={ativo ? "page" : undefined}
                    className="md-tab"
                  >
                    <span className="md-tab-in">
                      <Icone strokeWidth={1.8} aria-hidden />
                      <span className="max-w-full truncate">{item.curto}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
