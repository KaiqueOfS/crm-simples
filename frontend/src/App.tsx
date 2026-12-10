import { lerPreferencias } from "@/lib/preferencias";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { getToken, perfilLembrado, usuariosApi } from "@/lib/api";
import { AppShell } from "@/components/layout/AppShell";

// Páginas públicas
import Landing from "@/pages/Landing";
import Auth    from "@/pages/Auth";
import Privacidade from "@/pages/Privacidade";
import Termos      from "@/pages/Termos";
import Cookies     from "@/pages/Cookies";
import Fornecedor  from "@/pages/Fornecedor";

// Páginas protegidas
import Hoje      from "@/pages/Hoje";
import Agenda    from "@/pages/Agenda";
import Clientes  from "@/pages/Clientes";
import Dashboard from "@/pages/Dashboard";
import Perfil    from "@/pages/Perfil";
import OnboardingConfiguracao from "@/pages/OnboardingConfiguracao";

/**
 * Envolve rotas que exigem autenticação e ainda não concluíram o
 * onboarding inicial (Sprint 14). Busca o perfil uma vez por navegação
 * para saber `onboardingConcluido` — se ainda não concluiu, redireciona
 * para /onboarding antes de mostrar o AppShell.
 *
 * Falha ao buscar o perfil não deve travar o usuário fora do app quando
 * é só a API fora do ar: nesse caso deixamos passar (o próprio conteúdo
 * da página tratará o erro). Mas quando a falha é 401 (token expirado/
 * inválido), `api()` já limpou o token antes de lançar o erro — nesse
 * caso não faz sentido "deixar passar": não há AppShell montado ainda
 * para escutar SESSION_EXPIRED_EVENT, então precisamos redirecionar
 * para /auth aqui mesmo, em vez de renderizar a página protegida sem
 * token válido.
 */
function GateOnboarding({ children }: { children: React.ReactNode }) {
  // Com perfil já conhecido a tela abre na hora (sem ficar em branco a cada
  // troca de aba); ele só é rebuscado se estiver velho.
  const lembrado = perfilLembrado();
  const [status, setStatus] = useState<"carregando" | "ok" | "pendente" | "nao-autenticado">(
    lembrado ? (lembrado.usuario.onboardingConcluido ? "ok" : "pendente") : "carregando",
  );
  const [nomeUsuario, setNomeUsuario] = useState<string | undefined>(lembrado?.usuario.nome);

  useEffect(() => {
    if (lembrado?.recente) return;
    let ativo = true;
    usuariosApi
      .perfil()
      .then((usuario) => {
        if (!ativo) return;
        setNomeUsuario(usuario.nome);
        setStatus(usuario.onboardingConcluido ? "ok" : "pendente");
      })
      .catch(() => {
        if (!ativo) return;
        setStatus(getToken() ? "ok" : "nao-autenticado");
      });
    return () => {
      ativo = false;
    };
  }, []);

  if (status === "carregando") return null;
  if (status === "nao-autenticado") return <Navigate to="/auth" replace />;
  if (status === "pendente") return <Navigate to="/onboarding" replace />;
  return <AppShell nomeUsuario={nomeUsuario}>{children}</AppShell>;
}

/**
 * Envolve rotas que exigem autenticação.
 * Redireciona para /auth caso não haja token válido.
 */
function Protegida({ children }: { children: React.ReactNode }) {
  if (!getToken()) return <Navigate to="/auth" replace />;
  return <GateOnboarding>{children}</GateOnboarding>;
}

/**
 * Variante de Protegida para a própria tela de onboarding: exige token,
 * mas não passa pelo gate (senão seria um redirecionamento infinito) nem
 * pelo AppShell — é uma tela de tela cheia, sem sidebar.
 */
function ProtegidaSemShell({ children }: { children: React.ReactNode }) {
  if (!getToken()) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <>
      <Routes>
        {/* Públicas */}
        <Route path="/"     element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="/termos" element={<Termos />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="/fornecedor" element={<Fornecedor />} />

        {/* Onboarding — protegida, mas sem AppShell */}
        <Route
          path="/onboarding"
          element={
            <ProtegidaSemShell>
              <OnboardingConfiguracao />
            </ProtegidaSemShell>
          }
        />

        {/* Protegidas — todas passam pelo AppShell */}
        <Route path="/hoje"      element={<Protegida><Hoje /></Protegida>} />
        <Route path="/agenda"    element={<Protegida><Agenda /></Protegida>} />
        <Route path="/clientes"  element={<Protegida><Clientes /></Protegida>} />
        <Route path="/dashboard" element={<Protegida><Dashboard /></Protegida>} />
        <Route path="/perfil"    element={<Protegida><Perfil /></Protegida>} />

        {/* Qualquer rota desconhecida volta para /hoje se autenticado, senão para / */}
        <Route path="*" element={<Navigate to={getToken() ? lerPreferencias().inicio : "/"} replace />} />
      </Routes>

      <Toaster />
    </>
  );
}
