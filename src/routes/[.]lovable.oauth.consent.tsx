import { createFileRoute, redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { signOutAndClear } from "@/lib/account-cache";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  // SSR has no browser session and would send signed-in users to the login page.
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  loaderDeps: ({ search }) => ({ authorizationId: search.authorization_id }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Pedido de autorização inválido ou incompleto.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/auth", search: { next: location.pathname + location.searchStr } });
    }
  },
  loader: async ({ deps }) => {
    const [{ data, error }, user] = await Promise.all([
      supabase.auth.oauth.getAuthorizationDetails(deps.authorizationId),
      supabase.auth.getUser(),
    ]);
    if (error) throw error;
    // Already authorized earlier: the server answers with the return address instead of details.
    if (data && !("client" in data)) throw redirect({ href: data.redirect_url });
    return {
      clientName: data?.client.name ?? "",
      redirectUri: data?.redirect_uri ?? null,
      email: user.data.user?.email ?? null,
    };
  },
  head: () => ({
    meta: [
      { title: "Autorizar acesso — Cerebrum" },
      { name: "description", content: "Autorize um assistente a acessar o seu Cerebrum." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Consent,
  errorComponent: ConsentError,
  notFoundComponent: () => <ConsentShell title="Página não encontrada">Este pedido de autorização não existe.</ConsentShell>,
});

function ConsentShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">Cerebrum</p>
        <h1 className="mt-2 text-xl font-semibold">{title}</h1>
        <div className="mt-4 space-y-4 text-sm text-muted-foreground">{children}</div>
      </div>
    </main>
  );
}

function ConsentError({ error }: ErrorComponentProps) {
  return (
    <ConsentShell title="Não foi possível abrir a autorização">
      <p>{error instanceof Error ? error.message : "Erro inesperado."}</p>
      <p>O pedido pode ter expirado. Volte ao assistente e inicie a conexão novamente.</p>
    </ConsentShell>
  );
}

function Consent() {
  const { clientName: rawName, redirectUri, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const clientName = rawName || "Um aplicativo";
  let redirectHost: string | null = null;
  try {
    redirectHost = redirectUri ? new URL(redirectUri).host : null;
  } catch {
    redirectHost = redirectUri;
  }

  async function decide(approve: boolean) {
    setBusy(approve ? "approve" : "deny");
    setError(null);
    const { data, error } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorization_id)
      : await supabase.auth.oauth.denyAuthorization(authorization_id);
    if (error || !data?.redirect_url) {
      setBusy(null);
      setError(
        error?.message ??
          "O servidor não devolveu o endereço de retorno. Volte ao assistente e tente conectar de novo.",
      );
      return;
    }
    window.location.href = data.redirect_url;
  }

  async function switchAccount() {
    try {
      await signOutAndClear(queryClient);
      window.location.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <ConsentShell title={`Conectar ${clientName} ao Cerebrum`}>
      <p>
        {clientName} poderá ler e alterar os seus dados do Cerebrum como se fosse você: tarefas, hábitos,
        finanças, treinos, dieta, metas e compras.
      </p>
      <dl className="space-y-2 rounded-xl bg-muted/50 p-3 text-foreground">
        {email && (
          <div>
            <dt className="text-xs text-muted-foreground">Conta</dt>
            <dd className="break-all">{email}</dd>
          </div>
        )}
        {redirectHost && (
          <div>
            <dt className="text-xs text-muted-foreground">Aplicativo retorna para</dt>
            <dd className="break-all">{redirectHost}</dd>
          </div>
        )}
      </dl>
      <p>O acesso vale só para a sua conta. Sua senha nunca é compartilhada.</p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-2">
        <Button className="w-full" size="lg" disabled={busy !== null} onClick={() => decide(true)}>
          {busy === "approve" ? "Autorizando..." : "Autorizar acesso"}
        </Button>
        <Button variant="outline" className="w-full" size="lg" disabled={busy !== null} onClick={() => decide(false)}>
          {busy === "deny" ? "Cancelando..." : "Cancelar conexão"}
        </Button>
        <button className="w-full pt-1 text-xs underline-offset-4 hover:underline" disabled={busy !== null} onClick={switchAccount}>
          Usar outra conta
        </button>
      </div>
    </ConsentShell>
  );
}
