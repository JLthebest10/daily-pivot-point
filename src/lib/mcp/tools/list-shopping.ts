import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { caller, reply, rows, toShopping } from "../helpers";

export default defineTool({
  name: "list_shopping",
  title: "Listar compras",
  description: "Lista os itens da lista de compras, na ordem definida no app. Por padrão mostra só os que faltam comprar.",
  inputSchema: {
    incluir_comprados: z.boolean().optional().describe("true para incluir também os itens já comprados."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    let q = db.from("shopping_items").select("*");
    if (!a.incluir_comprados) q = q.eq("bought", false);
    const list = rows(await q.order("order_index").order("created_at").limit(500), "listar as compras");
    return reply({ total: list.length, itens: list.map(toShopping) });
  },
});
