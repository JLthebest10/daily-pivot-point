import { Drawer } from "vaul";
import { useSpringNumber } from "@/components/ui-kit";

/** Small copy of the day's ring, so the progress stays visible while the sheet covers the screen. */
function MiniRing({ value }: { value: number }) {
  const v = Math.min(100, Math.max(0, useSpringNumber(Math.min(100, Math.max(0, value)))));
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="flex shrink-0 items-center gap-2" data-testid="quick-sheet-ring">
      <svg width={36} height={36} viewBox="0 0 36 36" className="-rotate-90" aria-hidden="true">
        <circle cx={18} cy={18} r={r} fill="none" strokeWidth={4} className="stroke-foreground/15" />
        <circle cx={18} cy={18} r={r} fill="none" strokeWidth={4} strokeLinecap="round" className="stroke-primary" strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} />
      </svg>
      <span className="num w-11 text-base font-semibold tracking-tight" aria-label={`Produtividade de hoje: ${Math.round(v)}%`}>
        {Math.round(v)}%
      </span>
    </span>
  );
}

export type QuickCheckItem = { id: string; name: string; checked: boolean };

/** Glass bottom sheet with a quick mark-as-done list, opened over the Hoje screen. */
export function QuickCheckSheet({
  open,
  onOpenChange,
  title,
  items,
  onToggle,
  emptyText,
  productivity,
}: {
  /** Whole-day productivity (0-100), shown live in the sheet header. */
  productivity: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  items: QuickCheckItem[];
  onToggle: (id: string) => void;
  emptyText: string;
}) {
  const done = items.filter((item) => item.checked).length;
  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      // Once the sheet is gone, ask the glass cards to re-read what is behind
      // them (they listen to `resize`), so no ghost of the sheet stays refracted.
      window.setTimeout(() => window.dispatchEvent(new Event("resize")), 380);
    }
  };
  return (
    <Drawer.Root open={open} onOpenChange={handleOpenChange} shouldScaleBackground={false}>
      <Drawer.Portal>
        {/* data-glass-skip: the sheet and its veil never enter the glass cards' picture. */}
        <Drawer.Overlay data-glass-skip="" className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
        <Drawer.Content
          data-glass-skip=""
          data-testid="quick-check-sheet"
          className="quick-sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-[28px] rounded-b-none border border-b-0 outline-hidden will-change-transform"
        >
          <button
            type="button"
            aria-label="Fechar painel"
            onClick={() => handleOpenChange(false)}
            className="mx-auto flex h-8 w-24 shrink-0 items-center justify-center rounded-full border-0 bg-transparent shadow-none backdrop-filter-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="h-1.5 w-11 rounded-full bg-foreground/30" />
          </button>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-6 pb-3">
            <div className="min-w-0">
              <Drawer.Title className="truncate text-lg font-semibold tracking-tight">{title}</Drawer.Title>
              <Drawer.Description className="num text-sm text-muted-foreground">
                {done} de {items.length}
              </Drawer.Description>
            </div>
            <MiniRing value={productivity} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            {items.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">{emptyText}</p>
            ) : (
              <ul>
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border/60 py-1.5 pl-2 last:border-b-0"
                  >
                    <span className="min-w-0">
                      <span
                        data-done={item.checked}
                        className={`quick-check-name relative inline-block max-w-full truncate align-middle text-[15px] ${item.checked ? "text-muted-foreground opacity-70" : ""}`}
                      >
                        {item.name}
                      </span>
                    </span>
                    <button
                      type="button"
                      data-vaul-no-drag
                      aria-pressed={item.checked}
                      aria-label={`${item.checked ? "Desmarcar" : "Concluir"} ${item.name}`}
                      onClick={() => onToggle(item.id)}
                      className="quick-check-hit flex size-11 shrink-0 items-center justify-center rounded-full border-0 bg-transparent shadow-none backdrop-filter-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        data-checked={item.checked}
                        className="quick-check-button relative flex size-8 items-center justify-center rounded-full border text-success"
                      >
                        <svg viewBox="0 0 24 24" className="quick-check-icon size-[18px]" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="quick-check-mark" />
                        </svg>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
