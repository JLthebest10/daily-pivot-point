import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { monthRange, todayISO } from "../dates";
import { caller, dateArg, reply, rows, toTx, txTypeArg } from "../helpers";

export default defineTool({
  name: "list_transactions",
  title: "Listar lançamentos",
  description: "Lista lançamentos financeiros por período (padrão: mês atual), tipo (gasto ou recebimento) e categoria.",
  inputSchema: {
    de: dateArg.optional().describe("Início (AAAA-MM-DD). Padrão: primeiro dia do mês atual."),
    ate: dateArg.optional().describe("Fim (AAAA-MM-DD). Padrão: último dia do mês atual."),
    tipo: txTypeArg.optional().describe("gasto ou recebimento."),
    categoria: z.string().min(1).optional().describe("Nome exato da categoria."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const month = monthRange(todayISO().slice(0, 7));
    const from = a.de ?? month.from;
    const to = a.ate ?? month.to;
    let q = db.from("transactions").select("*").gte("date", from).lte("date", to);
    if (a.tipo) q = q.eq("type", a.tipo === "recebimento" ? "income" : "expense");
    if (a.categoria) q = q.eq("category", a.categoria);
    const list = rows(await q.order("date", { ascending: false }).order("id").limit(500), "listar os lançamentos");
    return reply({
      periodo: { de: from, ate: to },
      total: list.length,
      limite_atingido: list.length === 500,
      lancamentos: list.map(toTx),
    });
  },
});
