import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronDown, type LucideIcon } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { MoneyInput } from "@/components/finance/MoneyInput";
import { PlainSurfaces, Surface } from "@/components/Surface";
import { WEEKDAYS } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Matches the closing animation of `.form-sheet`. */
const CLOSING = 220;

/** Lets a sheet slide away before the page drops it. */
export function useSheet(onClosed: () => void) {
  const [open, setOpen] = useState(true);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => closed.current(), CLOSING);
    return () => window.clearTimeout(timer);
  }, [open]);
  return { open, onOpenChange: setOpen };
}

type Frame = { slot: HTMLElement | null; saving: { current: boolean } };
const SheetFrame = createContext<Frame>({ slot: null, saving: { current: false } });

/**
 * The app's window: rises from the bottom on a solid ground, so it reads well over any background.
 * Close and Save stay on top (Save comes from the `SheetForm` inside), and fields are rows in groups.
 */
export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  closeLabel = "Cancelar",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** "Fechar" where there is nothing to cancel. */
  closeLabel?: string;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const saving = useRef(false);
  const frame = useMemo(() => ({ slot, saving }), [slot]);
  // Pages clear what they were editing as they close: keep the last content while it slides away.
  const content = useRef({ title, description, closeLabel, children });
  if (open) content.current = { title, description, closeLabel, children };
  const shown = content.current;
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(v) => (v || !saving.current) && onOpenChange(v)}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="form-sheet-shade" />
        <DialogPrimitive.Content
          className="form-sheet"
          {...(shown.description ? {} : { "aria-describedby": undefined })}
          onOpenAutoFocus={(e) => {
            // On a phone, focusing a field would raise the keyboard over the sheet as it rises.
            e.preventDefault();
            const sheet = e.currentTarget as HTMLElement;
            const field = sheet.querySelector<HTMLElement>(
              '.sheet-body :is(input:not([type="date"], [type="time"], [type="file"], [type="checkbox"]), textarea)',
            );
            (window.matchMedia("(pointer: fine)").matches && field ? field : sheet).focus();
          }}
        >
          <PlainSurfaces>
            <SheetFrame.Provider value={frame}>
              <div className="sheet-frame">
                <header>
                  <DialogPrimitive.Close className="sheet-cancel">
                    {shown.closeLabel}
                  </DialogPrimitive.Close>
                  <DialogPrimitive.Title>{shown.title}</DialogPrimitive.Title>
                  <div ref={setSlot} className="justify-self-end" />
                </header>
                <div className="sheet-body">
                  {shown.description && (
                    <DialogPrimitive.Description className="sheet-note">
                      {shown.description}
                    </DialogPrimitive.Description>
                  )}
                  {shown.children}
                </div>
              </div>
            </SheetFrame.Provider>
          </PlainSurfaces>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** The form inside a `FormSheet`: its Save button sits in the sheet's header. */
export function SheetForm({
  onSubmit,
  saving = false,
  disabled = false,
  saveLabel = "Salvar",
  children,
}: {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Also keeps the sheet open until the save ends. */
  saving?: boolean;
  disabled?: boolean;
  saveLabel?: string;
  children: ReactNode;
}) {
  const id = useId();
  const frame = useContext(SheetFrame);
  useEffect(() => {
    const { saving: busy } = frame;
    busy.current = saving;
    return () => {
      busy.current = false;
    };
  }, [frame, saving]);
  return (
    <form id={id} onSubmit={onSubmit}>
      {children}
      {frame.slot &&
        createPortal(
          <button type="submit" form={id} className="sheet-save" disabled={saving || disabled}>
            {saving ? "Salvando…" : saveLabel}
          </button>,
          frame.slot,
        )}
    </form>
  );
}

export function SheetGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <Surface className={cn("sheet-group", className)}>{children}</Surface>;
}

/** One field: icon and name on the left, value on the right. The whole row is the touch target. */
export function SheetRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <label className="sheet-row">
      <Icon aria-hidden="true" />
      <span className="sheet-label">{label}</span>
      {children}
    </label>
  );
}

/**
 * Shows a value in our own words, with the phone's own picker, invisible, over the whole row.
 * Safari gives date and time fields a width of their own, and shows nothing while they are empty.
 */
function Picked({ value, empty, arrow, children }: { value: string; empty?: boolean; arrow?: boolean; children: ReactNode }) {
  return (
    <span className="sheet-value" data-empty={empty || undefined}>
      <span aria-hidden="true" className="truncate">
        {value}
      </span>
      {arrow && <ChevronDown aria-hidden="true" />}
      {children}
    </span>
  );
}

export function SheetDate({ value, ...props }: { value: string } & ComponentProps<"input">) {
  const text = value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" })
    : "Escolher";
  return (
    <Picked value={text} empty={!value}>
      <input type="date" value={value} {...props} />
    </Picked>
  );
}

export function SheetMonth({ value, ...props }: { value: string } & ComponentProps<"input">) {
  const text = /^\d{4}-\d{2}$/.test(value)
    ? new Date(`${value}-01T12:00:00`).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      })
    : value || "Escolher";
  return (
    <Picked value={text} empty={!value}>
      <input type="month" value={value} {...props} />
    </Picked>
  );
}

export function SheetTime({ value, ...props }: { value: string } & ComponentProps<"input">) {
  return (
    <Picked value={value ? value.slice(0, 5) : "Escolher"} empty={!value}>
      <input type="time" value={value} {...props} />
    </Picked>
  );
}

export function SheetSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly (string | { value: string; label: string })[];
  onChange: (value: string) => void;
}) {
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <Picked value={items.find((o) => o.value === value)?.label ?? value} empty={!value} arrow>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {items.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Picked>
  );
}

export function SheetSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <input
      type="checkbox"
      role="switch"
      className="sheet-switch"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
}

/** What the thing is called: the first and largest field. */
export function SheetName({ label, ...props }: { label: string } & ComponentProps<"input">) {
  return (
    <SheetGroup>
      <input className="sheet-name" aria-label={label} placeholder={label} {...props} />
    </SheetGroup>
  );
}

export function SheetInput({
  icon,
  label,
  ...props
}: { icon: LucideIcon; label: string } & ComponentProps<"input">) {
  return (
    <SheetRow icon={icon} label={label}>
      <input {...props} />
    </SheetRow>
  );
}

export function SheetMoney({
  icon,
  label,
  ...props
}: { icon: LucideIcon; label: string } & Omit<ComponentProps<typeof MoneyInput>, "bare">) {
  return (
    <SheetRow icon={icon} label={`${label} (R$)`}>
      <MoneyInput bare {...props} />
    </SheetRow>
  );
}

/** Longer text. `caption` keeps the name on screen once there is text in it. */
export function SheetText({
  label,
  caption,
  rows = 2,
  ...props
}: { label: string; caption?: boolean } & ComponentProps<"textarea">) {
  return (
    <SheetGroup>
      {caption && <span className="sheet-caption">{label}</span>}
      <textarea rows={rows} aria-label={label} placeholder={label} {...props} />
    </SheetGroup>
  );
}

/** Options side by side, for the few cases where seeing them all matters. */
export function SheetSegments<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="sheet-segments" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function SheetDays({
  value,
  onChange,
}: {
  value: number[];
  onChange: (days: number[]) => void;
}) {
  return (
    <div className="sheet-days" role="group" aria-label="Dias da semana">
      {WEEKDAYS.map((day, i) => (
        <button
          key={day}
          type="button"
          aria-label={day}
          aria-pressed={value.includes(i)}
          onClick={() =>
            onChange(value.includes(i) ? value.filter((d) => d !== i) : [...value, i].sort())
          }
        >
          {day[0]}
        </button>
      ))}
    </div>
  );
}

/** A row that does something instead of holding a value. */
export function SheetAction({
  icon: Icon,
  danger,
  children,
  ...props
}: { icon: LucideIcon; danger?: boolean; children: ReactNode } & ComponentProps<"button">) {
  return (
    <button type="button" className="sheet-action" data-danger={danger || undefined} {...props}>
      <Icon aria-hidden="true" />
      {children}
    </button>
  );
}

export function SheetNote({ children }: { children: ReactNode }) {
  return <p className="sheet-note">{children}</p>;
}
