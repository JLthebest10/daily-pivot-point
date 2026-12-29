import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ImagePlus, Pencil, PiggyBank, Plus, Target, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId } from "@/lib/db";
import { daysUntil, formatMoneyInput, goalProgress, parseMoney } from "@/lib/money";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  FormSheet,
  SheetDate,
  SheetForm,
  SheetGroup,
  SheetMoney,
  SheetName,
  SheetNote,
  SheetRow,
  SheetText,
} from "@/components/FormSheet";

import { Surface } from "@/components/Surface";
/* ---------------- storage ---------------- */

const MAX_BYTES = 10 * 1024 * 1024;

export async function uploadFinancePhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (file.size > MAX_BYTES) throw new Error("A imagem precisa ter até 10 MB.");
  const uid = await currentUserId();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${uid}/finance/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw new Error("Não foi possível enviar a foto. Tente novamente.");
  return path;
}

export async function removeFinancePhoto(path: string | null | undefined) {
  if (path) await supabase.storage.from("media").remove([path]);
}

export function useSignedUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["signed-url", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  }).data;
}

/* ---------------- cover ---------------- */

function Cover({ path, className }: { path: string | null | undefined; className?: string }) {
  const url = useSignedUrl(path);
  return (
    <div className={cn("relative overflow-hidden rounded-xl bg-muted", className)}>
      {url ? (
        <img src={url} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/15 to-primary/5">
          <PiggyBank className="size-6 text-primary/70" />
        </div>
      )}
    </div>
  );
}

/* ---------------- card ---------------- */

export type GoalItem = {
  id: string;
  name: string;
  target: number;
  saved: number;
  photo_path: string | null;
  date?: string | null;
  note?: string | null;
  done?: boolean;
};

export function GoalCard({
  item,
  onEdit,
  onDelete,
  onAddMoney,
  onToggleDone,
}: {
  item: GoalItem;
  onEdit: () => void;
  onDelete: () => void;
  onAddMoney: () => void;
  onToggleDone?: () => void;
}) {
  const p = goalProgress(item.saved, item.target);
  const days = item.date ? daysUntil(item.date) : null;
  return (
    <li ><Surface className={cn("animate-in fade-in-0 slide-in-from-bottom-1 p-3 duration-300", item.done && "opacity-60")}>
      <div className="flex gap-3">
        <Cover path={item.photo_path} className="size-20 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <p className={cn("min-w-0 flex-1 truncate text-sm font-medium", item.done && "line-through")}>
              {item.name}
            </p>
            <Button variant="ghost" size="icon" className="-mt-1.5 size-8" aria-label="Editar" onClick={onEdit}>
              <Pencil className="size-3.5 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="icon" className="-mr-1.5 -mt-1.5 size-8" aria-label="Excluir" onClick={onDelete}>
              <Trash2 className="size-3.5 text-muted-foreground" />
            </Button>
          </div>
          <p className="num mt-0.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{money(item.saved)}</span> de {money(item.target)}
          </p>
          {item.date && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="size-3" />
              {new Date(`${item.date}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
              {!item.done && days !== null && (
                <span className={cn(days < 0 && "text-overdue")}>
                  {" · "}
                  {days === 0 ? "hoje" : days > 0 ? `faltam ${days} dia(s)` : `passou há ${-days} dia(s)`}
                </span>
              )}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${p.pct}%` }} />
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs">
        <span className="num font-medium">{p.pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
        <span className="num text-muted-foreground">
          {p.excess > 0 ? `+${money(p.excess)} acima da meta` : p.done ? "Meta atingida" : `falta ${money(p.remaining)}`}
        </span>
        <div className="ml-auto flex gap-1.5">
          {onToggleDone && (
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={onToggleDone}>
              {item.done ? "Reabrir" : "Comprado"}
            </Button>
          )}
          <Button size="sm" variant="secondary" className="h-7 px-2 text-xs" onClick={onAddMoney}>
            <Plus className="size-3" /> Guardar
          </Button>
        </div>
      </div>
    </Surface></li>
  );
}

/* ---------------- form ---------------- */

export type GoalFormValues = {
  name: string;
  target: number;
  saved: number;
  photo_path: string | null;
  date?: string;
  note?: string | null;
};

export function GoalFormSheet({
  open,
  onOpenChange,
  title,
  initial,
  withDate,
  targetLabel,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  initial: GoalItem | null;
  withDate?: boolean;
  targetLabel: string;
  onSubmit: (v: GoalFormValues) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [saved, setSaved] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const existingUrl = useSignedUrl(photo);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? "");
    setTarget(initial ? formatMoneyInput(initial.target) : "");
    setSaved(initial ? formatMoneyInput(initial.saved) : "");
    setDate(initial?.date ?? "");
    setNote(initial?.note ?? "");
    setPhoto(initial?.photo_path ?? null);
    setFile(null);
    setPreview(null);
  }, [open, initial]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast.error("Escolha um arquivo de imagem."); return; }
    if (f.size > MAX_BYTES) { toast.error("A imagem precisa ter até 10 MB."); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = parseMoney(target);
    const s = saved.trim() === "" ? 0 : parseMoney(saved);
    if (!name.trim()) { toast.error("Informe o nome."); return; }
    if (t === null || t <= 0) { toast.error("Informe um valor de meta maior que zero."); return; }
    if (s === null || s < 0) { toast.error("O valor guardado não pode ser negativo."); return; }
    if (withDate && !date) { toast.error("Informe a data prevista."); return; }
    setBusy(true);
    try {
      let path = photo;
      if (file) path = await uploadFinancePhoto(file);
      await onSubmit({ name: name.trim(), target: t, saved: s, photo_path: path, date, note: note.trim() || null });
      if (initial?.photo_path && initial.photo_path !== path) await removeFinancePhoto(initial.photo_path);
      onOpenChange(false);
    } catch (err) {
      toast.error((err as Error).message || "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }

  const shown = preview ?? (photo ? existingUrl : null);

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title={title}>
      <SheetForm saving={busy} onSubmit={submit}>
        <SheetName
          label={withDate ? "O que você quer comprar?" : "Para o que você está guardando?"}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <SheetGroup>
          <SheetMoney
            icon={Target}
            label={targetLabel}
            value={target}
            onChange={setTarget}
            required
          />
          <SheetMoney icon={PiggyBank} label="Já guardado" value={saved} onChange={setSaved} />
          {withDate && (
            <SheetRow icon={CalendarDays} label="Data prevista">
              <SheetDate value={date} onChange={(e) => setDate(e.target.value)} />
            </SheetRow>
          )}
        </SheetGroup>
        <SheetGroup className="flex items-center gap-3 sheet-padded">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/50 transition-colors hover:bg-muted"
            aria-label="Escolher foto"
          >
            {shown ? (
              <img src={shown} alt="Prévia" className="size-full object-cover" />
            ) : (
              <ImagePlus className="size-6 text-muted-foreground" />
            )}
          </button>
          <div className="space-y-1.5">
            <p className="font-medium">Foto de capa</p>
            <div className="flex gap-1.5">
              <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                {shown ? "Trocar" : "Escolher"}
              </Button>
              {shown && (
                <Button type="button" size="sm" variant="ghost" onClick={() => { setFile(null); setPreview(null); setPhoto(null); }}>
                  <X className="size-3.5" /> Remover
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Opcional · até 10 MB</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </SheetGroup>
        {withDate && (
          <SheetText label="Observações" value={note} onChange={(e) => setNote(e.target.value)} />
        )}
      </SheetForm>
    </FormSheet>
  );
}

/* ---------------- add money ---------------- */

export function AddMoneyModal({
  item,
  onOpenChange,
  onSubmit,
}: {
  item: GoalItem | null;
  onOpenChange: (v: boolean) => void;
  onSubmit: (newSaved: number) => Promise<void>;
}) {
  const [value, setValue] = useState("");
  useEffect(() => setValue(""), [item]);
  return (
    <FormSheet open={!!item} onOpenChange={onOpenChange} title={`Guardar em ${item?.name ?? ""}`}>
      <SheetForm
        saveLabel="Adicionar"

        onSubmit={async (e) => {
          e.preventDefault();
          const n = parseMoney(value);
          if (n === null || n === 0) { toast.error("Informe um valor."); return; }
          const next = Math.max(0, Math.round(((item?.saved ?? 0) + n) * 100) / 100);
          await onSubmit(next);
          onOpenChange(false);
        }}
      >
        <SheetGroup>
          <SheetMoney icon={PiggyBank} label="Valor" value={value} onChange={setValue} required />
        </SheetGroup>
        <SheetNote>
          Guardado agora: {money(item?.saved ?? 0)}
          {parseMoney(value) ? ` → ${money((item?.saved ?? 0) + (parseMoney(value) ?? 0))}` : ""}
        </SheetNote>
      </SheetForm>
    </FormSheet>
  );
}
