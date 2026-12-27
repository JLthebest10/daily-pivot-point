import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { caller, one, reply, rows, toShopping } from "../helpers";

export default defineTool({
  name: "add_shopping_item",
  title: "Adicionar item de compra",
  description: "Adiciona um item ao final da lista de compras. Devolve o item criado com o id.",
  inputSchema: {
    nome: z.string().trim().min(1, "Informe o nome do item.").max(120).describe("Nome do item."),
    observacao: z.string().trim().max(300).optional().describe("Observação opcional (marca, quantidade...)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    const last = rows(
      await db.from("shopping_items").select("order_index").order("order_index", { ascending: false }).limit(1),
      "ler a lista de compras",
    )[0];
    const row = one(
      await db
        .from("shopping_items")
        .insert({ user_id: userId, name: a.nome, note: a.observacao ?? null, order_index: (last?.order_index ?? -1) + 1 })
        .select()
        .maybeSingle(),
      "adicionar o item",
      "Item",
    );
    return reply({ item: toShopping(row) });
  },
});
