import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

describe("mensagens de erro do login", () => {
  it("traduz os erros comuns", () => {
    expect(authErrorMessage(new Error("Invalid login credentials"))).toBe("E-mail ou senha incorretos.");
    expect(authErrorMessage(new Error("User already registered"))).toMatch(/já tem uma conta/);
    expect(authErrorMessage(new Error("Email rate limit exceeded"))).toMatch(/Muitas tentativas/);
    expect(authErrorMessage(new Error("Auth session missing!"))).toMatch(/link expirou/);
  });
  it("nunca mostra o texto original quando não conhece o erro", () => {
    expect(authErrorMessage(new Error("Database error saving new user"))).toBe("Não foi possível concluir. Tente de novo.");
    expect(authErrorMessage(null)).toBe("Não foi possível concluir. Tente de novo.");
  });
});
