import { defineTool } from "@lovable.dev/mcp-js";
import { todayISO } from "../dates";
import { caller, dateArg, idArg, one, reply, rows } from "../helpers";

export default defineTool({
  name: "unmark_habit",
  title: "Desmarcar hábito",
  description: "Remove a marcação de feito de um hábito em uma data (padrão: hoje).",
  inputSchema: {
    habito_id: idArg.describe("Id do hábito (veja list_habits)."),
    data: dateArg.optional().describe("Data (AAAA-MM-DD). Padrão: hoje."),
  },
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const date = a.data ?? todayISO();
    const habit = one(await db.from("habits").select("id, name").eq("id", a.habito_id).maybeSingle(), "ler o hábito", "Hábito");
    const removed = rows(
      await db.from("habit_completions").delete().eq("habit_id", habit.id).eq("date", date).select("id"),
      "desmarcar o hábito",
    );
    return reply({
      registro: { id: removed[0]?.id ?? null, habito_id: habit.id, habito: habit.name, data: date, feito: false },
      estava_marcado: removed.length > 0,
    });
  },
});
