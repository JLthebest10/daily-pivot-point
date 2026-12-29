/** Sign-in errors arrive in English; what the person reads is this. */
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "E-mail ou senha incorretos."],
  [/email not confirmed/i, "Confirme seu e-mail pelo link que enviamos antes de entrar."],
  [/already (been )?registered|already exists/i, "Este e-mail já tem uma conta. Tente entrar."],
  [/different from the old/i, "A nova senha precisa ser diferente da atual."],
  [/weak|pwned|leaked|easy to guess/i, "Senha fraca ou muito comum. Escolha outra."],
  [/password should be|at least \d+ characters/i, "A senha precisa ter pelo menos 6 caracteres."],
  [/unable to validate email|invalid.*email|email.*invalid/i, "Confira o e-mail digitado."],
  [/rate limit|too many|security purposes/i, "Muitas tentativas. Espere um minuto e tente de novo."],
  [/session missing|expired|jwt/i, "O link expirou. Peça um novo em “Esqueceu a senha?”."],
  [/failed to fetch|network|load failed/i, "Sem conexão. Confira a internet e tente de novo."],
  [/signups? not allowed|signup.*disabled/i, "O cadastro está fechado no momento."],
];

export function authErrorMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String((error as { message?: unknown } | null)?.message ?? "");
  return MESSAGES.find(([pattern]) => pattern.test(text))?.[1] ?? "Não foi possível concluir. Tente de novo.";
}
