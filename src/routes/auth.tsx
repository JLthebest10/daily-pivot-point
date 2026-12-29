import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { AuthField, AuthScreen, PasswordField } from "@/components/auth/AuthScreen";
import { authErrorMessage } from "@/lib/auth-errors";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { Mail, User } from "lucide-react";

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

const TEXTS: Record<Mode, { title: string; subtitle: string; submit: string }> = {
  login: { title: "Entrar", subtitle: "Acesse sua conta para continuar.", submit: "Entrar" },
  signup: { title: "Criar conta", subtitle: "Leva menos de um minuto.", submit: "Criar conta" },
  reset: { title: "Recuperar senha", subtitle: "Enviaremos um link para criar uma nova senha.", submit: "Enviar link" },
};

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
  const [loading, setLoading] = useState<"form" | "google" | null>(null);
  const texts = TEXTS[mode];

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goAfterAuth();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, next]);

  // Coming back from Google with the back gesture shows this page as it was left: waiting.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => {
      if (e.persisted) setLoading(null);
    };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading("form");
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name: name.trim() },
            emailRedirectTo: new URL(hasNext ? next : "/hoje", window.location.origin).href,
          },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Conta criada! Bem-vindo ao Cerebrum.");
          goAfterAuth();
        } else {
          // The account only opens after the link in the e-mail.
          toast.success("Enviamos um link para o seu e-mail. Abra-o para ativar a conta.", { duration: 10000 });
          setMode("login");
        }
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
      toast.error(authErrorMessage(err));
    } finally {
      setLoading(null);
    }
  }

  async function google() {
    if (loading) return;
    setLoading("google");
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: hasNext ? new URL(next, window.location.origin).href : window.location.origin,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      goAfterAuth();
    } catch {
      setLoading(null);
      toast.error("Não foi possível entrar com o Google. Tente de novo.");
    }
  }

  return (
    <AuthScreen title={texts.title} subtitle={texts.subtitle}>
      <form onSubmit={submit} className="mt-5 space-y-3.5">
        {mode === "signup" && (
          <AuthField id="name" label="Nome" icon={User} autoComplete="name" placeholder="Seu nome" value={name} onValue={setName} required />
        )}
        <AuthField id="email" label="E-mail" icon={Mail} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="seu@email.com" value={email} onValue={setEmail} required />
        {mode !== "reset" && (
          <PasswordField key={mode} id="password" label="Senha" autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? "Mínimo de 6 caracteres" : "••••••••••"} value={password} onValue={setPassword} />
        )}
        {mode === "login" && (
          <div className="flex justify-end text-sm">
            <button type="button" className="plain-control auth-link p-0 text-white/75" onClick={() => setMode("reset")}>Esqueceu a senha?</button>
          </div>
        )}
        <button type="submit" disabled={loading !== null} className={mode === "login" ? "auth-submit" : "auth-submit mt-6!"}>
          {loading === "form" ? "Aguarde..." : texts.submit}
        </button>
      </form>

      {mode !== "reset" && (
        <>
          <div className="my-4 flex items-center gap-4 text-sm text-white/50">
            <span className="h-px flex-1 bg-white/15" /> ou <span className="h-px flex-1 bg-white/15" />
          </div>
          <button type="button" onClick={() => void google()} disabled={loading !== null} className="auth-provider">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg>
            {loading === "google" ? "Abrindo..." : "Continuar com Google"}
          </button>
        </>
      )}

      <p className="mt-6 text-center text-[0.9375rem] text-white/55">
        {mode === "login" ? "Não tem uma conta? " : mode === "signup" ? "Já tem uma conta? " : "Lembrou a senha? "}
        <button type="button" className="plain-control auth-link p-0" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Cadastre-se" : "Entrar"}
        </button>
      </p>
    </AuthScreen>
  );
}
