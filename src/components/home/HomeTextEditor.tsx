import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Plus, Undo2, X } from "lucide-react";
import { toast } from "sonner";

import { Slider } from "@/components/ui/slider";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import {
  HOME_TEXTS,
  MIN_SIZE,
  maxSize,
  normalizeHomeLayout,
  ownPlace,
  placeOf,
  previewRules,
  sameLayout,
  withPlace,
  type HomeLayout,
  type HomeTextId,
} from "@/lib/home-layout";

/** Part of the text that always stays on screen, so it can be picked up again (px). */
const KEEP = 32;
/** This close to where the app puts it, a dragged text snaps there (px). */
const SNAP = 3;

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;

/**
 * Edits the texts of Hoje on the real screen: tap one to choose it, drag it to move it.
 * While it is open, `stage` opens nothing else. What is being tried is only a
 * style sheet (`previewRules`), so the screen itself never renders again.
 */
export function HomeTextEditor({ stage, onClose }: { stage: RefObject<HTMLElement | null>; onClose: () => void }) {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [saved] = useState(() => normalizeHomeLayout(profile?.home_layout));
  const [draft, setDraft] = useState(saved);
  const [past, setPast] = useState<HomeLayout[]>([]);
  const [chosen, setChosen] = useState<HomeTextId | null>(null);
  const [comparing, setComparing] = useState(false);
  const panel = useRef<HTMLElement>(null);
  /** The latest values, for listeners and held buttons. */
  const now = useRef({ draft, chosen, start: draft });
  now.current.chosen = chosen;

  const change = (next: HomeLayout) => {
    now.current.draft = next;
    setComparing(false);
    setDraft(next);
  };
  /** Closes a step: one drag, one slide or one press is one "undo". */
  const step = () => {
    const { draft: end, start } = now.current;
    now.current.start = end;
    if (!sameLayout(start, end)) setPast((steps) => [...steps.slice(-49), start]);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    now.current.start = last;
    change(last);
  };
  const actions = useRef({ change, step });
  actions.current = { change, step };

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    el.dataset.editing = "";
    let drag: { pointer: number; id: HomeTextId; fromX: number; fromY: number; x: number; y: number; min: number; max: number } | null = null;
    let dragged = false;
    let frame = 0;
    let at = { x: 0, y: 0 };

    const pick = (e: MouseEvent) => {
      const direct = (e.target as Element).closest<HTMLElement>("[data-text]");
      if (direct) return direct;
      // Small texts: a tap beside one counts too.
      let best: HTMLElement | null = null;
      let near = 18;
      for (const text of el.querySelectorAll<HTMLElement>("[data-text]")) {
        const r = text.getBoundingClientRect();
        if (!r.width) continue;
        const gap = Math.hypot(
          Math.max(r.left - e.clientX, 0, e.clientX - r.right),
          Math.max(r.top - e.clientY, 0, e.clientY - r.bottom),
        );
        if (gap < near) [best, near] = [text, gap];
      }
      return best;
    };
    const onDown = (e: PointerEvent) => {
      e.stopPropagation();
      dragged = false;
      const text = (e.target as Element).closest<HTMLElement>("[data-text]");
      const id = now.current.chosen;
      if (!text || !id || text.dataset.text !== id || !e.isPrimary || e.button) return;
      const place = placeOf(now.current.draft, id);
      const box = text.getBoundingClientRect();
      drag = {
        pointer: e.pointerId,
        id,
        fromX: e.clientX,
        fromY: e.clientY,
        x: place.x,
        y: place.y,
        min: KEEP - box.right,
        max: window.innerWidth - KEEP - box.left,
      };
      el.setPointerCapture(e.pointerId);
    };
    const draw = () => {
      frame = 0;
      if (!drag) return;
      const own = ownPlace(drag.id);
      const snap = (value: number, home: number) => (Math.abs(value - home) < SNAP ? home : value);
      const dx = Math.min(drag.max, Math.max(drag.min, at.x - drag.fromX));
      actions.current.change(
        withPlace(now.current.draft, drag.id, {
          x: snap(drag.x + dx, own.x),
          y: snap(drag.y + at.y - drag.fromY, own.y),
        }),
      );
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointer) return;
      at = { x: e.clientX, y: e.clientY };
      if (!dragged && Math.hypot(at.x - drag.fromX, at.y - drag.fromY) < 4) return;
      dragged = true;
      frame ||= requestAnimationFrame(draw);
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointer) return;
      if (frame) {
        cancelAnimationFrame(frame);
        draw();
      }
      drag = null;
      actions.current.step();
    };
    const onClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (dragged) {
        dragged = false;
        return;
      }
      const text = pick(e);
      setChosen((text?.dataset.text as HomeTextId | undefined) ?? null);
      if (!text) return;
      // Clear of the bars above and below.
      const box = text.getBoundingClientRect();
      const floor = (panel.current?.getBoundingClientRect().top ?? window.innerHeight) - 24;
      if (box.bottom > floor) window.scrollBy({ top: box.bottom - floor, behavior: "smooth" });
      else if (box.top < 96) window.scrollBy({ top: box.top - 96, behavior: "smooth" });
    };
    const noDrag = (e: Event) => e.preventDefault();

    el.addEventListener("pointerdown", onDown, true);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("dragstart", noDrag);
    return () => {
      delete el.dataset.editing;
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("dragstart", noDrag);
    };
  }, [stage]);

  const nudge = (by: { size?: number; x?: number; y?: number }) => () => {
    const { chosen: id, draft: layout } = now.current;
    if (!id) return;
    const place = placeOf(layout, id);
    change(withPlace(layout, id, { size: place.size + (by.size ?? 0), x: place.x + (by.x ?? 0), y: place.y + (by.y ?? 0) }));
  };
  const reset = (layout: HomeLayout) => {
    change(layout);
    step();
  };

  async function save() {
    try {
      await update.mutateAsync({ home_layout: Object.keys(draft).length ? draft : null });
      toast.success("Textos da aba Hoje salvos");
      onClose();
    } catch {
      /* the profile update says what went wrong; the changes stay on screen */
    }
  }

  const place = chosen && placeOf(draft, chosen);
  const own = chosen && ownPlace(chosen);
  const moved = place && own ? { x: place.x - own.x, y: place.y - own.y } : { x: 0, y: 0 };
  return createPortal(
    <>
      <style>{previewRules(comparing ? {} : draft)}</style>
      {chosen && (
        <style>{`[data-editing] [data-text="${chosen}"] { outline: 1.5px dashed var(--success); outline-offset: 1px; border-radius: 3px; touch-action: none; cursor: move; }`}</style>
      )}
      <div className="text-editor text-editor-top" role="toolbar" aria-label="Editar textos da aba Hoje">
        <button type="button" disabled={update.isPending} onClick={onClose}>Cancelar</button>
        <button type="button" aria-label="Desfazer" disabled={past.length === 0} onClick={undo}><Undo2 /></button>
        <button type="button" aria-pressed={comparing} onClick={() => setComparing(!comparing)}>Original</button>
        <button
          type="button"
          data-main
          disabled={!profile || update.isPending || sameLayout(draft, saved)}
          onClick={() => void save()}
        >
          {update.isPending ? "Salvando" : "Salvar"}
        </button>
      </div>
      <section ref={panel} className="text-editor text-editor-panel" aria-label="Ajustar texto">
        {chosen && place ? (
          <>
            <div>
              <h2>{HOME_TEXTS[chosen].name}</h2>
              <button type="button" disabled={!draft[chosen]} onClick={() => reset(withPlace(draft, chosen, ownPlace(chosen)))}>Voltar ao original</button>
              <button type="button" aria-label="Fechar" onClick={() => setChosen(null)}><X /></button>
            </div>
            <div>
              <Hold label="Diminuir a letra" onStep={nudge({ size: -1 })} onEnd={step}><Minus /></Hold>
              <Slider
                aria-label="Tamanho da letra"
                className="h-11"
                min={MIN_SIZE}
                max={maxSize(chosen)}
                step={0.5}
                value={[place.size]}
                onValueChange={([size]) => size && change(withPlace(draft, chosen, { size }))}
                onValueCommit={step}
              />
              <Hold label="Aumentar a letra" onStep={nudge({ size: 1 })} onEnd={step}><Plus /></Hold>
              <output className="num">{String(place.size).replace(".", ",")} px</output>
            </div>
            <div>
              <Hold label="Mover para a esquerda" onStep={nudge({ x: -1 })} onEnd={step}><ArrowLeft /></Hold>
              <Hold label="Mover para cima" onStep={nudge({ y: -1 })} onEnd={step}><ArrowUp /></Hold>
              <Hold label="Mover para baixo" onStep={nudge({ y: 1 })} onEnd={step}><ArrowDown /></Hold>
              <Hold label="Mover para a direita" onStep={nudge({ x: 1 })} onEnd={step}><ArrowRight /></Hold>
              <p className="num">
                {moved.x || moved.y ? `${signed(moved.x)} lado · ${signed(moved.y)} altura` : "no lugar original"}
              </p>
            </div>
          </>
        ) : (
          <>
            <p>Toque em um texto da tela para mudar o tamanho. Depois, arraste para mudar de lugar.</p>
            <button type="button" disabled={Object.keys(draft).length === 0} onClick={() => reset({})}>Voltar tudo ao original</button>
          </>
        )}
      </section>
    </>,
    document.body,
  );
}

/** One step per tap; held down, it keeps going. */
function Hold({ label, onStep, onEnd, children }: { label: string; onStep: () => void; onEnd: () => void; children: React.ReactNode }) {
  const run = useRef({ onStep, onEnd });
  run.current = { onStep, onEnd };
  const timers = useRef({ wait: 0, beat: 0 });
  const stop = () => {
    if (!timers.current.wait) return;
    window.clearTimeout(timers.current.wait);
    window.clearInterval(timers.current.beat);
    timers.current = { wait: 0, beat: 0 };
    run.current.onEnd();
  };
  useEffect(() => () => {
    window.clearTimeout(timers.current.wait);
    window.clearInterval(timers.current.beat);
  }, []);
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button || timers.current.wait) return;
        run.current.onStep();
        timers.current.wait = window.setTimeout(() => {
          timers.current.beat = window.setInterval(() => run.current.onStep(), 60);
        }, 380);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // From the keyboard there is no pointer.
        if (e.detail !== 0) return;
        run.current.onStep();
        run.current.onEnd();
      }}
    >
      {children}
    </button>
  );
}
