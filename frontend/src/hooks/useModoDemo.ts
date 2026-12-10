import { useEffect, useState } from "react";
import { configPublicaApi } from "@/lib/api";

// A resposta não muda enquanto o app está aberto: um pedido só.
let pedido: Promise<boolean> | null = null;

function consultar() {
  pedido ??= configPublicaApi
    .get()
    .then((c) => c.demo)
    .catch(() => {
      pedido = null; // tenta de novo na próxima tela
      return false;
    });
  return pedido;
}

/** true na demonstração pública; null enquanto a resposta não chega. */
export function useModoDemo(): boolean | null {
  const [demo, setDemo] = useState<boolean | null>(null);
  useEffect(() => {
    let ativo = true;
    void consultar().then((v) => ativo && setDemo(v));
    return () => {
      ativo = false;
    };
  }, []);
  return demo;
}
