import { useEffect, useState } from "react";

/**
 * Número cujos dígitos rolam como um odômetro até o valor ao aparecer
 * (técnica do bloco Rolling counter do Bencho, MIT). Leitores de tela
 * recebem só o texto final.
 */
export function NumeroRolando({ texto }: { texto: string }) {
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setPronto(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <span className="o-odo">
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true">
        {texto.split("").map((c, i) =>
          /\d/.test(c) ? (
            <span key={i} className="o-odo-col">
              <span
                className="o-odo-fita"
                style={{
                  transform: `translateY(-${(pronto ? Number(c) : 0) * 10}%)`,
                  transitionDelay: `${0.5 + i * 0.08}s`,
                }}
              >
                {"0123456789".split("").map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={i}>{c}</span>
          ),
        )}
      </span>
    </span>
  );
}
