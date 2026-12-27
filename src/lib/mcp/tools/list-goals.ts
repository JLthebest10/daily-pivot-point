import { defineTool } from "@lovable.dev/mcp-js";
import { caller, reply, rows, toGoal } from "../helpers";

export default defineTool({
  name: "list_goals",
  title: "Listar metas",
  description: "Lista as metas com valor inicial, atual, alvo, prazo e percentual de progresso.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_a, ctx) => {
    const { db } = caller(ctx);
    const list = rows(await db.from("goals").select("*").order("created_at"), "listar as metas");
    return reply({ total: list.length, metas: list.map(toGoal) });
  },
});
