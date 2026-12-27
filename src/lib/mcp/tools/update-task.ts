import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import type { TablesUpdate } from "../../../integrations/supabase/types";
import { caller, dateArg, idArg, timeArg, priorityArg, normPriority, one, reply, requireChange, toTask } from "../helpers";

export default defineTool({
  name: "update_task",
  title: "Editar tarefa",
  description: "Edita qualquer campo de uma tarefa pelo id. Só os campos enviados são alterados. Devolve a tarefa atualizada.",
  inputSchema: {
    id: idArg.describe("Id da tarefa."),
    titulo: z.string().trim().min(1).max(200).optional(),
    data: dateArg.nullable().optional().describe("Nova data (AAAA-MM-DD) ou null para remover."),
    horario: timeArg.nullable().optional().describe("Novo horário (HH:MM) ou null para remover."),
    prioridade: priorityArg.optional(),
    categoria: z.string().trim().min(1).max(60).optional(),
    observacao: z.string().trim().max(1000).nullable().optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const patch: TablesUpdate<"tasks"> = {};
    if (a.titulo !== undefined) patch.title = a.titulo;
    if (a.data !== undefined) patch.due_date = a.data;
    if (a.horario !== undefined) patch.due_time = a.horario;
    if (a.prioridade !== undefined) patch.priority = normPriority(a.prioridade);
    if (a.categoria !== undefined) patch.category = a.categoria;
    if (a.observacao !== undefined) patch.note = a.observacao;
    requireChange(patch);
    const row = one(await db.from("tasks").update(patch).eq("id", a.id).select().maybeSingle(), "editar a tarefa", "Tarefa");
    return reply({ tarefa: toTask(row) });
  },
});
