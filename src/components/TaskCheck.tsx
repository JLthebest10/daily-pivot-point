import { tapHaptic } from "@/lib/tap-haptic";

/** The round check that fills green (styles: `.day-check`, inside a `.day-list`). */
export function TaskCheck({
  title,
  done,
  onClick,
}: {
  title: string;
  done: boolean;
  onClick: () => void;
}) {
  return (
    <button
      ref={tapHaptic}
      type="button"
      aria-label={`${done ? "Desmarcar" : "Concluir"} ${title}`}
      aria-pressed={done}
      onClick={onClick}
      className="day-check"
    >
      <i aria-hidden="true" />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </button>
  );
}
