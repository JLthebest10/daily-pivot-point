import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";

import { PlainSurfaces, Surface } from "@/components/Surface";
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
  return { open, close: () => setOpen(false) };
}

/**
 * A form that rises from the bottom, on a solid ground so it reads well over any background:
 * Cancel and Save stay on top, and the fields are rows in groups (styles: `.form-sheet`).
 */
export function FormSheet({
  open,
  onClose,
  title,
  saving,
  onSubmit,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !v && !saving && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="form-sheet-shade" />
        <DialogPrimitive.Content
          className="form-sheet"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // On a phone, focusing the name would raise the keyboard over the sheet as it rises.
            e.preventDefault();
            const sheet = e.currentTarget as HTMLElement;
            const name = sheet.querySelector<HTMLElement>("[data-autofocus]");
            (window.matchMedia("(pointer: fine)").matches && name ? name : sheet).focus();
          }}
        >
          <PlainSurfaces>
            <form onSubmit={onSubmit}>
              <header>
                <button type="button" className="sheet-cancel" disabled={saving} onClick={onClose}>
                  Cancelar
                </button>
                <DialogPrimitive.Title>{title}</DialogPrimitive.Title>
                <button type="submit" className="sheet-save" disabled={saving}>
                  {saving ? "Salvando…" : "Salvar"}
                </button>
              </header>
              <div className="sheet-body">{children}</div>
            </form>
          </PlainSurfaces>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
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
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Picked value={options.find((o) => o.value === value)?.label ?? value} arrow>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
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
