import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { caller, idArg, one, reply, toGoal } from "../helpers";

export default defineTool({
  name: "update_goal_progress",
  title: "Atualizar progresso da meta",
  description: "Define o valor atual de uma meta, na mesma unidade da meta. Devolve a meta com o novo progresso.",
  inputSchema: {
    id: idArg.describe("Id da meta (veja list_goals)."),
    valor_atual: z.number().min(-1_000_000_000).max(1_000_000_000).describe("Novo valor atual, na unidade da meta."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const row = one(
      await db.from("goals").update({ current_value: a.valor_atual }).eq("id", a.id).select().maybeSingle(),
      "atualizar a meta",
      "Meta",
    );
    return reply({ meta: toGoal(row) });
  },
});
