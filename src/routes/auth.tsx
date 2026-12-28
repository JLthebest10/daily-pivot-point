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
import { Mail, Lock, Eye, EyeOff } from "lucide-react";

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
        <h1 className="mt-6 text-[11px] font-light uppercase tracking-[0.45em] text-white/70">Sua mente, organizada.</h1>
      </section>

      <section className="relative mx-3 mb-[calc(0.75rem+env(safe-area-inset-bottom))] rounded-[2.5rem] border border-white/20 bg-gradient-to-b from-white/[0.07] via-white/[0.03] to-white/[0.015] px-6 pb-8 pt-4 shadow-[0_-25px_80px_rgba(255,255,255,0.14),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.5rem]"><div className="absolute -left-1/4 top-0 h-full w-2/3 rotate-12 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent" /></div>
        <div className="relative mx-auto mb-6 h-1.5 w-14 rounded-full bg-white/35" />
        <div className="relative mx-auto w-full max-w-sm">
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
                <Input id="name" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} required className="h-12 rounded-xl border-white/20 bg-black/20 text-white placeholder:text-white/35" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-white/85">E-mail</Label>
              <div className="relative">
                <Mail strokeWidth={1.25} className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-white/60" />
                <Input id="email" type="email" autoComplete="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-xl border-white/20 bg-black/20 pl-11 text-white placeholder:text-white/35" />
              </div>
            </div>
            {mode !== "reset" && (
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-white/85">Senha</Label>
                <div className="relative">
                  <Lock strokeWidth={1.25} className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-white/60" />
                  <Input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="••••••••••" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required className="h-12 rounded-xl border-white/20 bg-black/20 pl-11 pr-11 text-white placeholder:text-white/35" />
                  <button type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/55 hover:text-white">
                    {showPassword ? <EyeOff strokeWidth={1.25} className="size-[18px]" /> : <Eye strokeWidth={1.25} className="size-[18px]" />}
                  </button>
                </div>
                {mode === "login" && (
                  <div className="flex justify-end pt-1">
                    <button type="button" className="bg-transparent p-0 text-sm text-white/70 shadow-none underline underline-offset-4 hover:text-white" onClick={() => setMode("reset")}>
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
                <svg viewBox="0 0 24 24" className="mr-2 size-5" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg>
                Continuar com Google
              </Button>
            </>
          )}

          <div className="mt-7 text-center text-sm text-white/55">
            {mode === "login" && (
              <>Não tem uma conta?{" "}
                <button className="bg-transparent p-0 font-medium text-white shadow-none underline underline-offset-4" onClick={() => setMode("signup")}>Cadastre-se</button>
              </>
            )}
            {mode !== "login" && (
              <button className="bg-transparent p-0 font-medium text-white shadow-none underline underline-offset-4" onClick={() => setMode("login")}>Voltar para o login</button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
