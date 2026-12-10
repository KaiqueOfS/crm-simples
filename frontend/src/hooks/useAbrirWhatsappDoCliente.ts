import { useState } from "react";
import { toast } from "sonner";
import { clientesApi } from "@/lib/api";
import { linkWhatsapp } from "@/lib/utils/whatsapp";

/**
 * Busca o telefone do cliente (sob demanda, por id) e abre o WhatsApp —
 * usado tanto em AgendaItem quanto em Hoje, que antes tinham cada um sua
 * própria cópia desta mesma lógica.
 *
 * A aba é aberta já no toque, ANTES da busca: navegadores de celular (Safari
 * do iPhone em especial) bloqueiam window.open chamado depois de um await,
 * porque deixa de contar como resposta ao toque. Com a aba aberta de
 * antemão, só falta apontá-la para o link quando o telefone chegar (ou
 * fechá-la se a busca falhar).
 */
export function useAbrirWhatsappDoCliente() {
  const [abrindoWhatsapp, setAbrindoWhatsapp] = useState(false);

  async function abrirWhatsapp(clienteId: number | null | undefined) {
    if (!clienteId) return;
    setAbrindoWhatsapp(true);
    const aba = window.open("", "_blank");
    if (aba) aba.opener = null;
    try {
      const cliente = await clientesApi.get(clienteId);
      const link = linkWhatsapp(cliente.telefone, cliente.nome);
      if (aba) aba.location.href = link;
      else window.open(link, "_blank", "noopener,noreferrer");
    } catch (err) {
      aba?.close();
      toast.error(err instanceof Error ? err.message : "Não foi possível abrir o WhatsApp deste cliente.");
    } finally {
      setAbrindoWhatsapp(false);
    }
  }

  return { abrirWhatsapp, abrindoWhatsapp };
}
