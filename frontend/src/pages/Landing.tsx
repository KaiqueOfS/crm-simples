import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getToken } from "@/lib/api";
import { lerPreferencias } from "@/lib/preferencias";
import { reduzirMovimento } from "@/lib/relogioMeuDia";
import "./landing.css";
import { RodapeLegal } from "@/components/layout/RodapeLegal";

/**
 * Página inicial. A abertura "Três coisas. Uma órbita." acompanha a rolagem:
 * a logo cresce até virar a tela e três cores revelam Agenda, Clientes e
 * Retornos. Depois vem a parte explicativa. Com "reduzir movimento" (ou
 * animações desligadas nos Ajustes) nada acompanha a rolagem: tudo aparece
 * empilhado, na ordem de leitura.
 */
export default function Landing() {
  const navigate = useNavigate();
  const trilhaRef = useRef<HTMLDivElement>(null);
  const palcoRef = useRef<HTMLDivElement>(null);
  const calmo = reduzirMovimento();

  useEffect(() => {
    if (getToken()) navigate(lerPreferencias().inicio, { replace: true });
  }, [navigate]);

  useEffect(() => {
    if (calmo) return;
    let quadro = 0;

    function atualizar() {
      quadro = 0;
      const trilha = trilhaRef.current;
      const palco = palcoRef.current;
      if (!trilha || !palco) return;
      const caixa = trilha.getBoundingClientRect();
      const total = caixa.height - window.innerHeight;
      const p = total <= 0 ? 0 : Math.min(1, Math.max(0, -caixa.top / total));
      palco.style.setProperty("--p", p.toFixed(4));
      palco.dataset.fase = String(p < 0.22 ? -1 : p < 0.5 ? 0 : p < 0.76 ? 1 : 2);
    }

    function aoRolar() {
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    }

    atualizar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, [calmo]);

  return (
    <div className={calmo ? "o-home o-home-calmo" : "o-home"}>
      <div className="o-trilha" ref={trilhaRef}>
        <div className="o-palco" ref={palcoRef} data-fase="-1">
          <header className="o-hd">
            <img src="/logo-orbis.svg" width={26} height={26} alt="" decoding="async" />
            <b>Orbis</b>
            <Link to="/auth" state={{ modo: "login" }} className="o-hd-entrar">
              Entrar
            </Link>
          </header>

          <div className="o-a">
            <h1>
              Três coisas.
              <br />
              Uma órbita.
            </h1>
            {!calmo && <small aria-hidden="true">role</small>}
          </div>

          <div className="o-big" aria-hidden="true">
            <img src="/logo-orbis.svg" alt="" draggable={false} />
          </div>

          <section className="o-f o-f0">
            <h2>Agenda</h2>
            <p>Quem vem hoje e a que horas.</p>
          </section>
          <section className="o-f o-f1">
            <h2>Clientes</h2>
            <p>Em que pé está cada conversa.</p>
          </section>
          <section className="o-f o-f2">
            <h2>Retornos</h2>
            <p>Quem ficou esperando.</p>
          </section>
        </div>
      </div>

      <div className="o-exp">
        <article className="o-ft">
          <h3>O dia já vem organizado</h3>
          <p>O próximo atendimento aparece primeiro.</p>
          <div className="o-mk">
            <u style={{ background: "#1D46D2" }} />
            <span>
              <b>Próximo atendimento</b>
              <em>com a contagem em tempo real</em>
            </span>
          </div>
          <div className="o-mk">
            <u style={{ background: "#D92D20" }} />
            <span>
              <b>Atendimento atrasado</b>
              <em>fica em vermelho até você concluir</em>
            </span>
          </div>
        </article>

        <article className="o-ft">
          <h3>Cada cliente em uma etapa</h3>
          <p>Do primeiro contato até fechar.</p>
          <div className="o-steps">
            <i>Novo</i>
            <i>Contatado</i>
            <i>Negociação</i>
            <i>Proposta</i>
            <i>Ganho</i>
          </div>
        </article>

        <article className="o-ft">
          <h3>Agenda no celular</h3>
          <p>Hoje, semana e mês.</p>
          <div className="o-mk">
            <u style={{ background: "#E29A2D" }} />
            <span>
              <b>Cada compromisso com o cliente</b>
              <em>e o WhatsApp a um toque</em>
            </span>
          </div>
        </article>

        <Link to="/auth" state={{ modo: "cadastro" }} className="o-comecar">
          Começar agora
        </Link>
        <p className="o-ja-tenho">
          Já tem conta? <Link to="/auth" state={{ modo: "login" }}>Entrar</Link>
        </p>
        <RodapeLegal />
      </div>
    </div>
  );
}
