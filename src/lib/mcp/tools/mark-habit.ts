import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { todayISO } from "../dates";
import { caller, dateArg, idArg, one, reply } from "../helpers";

export default defineTool({
  name: "mark_habit",
  title: "Marcar hábito como feito",
  description: "Marca um hábito como feito em uma data (padrão: hoje). Marcar duas vezes o mesmo dia não duplica.",
  inputSchema: {
    habito_id: idArg.describe("Id do hábito (veja list_habits)."),
    data: dateArg.optional().describe("Data (AAAA-MM-DD). Padrão: hoje."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    const date = a.data ?? todayISO();
    if (date > todayISO()) throw new ToolError("Não é possível marcar um hábito em uma data futura.");
    const habit = one(await db.from("habits").select("id, name, target").eq("id", a.habito_id).maybeSingle(), "ler o hábito", "Hábito");
    const row = one(
      await db
        .from("habit_completions")
        .upsert({ user_id: userId, habit_id: habit.id, date, value: Number(habit.target) || 1 }, { onConflict: "habit_id,date" })
        .select()
        .maybeSingle(),
      "marcar o hábito",
      "Hábito",
    );
    return reply({ registro: { id: row.id, habito_id: habit.id, habito: habit.name, data: row.date, feito: true } });
  },
});
