import type { ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Cabeçalho das telas de dentro do Treino: voltar, título e o que se pode fazer. */
export function TrainingHeader({
  back,
  title,
  subtitle,
  action,
}: {
  back: LinkProps;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <Button asChild size="icon" className="size-11 shrink-0 rounded-full">
        <Link {...back} aria-label="Voltar">
          <ChevronLeft className="size-5!" />
        </Link>
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="break-words text-[1.75rem] font-bold leading-[1.15] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
