import { defineTool } from "@lovable.dev/mcp-js";
import { caller, idArg, one, reply, toTask } from "../helpers";

export default defineTool({
  name: "complete_task",
  title: "Concluir tarefa",
  description: "Marca uma tarefa como concluída. Devolve a tarefa atualizada.",
  inputSchema: { id: idArg.describe("Id da tarefa.") },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ id }, ctx) => {
    const { db } = caller(ctx);
    const row = one(await db.from("tasks").update({ done: true }).eq("id", id).select().maybeSingle(), "atualizar a tarefa", "Tarefa");
    return reply({ tarefa: toTask(row) });
  },
});
