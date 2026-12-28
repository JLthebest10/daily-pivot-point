import { createFileRoute, redirect } from "@tanstack/react-router";
import { ProductivityHistory } from "@/components/home/ProductivityHistory";

export const Route = createFileRoute("/_authenticated/produtividade")({
  beforeLoad: () => {
    throw redirect({ to: "/hoje", search: { history: true }, replace: true });
  },
  head: () => ({
    meta: [
      { title: "Histórico de produtividade — Cerebrum" },
      {
        name: "description",
        content: "Veja sua produtividade diária em anéis, mês a mês, no Cerebrum.",
      },
      { property: "og:title", content: "Histórico de produtividade — Cerebrum" },
      { property: "og:description", content: "Seus anéis de produtividade diária no Cerebrum." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductivityHistory,
});
