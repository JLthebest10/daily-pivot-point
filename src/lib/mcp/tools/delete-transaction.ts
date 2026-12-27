import { defineTool } from "@lovable.dev/mcp-js";
import { caller, idArg, one, reply, toTx } from "../helpers";

export default defineTool({
  name: "delete_transaction",
  title: "Excluir lançamento",
  description: "Exclui definitivamente um lançamento financeiro pelo id. Devolve o lançamento que foi excluído.",
  inputSchema: { id: idArg.describe("Id do lançamento.") },
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id }, ctx) => {
    const { db } = caller(ctx);
    const row = one(await db.from("transactions").delete().eq("id", id).select().maybeSingle(), "excluir o lançamento", "Lançamento");
    return reply({ excluido: true, lancamento: toTx(row) });
  },
});
