import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/hooks/use-theme";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { applyBackgroundColor } from "@/lib/theme-color";
import { backgroundOverlay, normalizeBackground, ORIGINAL_BACKGROUND, previewBackground, type BackgroundSettings as Settings } from "@/lib/background";
import { systemBackgroundImage } from "@/lib/system-background";
import { useBackgroundImage } from "@/components/PersonalBackground";
import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { SectionTitle } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

type Preset = { id: string; name: string; settings: Settings };
function isSelected(saved: Settings, settings: Settings) {
  const a = normalizeBackground(saved); const b = normalizeBackground(settings);
  return a.kind === b.kind && a.image_path === b.image_path;
}
function SelectedBadge() {
  return <span className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background shadow-[0_0_18px_rgba(255,255,255,0.55)]"><Check className="size-3" strokeWidth={3} />Selecionado</span>;
}
function PresetThumbnail({ preset }: { preset: Preset }) {
  const { dark } = useTheme();
  const settings = normalizeBackground(preset.settings);
  const { data: url } = useBackgroundImage(settings.kind === "image" ? settings.image_path : null);
  const overlay = backgroundOverlay(settings);
  return <div className="relative h-20 overflow-hidden rounded-lg bg-background">
    {settings.kind === "grid" && <img src={systemBackgroundImage(dark)} alt="" width={240} height={80} loading="lazy" className="size-full object-cover" style={{ opacity: settings.opacity / 100, filter: `brightness(${settings.brightness / 100})` }} />}
    {url && <img src={url} alt="" width={240} height={80} loading="lazy" className="size-full object-cover" style={{ opacity: settings.opacity / 100, filter: `brightness(${settings.brightness / 100})` }} />}
    {overlay.alpha > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: overlay.color, opacity: overlay.alpha * settings.opacity / 100 }} />}
  </div>;
}

export function BackgroundSettings() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const qc = useQueryClient();
  const saved = normalizeBackground(profile?.background_settings);
  const savedKey = JSON.stringify(saved);
  const [draft, setDraft] = useState(saved);
  const [name, setName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setDraft(normalizeBackground(profile?.background_settings)); previewBackground(null); }, [savedKey]);
  useEffect(() => () => previewBackground(null), []);
  const presets = useInfiniteQuery({
    queryKey: ["background-presets", profile?.id], enabled: !!profile, initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.from("background_presets").select("id,name,settings").eq("user_id", profile!.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(pageParam, pageParam + 19);
      if (error) throw error;
      return (data ?? []).map((p) => ({ ...p, settings: normalizeBackground(p.settings) }));
    }, getNextPageParam: (last, pages) => last.length === 20 ? pages.reduce((n, page) => n + page.length, 0) : undefined,
  });
  const bank = presets.data?.pages.flat() ?? [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ["background-presets", profile?.id] });
  const store = useMutation({ mutationFn: async ({ title, settings }: { title: string; settings: Settings }) => {
    if (!profile) throw new Error("Sessão expirada");
    const { error } = await supabase.from("background_presets").insert({ user_id: profile.id, name: title, settings });
    if (error) throw error;
  }, onSuccess: invalidate });
  const remove = useMutation({ mutationFn: async (id: string) => {
    const { error } = await supabase.from("background_presets").delete().eq("id", id).eq("user_id", profile!.id);
    if (error) throw error;
  }, onSuccess: invalidate, onError: () => toast.error("Não foi possível excluir o fundo.") });
  const upload = useMutation({ mutationFn: async (file: File) => {
    if (!profile) throw new Error("Sessão expirada");
    if (!file.type.startsWith("image/")) throw new Error("Escolha uma imagem da galeria.");
    if (file.size > 20 * 1024 * 1024) throw new Error("Escolha uma imagem de até 20 MB.");
    let bitmap: ImageBitmap;
    try { bitmap = await createImageBitmap(file); } catch { throw new Error("Não consegui abrir essa imagem. Tente uma foto em JPG, PNG ou WebP."); }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) { bitmap.close(); throw new Error("Não foi possível preparar a imagem."); }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) throw new Error("Não foi possível preparar a imagem.");
    const path = `${profile.id}/backgrounds/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw new Error("Não foi possível enviar a imagem. Tente novamente.");
    const settings: Settings = { ...ORIGINAL_BACKGROUND, kind: "image", image_path: path, color: profile.background_color };
    try { await store.mutateAsync({ title: file.name.replace(/\.[^.]+$/, "").slice(0, 80) || "Meu fundo", settings }); }
    catch (e) { await supabase.storage.from("media").remove([path]); throw e; }
    await update.mutateAsync({ background_settings: settings });
    return settings;
  }, onSuccess: (settings) => { setDraft(settings); toast.success("Fundo salvo na sua biblioteca e aplicado"); }, onError: (e: Error) => toast.error(e.message) });
  const busy = upload.isPending || update.isPending || store.isPending;
  const dirty = JSON.stringify(draft) !== savedKey;
  function preview(next: Settings) { setDraft(next); previewBackground(next); }
  async function activate(settings: Settings) {
    try {
      await update.mutateAsync({ background_settings: settings, ...(settings.color !== undefined ? { background_color: settings.color } : {}) });
      if (settings.color !== undefined) applyBackgroundColor(settings.color);
      previewBackground(null); setDraft(settings); toast.success("Fundo aplicado");
    } catch { previewBackground(null); setDraft(saved); }
  }
  const controls = [
    { key: "brightness", label: "Brilho", help: "Realça ou reduz a luz da imagem.", min: 0, max: 200, unit: "%" },
    { key: "luminosity", label: "Luminosidade", help: "Para a esquerda escurece, para a direita clareia.", min: -100, max: 100, unit: "" },
    { key: "opacity", label: "Opacidade", help: "Quanto menor, mais a imagem some na cor do fundo.", min: 0, max: 100, unit: "%" },
  ] as const;
  const tile = (on: boolean) => cn("relative min-w-0 rounded-xl border p-2", on ? "border-foreground shadow-[0_0_0_1px_var(--foreground),0_0_24px_rgba(255,255,255,0.25)]" : "border-border");
  const onSystem = isSelected(saved, ORIGINAL_BACKGROUND);
  return <div className="space-y-8" data-testid="background-settings">
    <section>
      <SectionTitle>Escolha o fundo</SectionTitle>
      <Surface glass="liquid" className="space-y-3 p-3">
        <input ref={input} type="file" accept="image/*" aria-label="Escolher imagem para o fundo" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload.mutate(file); e.target.value = ""; }} />
        {presets.isError && <p role="alert" className="text-sm">Não foi possível carregar seus fundos. <button className="plain-control underline" onClick={() => void presets.refetch()}>Tentar novamente</button></p>}
        <div className="grid grid-cols-2 gap-3">
          <button className="plain-control flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl outline-1 -outline-offset-1 outline-dashed outline-foreground/35 text-sm font-medium disabled:opacity-50" disabled={!profile || busy} onClick={() => input.current?.click()}>
            {upload.isPending ? <LoaderCircle className="size-6 animate-spin" /> : <ImagePlus className="size-6" strokeWidth={1.5} />}{upload.isPending ? "Enviando" : "Usar uma foto"}
          </button>
          <div className={tile(onSystem)}>
            {onSystem && <SelectedBadge />}
            <button className="plain-control block w-full text-left" aria-label="Aplicar fundo do sistema" aria-pressed={onSystem} disabled={busy} onClick={() => void activate({ ...ORIGINAL_BACKGROUND, color: profile?.background_color })}><PresetThumbnail preset={{ id: "sistema", name: "Cerebrum", settings: ORIGINAL_BACKGROUND }} /><span className="mt-2 flex min-h-9 items-center truncate text-xs font-medium">Original do Cerebrum</span></button>
          </div>
          {bank.map((preset) => {
            const on = isSelected(saved, preset.settings);
            return <div key={preset.id} className={tile(on)}>
              {on && <SelectedBadge />}
              <button className="plain-control block w-full" aria-label={`Aplicar fundo ${preset.name}`} aria-pressed={on} disabled={busy} onClick={() => void activate(preset.settings)}><PresetThumbnail preset={preset} /></button>
              <div className="mt-2 flex min-h-9 items-center gap-1">
                <span className="min-w-0 flex-1 truncate text-xs font-medium">{preset.name}</span>
                <button aria-label={`Excluir fundo ${preset.name}`} className="plain-control flex size-9 shrink-0 items-center justify-center text-muted-foreground" disabled={remove.isPending || busy} onClick={() => { if (window.confirm(`Excluir o fundo “${preset.name}”? O fundo em uso não muda.`)) remove.mutate(preset.id); }}><Trash2 className="size-4" /></button>
              </div>
            </div>;
          })}
        </div>
        {presets.hasNextPage && <Button variant="outline" className="w-full" disabled={presets.isFetchingNextPage} onClick={() => void presets.fetchNextPage()}>Ver mais fundos</Button>}
      </Surface>
      <p className="mt-3 px-1 text-xs text-muted-foreground">Suas fotos ficam só na sua conta.</p>
    </section>

    <section>
      <SectionTitle>Luz do fundo</SectionTitle>
      <Surface glass="liquid" className="space-y-5 px-4 py-4">
        {controls.map(({ key, label, help, min, max, unit }) => <div key={key} className="space-y-2">
          <div className="flex items-baseline justify-between gap-3"><label id={`background-${key}`} className="text-sm font-medium">{label}</label><output className="num text-sm">{draft[key]}{unit}</output></div>
          <Slider aria-labelledby={`background-${key}`} aria-describedby={`background-${key}-help`} min={min} max={max} step={1} value={[draft[key]]} disabled={!profile || busy} onValueChange={([value]) => preview({ ...draft, [key]: value ?? saved[key] })} />
          <p id={`background-${key}-help`} className="text-xs text-muted-foreground">{help}</p>
        </div>)}
        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" disabled={!profile || !dirty || busy} onClick={() => void activate(draft)}>Salvar</Button>
          <Button className="flex-1" variant="outline" disabled={!dirty || busy} onClick={() => { previewBackground(null); setDraft(saved); }}>Desfazer</Button>
        </div>
        <details className="border-t border-border pt-4 text-sm">
          <summary className="cursor-pointer font-medium">Guardar esta combinação</summary>
          <p className="mt-2 text-xs text-muted-foreground">Dê um nome para o fundo com estes ajustes. Ele aparece na lista acima, para usar quando quiser.</p>
          <div className="mt-3 flex gap-2">
            <Input aria-label="Nome da combinação" placeholder="Ex.: Noite escura" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            <Button variant="outline" disabled={!profile || !name.trim() || busy} onClick={async () => {
              try { await store.mutateAsync({ title: name.trim(), settings: { ...draft, color: profile?.background_color ?? null } }); setName(""); toast.success("Combinação guardada"); }
              catch { toast.error("Não foi possível guardar a combinação."); }
            }}>Guardar</Button>
          </div>
        </details>
      </Surface>
    </section>
  </div>;
}
