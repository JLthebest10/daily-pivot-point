import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { todayISO } from "../dates";
import { caller, dateArg, one, reply, toTx, txTypeArg } from "../helpers";

export default defineTool({
  name: "create_transaction",
  title: "Lançar gasto ou recebimento",
  description: "Registra um gasto ou recebimento com valor, descrição, categoria, data e forma de pagamento opcional. Devolve o lançamento criado com o id.",
  inputSchema: {
    tipo: txTypeArg.describe("gasto ou recebimento."),
    valor: z.number().positive("O valor deve ser maior que zero.").max(100_000_000).describe("Valor em reais, positivo (ex.: 45.9)."),
    descricao: z.string().trim().min(1, "Informe a descrição.").max(200).describe("Descrição do lançamento."),
    categoria: z.string().trim().min(1).max(60).optional().describe("Categoria (padrão: Outros)."),
    data: dateArg.optional().describe("Data (AAAA-MM-DD). Padrão: hoje."),
    forma_pagamento: z.string().trim().min(1).max(60).optional().describe("Ex.: Pix, Débito, Crédito, Dinheiro."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db, userId } = caller(ctx);
    const row = one(
      await db
        .from("transactions")
        .insert({
          user_id: userId,
          type: a.tipo === "recebimento" ? "income" : "expense",
          amount: Math.round(a.valor * 100) / 100,
          description: a.descricao,
          category: a.categoria ?? "Outros",
          date: a.data ?? todayISO(),
          payment_method: a.forma_pagamento ?? null,
        })
        .select()
        .maybeSingle(),
      "criar o lançamento",
      "Lançamento",
    );
    return reply({ lancamento: toTx(row) });
  },
});
