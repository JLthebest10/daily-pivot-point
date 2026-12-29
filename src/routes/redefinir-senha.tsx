import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthScreen, PasswordField } from "@/components/auth/AuthScreen";
import { authErrorMessage } from "@/lib/auth-errors";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — Cerebrum" },
      { name: "description", content: "Defina uma nova senha para sua conta do Cerebrum." },
      { property: "og:title", content: "Redefinir senha — Cerebrum" },
      { property: "og:description", content: "Defina uma nova senha para acessar seu Cerebrum." },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(authErrorMessage(error));
      return;
    }
    toast.success("Senha atualizada.");
    navigate({ to: "/hoje", replace: true });
  }

  return (
    <AuthScreen title="Nova senha" subtitle="Escolha a senha que vai usar a partir de agora.">
      <form onSubmit={submit} className="mt-5">
        <PasswordField id="pw" label="Senha" autoComplete="new-password" placeholder="Mínimo de 6 caracteres" value={password} onValue={setPassword} />
        <button type="submit" disabled={loading} className="auth-submit mt-6">
          {loading ? "Salvando..." : "Salvar senha"}
        </button>
      </form>
    </AuthScreen>
  );
}
