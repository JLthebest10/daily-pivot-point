import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { applyGlassOpacity, DEFAULT_GLASS_OPACITY, normalizeGlassOpacity } from "@/lib/theme-color";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

import { Surface } from "@/components/Surface";
export function GlassOpacitySettings() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const saved = normalizeGlassOpacity(profile?.glass_opacity);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const [value, setValue] = useState(saved);
  useEffect(() => setValue(saved), [saved]);
  useEffect(() => () => applyGlassOpacity(savedRef.current), []);

  function preview(next: number) {
    const opacity = normalizeGlassOpacity(next);
    setValue(opacity);
    applyGlassOpacity(opacity);
  }

  return (
    <Surface glass="liquid" className="space-y-4 px-4 py-4" data-testid="glass-settings">
      <div className="flex items-center justify-between gap-3">
        <label id="glass-opacity-label" className="text-sm font-medium">Opacidade do vidro</label>
        <output className="num text-sm font-semibold" aria-live="polite">{value}%</output>
      </div>
      <p id="glass-opacity-help" className="text-xs text-muted-foreground">Quanto menor, mais o fundo aparece através dos cartões. Os textos não mudam.</p>
      <Slider aria-labelledby="glass-opacity-label" aria-describedby="glass-opacity-help" min={0} max={100} step={1} value={[value]} disabled={!profile || update.isPending} onValueChange={([next]) => preview(next ?? DEFAULT_GLASS_OPACITY)} />
      <div className="flex justify-between text-xs text-muted-foreground"><span>Transparente</span><span>Opaco</span></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" className="flex-1" disabled={!profile || value === saved || update.isPending} onClick={async () => {
          try { await update.mutateAsync({ glass_opacity: value }); toast.success("Opacidade do vidro salva"); }
          catch { applyGlassOpacity(saved); setValue(saved); }
        }}>Salvar</Button>
        <Button className="flex-1" variant="outline" disabled={update.isPending} onClick={() => preview(DEFAULT_GLASS_OPACITY)}>Restaurar padrão</Button>
      </div>
    </Surface>
  );
}