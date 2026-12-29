import { defineTool } from "@lovable.dev/mcp-js";
import { addDaysISO, todayISO } from "../dates";
import { caller, dateArg, reply, rows, toSession, workoutNames } from "../helpers";

export default defineTool({
  name: "list_workouts",
  title: "Listar treinos registrados",
  description: "Lista os treinos registrados em um período (padrão: últimos 30 dias) e os treinos cadastrados com seus dias da semana.",
  inputSchema: {
    de: dateArg.optional().describe("Início (AAAA-MM-DD). Padrão: 30 dias atrás."),
    ate: dateArg.optional().describe("Fim (AAAA-MM-DD). Padrão: hoje."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const to = a.ate ?? todayISO();
    const from = a.de ?? addDaysISO(to, -30);
    const { list, names } = await workoutNames(db);
    const sessions = rows(
      await db.from("workout_sessions").select("*").gte("date", from).lte("date", to).order("date", { ascending: false }).order("id").limit(500),
      "listar os treinos",
    );
    return reply({
      periodo: { de: from, ate: to },
      treinos_registrados: sessions.map((s) => toSession(s, names)),
      treinos_cadastrados: list.map((w) => ({ id: w.id, nome: w.name, foco: w.focus, ficha: w.plan, ficha_em_uso: w.inUse, dias_semana: w.weekdays })),
    });
  },
});
