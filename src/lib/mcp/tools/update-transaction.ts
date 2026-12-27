import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import type { TablesUpdate } from "../../../integrations/supabase/types";
import { caller, dateArg, idArg, one, reply, requireChange, toTx, txTypeArg } from "../helpers";

export default defineTool({
  name: "update_transaction",
  title: "Editar lançamento",
  description: "Edita um lançamento financeiro pelo id. Só os campos enviados são alterados. Devolve o lançamento atualizado.",
  inputSchema: {
    id: idArg.describe("Id do lançamento."),
    tipo: txTypeArg.optional(),
    valor: z.number().positive("O valor deve ser maior que zero.").max(100_000_000).optional(),
    descricao: z.string().trim().min(1).max(200).optional(),
    categoria: z.string().trim().min(1).max(60).optional(),
    data: dateArg.optional(),
    forma_pagamento: z.string().trim().min(1).max(60).nullable().optional().describe("Nova forma de pagamento ou null para remover."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const patch: TablesUpdate<"transactions"> = {};
    if (a.tipo !== undefined) patch.type = a.tipo === "recebimento" ? "income" : "expense";
    if (a.valor !== undefined) patch.amount = Math.round(a.valor * 100) / 100;
    if (a.descricao !== undefined) patch.description = a.descricao;
    if (a.categoria !== undefined) patch.category = a.categoria;
    if (a.data !== undefined) patch.date = a.data;
    if (a.forma_pagamento !== undefined) patch.payment_method = a.forma_pagamento;
    requireChange(patch);
    const row = one(await db.from("transactions").update(patch).eq("id", a.id).select().maybeSingle(), "editar o lançamento", "Lançamento");
    return reply({ lancamento: toTx(row) });
  },
});
