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
import { CEREBRUM_ICON_180 } from "@/lib/cerebrum-icon";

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
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.14),transparent_55%)]" />
      <section className="relative flex flex-1 flex-col items-center justify-center px-6 pt-[calc(2.5rem+env(safe-area-inset-top))] text-center">
        <div className="relative">
          <div className="absolute inset-0 scale-150 rounded-full bg-white/20 blur-3xl" />
          <img src={CEREBRUM_ICON_180} alt="Cerebrum" className="relative size-36 rounded-[2rem] shadow-[0_0_80px_rgba(255,255,255,0.35)]" />
        </div>
        <img src={CEREBRUM_LOGO} alt="Cerebrum" className="mt-7 h-10 w-auto" />
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Sua mente, organizada.</h1>
        <p className="mt-2 max-w-xs text-sm text-white/60">
          {mode === "reset"
            ? "Enviaremos um link para redefinir sua senha."
            : "Seus dados ficam salvos e privados."}
        </p>
      </section>

      <section className="relative rounded-t-[2.5rem] border-t border-white/15 bg-white/[0.06] px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-8 shadow-[0_-20px_60px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-xl font-semibold tracking-tight">
            {mode === "signup" ? "Criar sua conta" : mode === "reset" ? "Recuperar senha" : "Entrar"}
          </h2>
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-white/80">Nome</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="h-12 rounded-full border-white/15 bg-black/40 text-white placeholder:text-white/35" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-white/80">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-full border-white/15 bg-black/40 text-white placeholder:text-white/35" />
            </div>
            {mode !== "reset" && (
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-white/80">Senha</Label>
                <Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required className="h-12 rounded-full border-white/15 bg-black/40 text-white placeholder:text-white/35" />
              </div>
            )}
            <Button type="submit" size="lg" disabled={loading} className="h-12 w-full rounded-full bg-white text-base font-semibold text-black shadow-[0_0_35px_rgba(255,255,255,0.35)] hover:bg-white/90">
              {loading ? "Aguarde..." : mode === "signup" ? "Criar conta" : mode === "reset" ? "Enviar link" : "Entrar"}
            </Button>
          </form>

          {mode !== "reset" && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-white/45">
                <span className="h-px flex-1 bg-white/15" /> ou <span className="h-px flex-1 bg-white/15" />
              </div>
              <Button variant="outline" size="lg" onClick={google} disabled={loading} className="h-12 w-full rounded-full border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white">
                Continuar com Google
              </Button>
            </>
          )}

          <div className="mt-6 flex flex-col items-start gap-2 text-sm text-white/60">
            {mode === "login" && (
              <>
                <button className="underline-offset-4 hover:text-white hover:underline" onClick={() => setMode("signup")}>
                  Não tenho conta — criar agora
                </button>
                <button className="underline-offset-4 hover:text-white hover:underline" onClick={() => setMode("reset")}>
                  Esqueci minha senha
                </button>
              </>
            )}
            {mode !== "login" && (
              <button className="underline-offset-4 hover:text-white hover:underline" onClick={() => setMode("login")}>
                Voltar para o login
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
