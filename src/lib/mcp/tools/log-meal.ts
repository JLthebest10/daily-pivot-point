import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { todayISO } from "../dates";
import { caller, dateArg, one, reply, timeArg, toCalorieEntry } from "../helpers";

const REFEICOES = ["Café da manhã", "Lanche da manhã", "Almoço", "Lanche da tarde", "Jantar", "Ceia", "Livre", "Outro"] as const;

export default defineTool({
  name: "log_meal",
  title: "Registrar refeição",
  description: "Registra uma refeição no acompanhamento calórico (data, refeição, descrição e calorias estimadas). Devolve o registro criado com o id.",
  inputSchema: {
    refeicao: z.enum(REFEICOES).describe("Qual refeição do dia."),
    descricao: z.string().trim().min(1, "Descreva o que foi consumido.").max(200).describe("O que foi consumido."),
    calorias: z.number().min(0).max(20000).describe("Calorias estimadas (kcal)."),
    data: dateArg.optional().describe("Data (AAAA-MM-DD). Padrão: hoje."),
    horario: timeArg.optional().describe("Horário opcional (HH:MM)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    const row = one(
      await db
        .from("calorie_entries")
        .insert({
          user_id: userId,
          kind: "meal",
          category: a.refeicao,
          name: a.descricao,
          kcal: Math.round(a.calorias),
          date: a.data ?? todayISO(),
          time: a.horario ?? null,
        })
        .select()
        .maybeSingle(),
      "registrar a refeição",
      "Refeição",
    );
    return reply({ refeicao: toCalorieEntry(row) });
  },
});
