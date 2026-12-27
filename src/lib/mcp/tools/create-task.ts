import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { caller, dateArg, timeArg, priorityArg, normPriority, one, reply, toTask } from "../helpers";

export default defineTool({
  name: "create_task",
  title: "Criar tarefa",
  description: "Cria uma tarefa com título, data, horário opcional, prioridade e categoria. Devolve a tarefa criada com o id.",
  inputSchema: {
    titulo: z.string().trim().min(1, "Informe o título.").max(200).describe("Título da tarefa."),
    data: dateArg.optional().describe("Data da tarefa (AAAA-MM-DD). Sem data, a tarefa fica sem dia definido."),
    horario: timeArg.optional().describe("Horário opcional (HH:MM). Exige data."),
    prioridade: priorityArg.optional().describe("baixa, media (padrão) ou alta."),
    categoria: z.string().trim().min(1).max(60).optional().describe("Categoria (padrão: Geral)."),
    observacao: z.string().trim().max(1000).optional().describe("Observação opcional."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    if (a.horario && !a.data) throw new ToolError("Para definir um horário, informe também a data.");
    const row = one(
      await db
        .from("tasks")
        .insert({
          user_id: userId,
          title: a.titulo,
          due_date: a.data ?? null,
          due_time: a.horario ?? null,
          priority: normPriority(a.prioridade ?? "media"),
          category: a.categoria ?? "Geral",
          note: a.observacao ?? null,
        })
        .select()
        .maybeSingle(),
      "criar a tarefa",
      "Tarefa",
    );
    return reply({ tarefa: toTask(row) });
  },
});
