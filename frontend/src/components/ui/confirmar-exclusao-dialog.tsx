import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";

/**
 * Confirmação de exclusão, reaproveitada por Clientes e Agenda.
 *
 * Usa o mesmo Dialog (Radix) das folhas, mas numa camada acima delas
 * (`--z-confirma`): a folha de detalhe continua aberta por trás e o foco
 * volta para ela ao cancelar. Antes era um <div> solto, fora do Radix: a
 * folha aberta travava os toques fora dela (pointer-events: none no body)
 * e ficava na mesma camada, então no celular o botão "Remover" não
 * respondia.
 *
 * `aoConfirmar` deve lançar um Error quando a API recusar; a mensagem
 * aparece aqui dentro e o diálogo continua aberto.
 */
export function ConfirmarExclusaoDialog({
  titulo,
  nomeItem,
  aviso,
  aoCancelar,
  aoConfirmar,
}: {
  titulo: string;
  nomeItem: string;
  /** Texto extra de atenção (ex.: compromissos que continuam na agenda). */
  aviso?: string;
  aoCancelar: () => void;
  aoConfirmar: () => Promise<void>;
}) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function confirmar() {
    setExcluindo(true);
    setErro(null);
    try {
      await aoConfirmar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível remover. Tente de novo.");
      setExcluindo(false);
    }
  }

  return (
    <DialogPrimitive.Root open onOpenChange={(aberto) => !aberto && !excluindo && aoCancelar()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="o-veu o-veu-confirma bg-[rgb(7_18_43/0.5)]" />
        <DialogPrimitive.Content
          className="o-confirma"
          onOpenAutoFocus={(e) => {
            // Foco no botão seguro (Cancelar), nunca no destrutivo.
            e.preventDefault();
            (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-cancelar]")?.focus({ preventScroll: true });
          }}
        >
          <DialogPrimitive.Title className="text-sm font-semibold text-foreground">{titulo}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
            Tem certeza que deseja remover <strong>{nomeItem}</strong>? Essa ação não pode ser desfeita.
          </DialogPrimitive.Description>
          {aviso && (
            <p className="mt-3 rounded-lg bg-secondary px-3 py-2 text-sm text-foreground">{aviso}</p>
          )}
          {erro && (
            <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <Button variant="danger" className="flex-1" onClick={() => void confirmar()} disabled={excluindo}>
              {excluindo ? "Removendo…" : "Remover"}
            </Button>
            <Button variant="outline" className="flex-1" data-cancelar onClick={aoCancelar} disabled={excluindo}>
              Cancelar
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
