import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { caller, dateArg, priorityArg, normPriority, reply, rows, toTask } from "../helpers";

export default defineTool({
  name: "list_tasks",
  title: "Listar tarefas",
  description:
    "Lista as tarefas do usuário, com filtros opcionais por data, período, status, categoria e prioridade.",
  inputSchema: {
    data: dateArg.optional().describe("Somente tarefas desta data (AAAA-MM-DD)."),
    de: dateArg.optional().describe("Início do período (AAAA-MM-DD)."),
    ate: dateArg.optional().describe("Fim do período (AAAA-MM-DD)."),
    status: z.enum(["pendente", "concluida"]).optional().describe("Filtrar por status."),
    categoria: z.string().min(1).optional().describe("Nome exato da categoria."),
    prioridade: priorityArg.optional().describe("baixa, media ou alta."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    let q = db.from("tasks").select("*");
    if (a.data) q = q.eq("due_date", a.data);
    if (a.de) q = q.gte("due_date", a.de);
    if (a.ate) q = q.lte("due_date", a.ate);
    if (a.status) q = q.eq("done", a.status === "concluida");
    if (a.categoria) q = q.eq("category", a.categoria);
    if (a.prioridade) q = q.eq("priority", normPriority(a.prioridade));
    const list = rows(
      await q.order("due_date", { ascending: true, nullsFirst: false }).order("id").limit(500),
      "listar as tarefas",
    );
    return reply({ total: list.length, tarefas: list.map(toTask) });
  },
});
