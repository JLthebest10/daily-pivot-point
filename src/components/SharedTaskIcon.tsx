import { UsersRound } from "lucide-react";

/** Marks a task shared with someone else; same slot and size as the row's other icons. */
export function SharedTaskIcon() {
  return (
    <span
      role="img"
      aria-label="Tarefa compartilhada"
      title="Tarefa compartilhada"
      className="inline-flex size-9 shrink-0 items-center justify-center text-muted-foreground"
    >
      <UsersRound className="size-[18px]" />
    </span>
  );
}
