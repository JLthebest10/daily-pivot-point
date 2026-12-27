import { defineTool } from "@lovable.dev/mcp-js";
import { caller, idArg, one, reply, toTask } from "../helpers";

export default defineTool({
  name: "delete_task",
  title: "Excluir tarefa",
  description: "Exclui definitivamente uma tarefa pelo id. Devolve a tarefa que foi excluída.",
  inputSchema: { id: idArg.describe("Id da tarefa.") },
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id }, ctx) => {
    const { db } = caller(ctx);
    const row = one(await db.from("tasks").delete().eq("id", id).select().maybeSingle(), "excluir a tarefa", "Tarefa");
    return reply({ excluida: true, tarefa: toTask(row) });
  },
});
