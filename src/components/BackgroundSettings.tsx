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
  }, onSuccess: invalidate, onError: () => toast.error("Não foi possível excluir o preset.") });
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
    { key: "brightness", label: "Brilho do fundo", min: 0, max: 200, unit: "%" },
    { key: "luminosity", label: "Luminosidade do fundo", min: -100, max: 100, unit: "" },
    { key: "opacity", label: "Opacidade do fundo", min: 0, max: 100, unit: "%" },
  ] as const;
  return <Surface className="space-y-5 px-4 py-4" data-testid="background-settings">
    <div><h3 className="text-sm font-semibold">Fundo personalizado</h3><p className="mt-1 text-xs text-muted-foreground">Escolha uma imagem da galeria. Seus fundos ficam privados na sua conta e acompanham seus dispositivos. Os ajustes abaixo afetam só o fundo, não os textos nem o vidro.</p></div>
    <div className="flex flex-wrap gap-2">
      <Button disabled={!profile || busy} onClick={() => input.current?.click()}>{upload.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}Escolher imagem da galeria</Button>
      <Button variant="outline" disabled={!profile || busy} onClick={() => void activate({ ...ORIGINAL_BACKGROUND, color: profile?.background_color })}>Usar fundo do sistema</Button>
    </div>
    <input ref={input} type="file" accept="image/*" aria-label="Escolher imagem para o fundo" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload.mutate(file); e.target.value = ""; }} />
    {controls.map(({ key, label, min, max, unit }) => <div key={key} className="space-y-2">
      <div className="flex justify-between gap-3"><label id={`background-${key}`} className="text-sm">{label}</label><output className="num text-sm">{draft[key]}{unit}</output></div>
      <Slider aria-labelledby={`background-${key}`} min={min} max={max} step={1} value={[draft[key]]} disabled={!profile || busy} onValueChange={([value]) => preview({ ...draft, [key]: value ?? saved[key] })} />
    </div>)}
    <p className="text-xs text-muted-foreground">Brilho realça ou reduz a luz da imagem. Luminosidade escurece (−) ou clareia (+). Opacidade mistura o fundo com a cor escolhida; 0% esconde a imagem ou as linhas.</p>
    <div className="flex flex-wrap gap-2">
      <Button disabled={!profile || !dirty || busy} onClick={() => void activate(draft)}>Salvar ajustes do fundo</Button>
      <Button variant="outline" disabled={busy} onClick={() => { previewBackground(null); setDraft(saved); }}>Cancelar prévia</Button>
    </div>
    <div className="space-y-3 border-t border-border pt-4">
      <h3 className="text-sm font-semibold">Meus presets de fundo</h3>
      <p className="text-xs text-muted-foreground">Cada imagem escolhida entra na biblioteca. Para guardar outra combinação de ajustes e cor, dê um nome e salve um novo preset.</p>
      <Input aria-label="Nome do preset de fundo" placeholder="Ex.: Tecnológico escuro" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      <Button variant="outline" disabled={!profile || !name.trim() || busy} onClick={async () => {
        try { await store.mutateAsync({ title: name.trim(), settings: { ...draft, color: profile?.background_color ?? null } }); setName(""); toast.success("Preset salvo"); }
        catch { toast.error("Não foi possível salvar o preset."); }
      }}>Salvar como preset</Button>
      {presets.isError && <p role="alert" className="text-sm">Não foi possível carregar seus presets. <button className="underline" onClick={() => void presets.refetch()}>Tentar novamente</button></p>}
      <div className="grid grid-cols-2 gap-3">
        <div className={`relative min-w-0 rounded-xl border p-2 ${isSelected(saved, ORIGINAL_BACKGROUND) ? "border-foreground shadow-[0_0_0_1px_var(--foreground),0_0_24px_rgba(255,255,255,0.25)]" : "border-border"}`}>
          {isSelected(saved, ORIGINAL_BACKGROUND) && <SelectedBadge />}
          <button className="plain-control block w-full text-left" aria-label="Aplicar fundo do sistema" aria-pressed={isSelected(saved, ORIGINAL_BACKGROUND)} disabled={busy} onClick={() => void activate({ ...ORIGINAL_BACKGROUND, color: profile?.background_color })}><PresetThumbnail preset={{ id: "sistema", name: "Sistema", settings: ORIGINAL_BACKGROUND }} /><span className="mt-2 block truncate text-xs font-medium">Sistema</span></button>
          <p className="mt-2 flex min-h-9 items-center text-xs text-muted-foreground">Fundo oficial do Cerebrum</p>
        </div>
        {bank.map((preset) => <div key={preset.id} className={`relative min-w-0 rounded-xl border p-2 ${isSelected(saved, preset.settings) ? "border-foreground shadow-[0_0_0_1px_var(--foreground),0_0_24px_rgba(255,255,255,0.25)]" : "border-border"}`}>
          {isSelected(saved, preset.settings) && <SelectedBadge />}
          <button className="plain-control block w-full text-left" aria-label={`Aplicar fundo ${preset.name}`} aria-pressed={isSelected(saved, preset.settings)} disabled={busy} onClick={() => void activate(preset.settings)}><PresetThumbnail preset={preset} /><span className="mt-2 block truncate text-xs font-medium">{preset.name}</span></button>
          <button aria-label={`Excluir preset ${preset.name}`} className="plain-control mt-2 flex min-h-9 items-center gap-1 text-xs text-muted-foreground" disabled={remove.isPending || busy} onClick={() => { if (window.confirm(`Excluir o preset “${preset.name}”? O fundo em uso não muda.`)) remove.mutate(preset.id); }}><Trash2 className="size-3.5" />Excluir preset</button>
        </div>)}
      </div>
      {presets.hasNextPage && <Button variant="outline" disabled={presets.isFetchingNextPage} onClick={() => void presets.fetchNextPage()}>Ver mais fundos</Button>}
    </div>
  </Surface>;
}
