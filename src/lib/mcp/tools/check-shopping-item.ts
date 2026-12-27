import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { caller, idArg, one, reply, toShopping } from "../helpers";

export default defineTool({
  name: "check_shopping_item",
  title: "Marcar item como comprado",
  description: "Marca um item da lista de compras como comprado (ou desfaz, com comprado=false). Devolve o item atualizado.",
  inputSchema: {
    id: idArg.describe("Id do item (veja list_shopping)."),
    comprado: z.boolean().optional().describe("Padrão: true. Use false para voltar o item para a lista."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const row = one(
      await db.from("shopping_items").update({ bought: a.comprado ?? true }).eq("id", a.id).select().maybeSingle(),
      "atualizar o item",
      "Item",
    );
    return reply({ item: toShopping(row) });
  },
});
