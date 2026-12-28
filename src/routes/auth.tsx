import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { CEREBRUM_LOGO } from "@/lib/cerebrum-logo";

export const Route = createFileRoute("/auth")({
  // `next` brings the visitor back to where sign-in was requested (e.g. the MCP consent screen).
  validateSearch: (s: Record<string, unknown>): { next?: string } =>
    typeof s["next"] === "string" ? { next: s["next"] } : {},
  head: () => ({
    meta: [
      { title: "Entrar no Cerebrum" },
      { name: "description", content: "Acesse seu Cerebrum: hábitos, treino, finanças e metas." },
      { property: "og:title", content: "Entrar no Cerebrum" },
      { property: "og:description", content: "Acesse seu painel pessoal do Cerebrum." },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "reset";

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  // Validated same-origin path; "/" means no return target was requested.
  const next = oauthReturnPath(search.next);
  const hasNext = next !== "/";
  const goAfterAuth = () => {
    if (hasNext) window.location.replace(next);
    else navigate({ to: "/hoje", replace: true });
  };
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goAfterAuth();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
            emailRedirectTo: new URL(hasNext ? next : "/hoje", window.location.origin).href,
          },
        });
        if (error) throw error;
        toast.success("Conta criada! Bem-vindo ao Cerebrum.");
        goAfterAuth();
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        goAfterAuth();
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        });
        if (error) throw error;
        toast.success("Enviamos um link de recuperação para o seu e-mail.");
        setMode("login");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: hasNext ? new URL(next, window.location.origin).href : window.location.origin,
    });
    if (result.error) {
      setLoading(false);
      toast.error("Não foi possível entrar com o Google.");
      return;
    }
    if (result.redirected) return;
    goAfterAuth();
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-black text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_35%_at_50%_18%,rgba(255,255,255,0.22),transparent_70%)]" />
      <section className="relative flex flex-1 flex-col items-center justify-center px-6 pb-8 pt-[calc(3rem+env(safe-area-inset-top))] text-center">
        <div className="relative">
          <div className="absolute inset-0 scale-125 rounded-full bg-white/25 blur-3xl" />
          <img src={CEREBRUM_LOGO} alt="Cerebrum" className="relative h-20 w-auto drop-shadow-[0_0_35px_rgba(255,255,255,0.55)]" />
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Sua mente, organizada.</h1>
      </section>

      <section className="relative mx-3 mb-[calc(0.75rem+env(safe-area-inset-bottom))] rounded-[2.5rem] border border-white/20 bg-gradient-to-b from-white/[0.14] via-white/[0.06] to-white/[0.03] px-6 pb-8 pt-4 shadow-[0_-25px_80px_rgba(255,255,255,0.14),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-2xl">
        <div className="mx-auto mb-6 h-1.5 w-14 rounded-full bg-white/35" />
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-3xl font-medium tracking-tight">
            {mode === "signup" ? "Criar conta" : mode === "reset" ? "Recuperar senha" : "Entrar"}
          </h2>
          <p className="mt-1.5 text-sm text-white/55">
            {mode === "reset" ? "Enviaremos um link para redefinir sua senha." : "Acesse sua conta para continuar."}
          </p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-white/85">Nome</Label>
                <Input id="name" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} required className="h-12 rounded-xl border-white/20 bg-black/30 text-white placeholder:text-white/35" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-white/85">E-mail</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/55">✉</span>
                <Input id="email" type="email" autoComplete="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-xl border-white/20 bg-black/30 pl-11 text-white placeholder:text-white/35" />
              </div>
            </div>
            {mode !== "reset" && (
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-white/85">Senha</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/55">🔒</span>
                  <Input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="••••••••••" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required className="h-12 rounded-xl border-white/20 bg-black/30 pl-11 pr-11 text-white placeholder:text-white/35" />
                  <button type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/55 hover:text-white">
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
                {mode === "login" && (
                  <div className="flex justify-end pt-1">
                    <button type="button" className="text-sm text-white/70 underline-offset-4 hover:text-white hover:underline" onClick={() => setMode("reset")}>
                      Esqueceu a senha?
                    </button>
                  </div>
                )}
              </div>
            )}
            <Button type="submit" size="lg" disabled={loading} style={{ backgroundColor: "#fff", color: "#000" }} className="h-12 w-full rounded-full text-base font-semibold shadow-[0_0_45px_rgba(255,255,255,0.55)] hover:opacity-90">
              {loading ? "Aguarde..." : mode === "signup" ? "Criar conta" : mode === "reset" ? "Enviar link" : "Entrar"}
            </Button>
          </form>

          {mode !== "reset" && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-white/45">
                <span className="h-px flex-1 bg-white/15" /> ou <span className="h-px flex-1 bg-white/15" />
              </div>
              <Button variant="outline" size="lg" onClick={google} disabled={loading} className="h-12 w-full rounded-full border-white/25 bg-black/20 text-white hover:bg-white/10 hover:text-white">
                <span className="mr-2 font-bold"><span className="text-[#4285F4]">G</span></span>
                Continuar com Google
              </Button>
            </>
          )}

          <div className="mt-7 text-center text-sm text-white/55">
            {mode === "login" && (
              <>Não tem uma conta?{" "}
                <button className="font-medium text-white underline underline-offset-4" onClick={() => setMode("signup")}>Cadastre-se</button>
              </>
            )}
            {mode !== "login" && (
              <button className="font-medium text-white underline underline-offset-4" onClick={() => setMode("login")}>Voltar para o login</button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
