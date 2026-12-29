import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Cerebrum — organize hábitos, treino e finanças" },
      {
        name: "description",
        content:
          "Um painel pessoal para hábitos, treino, finanças, pets, calendário, tarefas e metas. Simples, rápido e com seus dados salvos com segurança.",
      },
      { property: "og:title", content: "Cerebrum — organize hábitos, treino e finanças" },
      {
        property: "og:description",
        content: "Seu sistema operacional pessoal: hábitos, treino, finanças, pets e metas.",
      },
    ],
  }),
  beforeLoad: async () => {
    // Google and Apple come back here with the session in the address: read it before leaving,
    // because the redirect erases it.
    if (/[#&?](access_token|code)=/.test(window.location.hash + window.location.search)) {
      await supabase.auth.getSession().catch(() => null);
    }
    throw redirect({ to: "/hoje", replace: true });
  },
  component: () => null,
});
