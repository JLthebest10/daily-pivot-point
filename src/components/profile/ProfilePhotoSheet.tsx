import {
  CircleDot,
  Contrast,
  Grip,
  ImagePlus,
  Maximize2,
  RotateCcw,
  Sun,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { FormSheet, SheetAction, SheetForm, SheetGroup, SheetNote, SheetRow } from "@/components/FormSheet";
import { ParticlePhoto } from "@/components/profile/ParticlePhoto";
import { PhotoFraming } from "@/components/profile/PhotoFraming";
import { Slider } from "@/components/ui/slider";
import {
  AVATAR_LIMITS,
  DEFAULT_AVATAR,
  PHOTO_STYLES,
  keepInside,
  loadPhoto,
  type AvatarSettings,
  type PhotoStyle,
} from "@/lib/avatar-particles";

type Draft = { photo: HTMLCanvasElement; isNew: boolean };
type Adjustment = "size" | "amount" | "dot" | "loose" | "light" | "contrast";

const ADJUSTMENTS: readonly [Adjustment, string, LucideIcon][] = [
  ["size", "Tamanho", Maximize2],
  ["amount", "Quantidade", Grip],
  ["dot", "Pontos", CircleDot],
  ["loose", "Soltura", Wind],
  ["light", "Claridade", Sun],
  ["contrast", "Contraste", Contrast],
];
/** Only what changes something in that style. */
function adjustmentsFor(style: PhotoStyle) {
  if (style === "foto") return ADJUSTMENTS.slice(0, 1);
  return ADJUSTMENTS.filter(([key]) => key !== "loose" || (style !== "circulo" && style !== "constelacao"));
}

const Samples = memo(function Samples({
  photo,
  frame,
  value,
  onChange,
}: {
  photo: HTMLCanvasElement;
  frame: AvatarSettings;
  value: PhotoStyle;
  onChange: (style: PhotoStyle) => void;
}) {
  const samples = useMemo(
    () => PHOTO_STYLES.map(([style, label]) => ({ label, settings: { ...DEFAULT_AVATAR, x: frame.x, y: frame.y, zoom: frame.zoom, style } })),
    [frame.x, frame.y, frame.zoom],
  );
  return (
    <div className="photo-styles" role="group" aria-label="Estilo da foto">
      {samples.map(({ label, settings }) => (
        <button key={label} type="button" aria-pressed={value === settings.style} onClick={() => onChange(settings.style)}>
          <ParticlePhoto photo={photo} settings={settings} size={76} className="size-[76px]" />
          {label}
        </button>
      ))}
    </div>
  );
});

/** Where each person decides how their photo looks. Nothing changes in the app until Save. */
export function ProfilePhotoSheet({
  open,
  onOpenChange,
  name,
  photo,
  settings,
  saving,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  /** The current photo, if any. */
  photo: HTMLCanvasElement | null;
  /** The current choices, if any. */
  settings: AvatarSettings | null;
  saving: boolean;
  onSave: (settings: AvatarSettings, newPhoto: HTMLCanvasElement | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Draft | null>(photo && { photo, isNew: false });
  const [value, setValue] = useState<AvatarSettings>(settings ?? DEFAULT_AVATAR);
  // The photo may still be loading when the sheet opens.
  const current = draft ?? (photo ? { photo, isNew: false } : null);

  // The samples redraw once the framing rests, so dragging stays fluid.
  const [frame, setFrame] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setFrame(value), 220);
    return () => window.clearTimeout(timer);
  }, [value]);

  async function choose(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const next = await loadPhoto(url);
      setDraft({ photo: next, isNew: true });
      setValue((v) => keepInside({ ...v, x: 0.5, y: 0.42, zoom: DEFAULT_AVATAR.zoom }, next.width, next.height));
    } catch {
      toast.error("Não consegui abrir essa foto. Tente outra, em JPG ou PNG.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Foto de perfil">
      <SheetForm
        saving={saving}
        disabled={!current}
        onSubmit={(e) => {
          e.preventDefault();
          if (current && !saving) onSave(value, current.isNew ? current.photo : null);
        }}
      >
        <input
          ref={input}
          type="file"
          accept="image/*"
          aria-label="Escolher foto de perfil"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void choose(file);
            e.target.value = "";
          }}
        />
        {current && (
          <>
            {/* Stays in sight while the controls below are used. */}
            <div className="photo-preview" data-testid="photo-preview">
              <span className="min-w-0 truncate text-[2.25rem] font-bold leading-tight tracking-tight">Olá, {name}</span>
              <div className="shrink-0" style={{ width: value.size, height: value.size }}>
                <ParticlePhoto photo={current.photo} settings={value} size={AVATAR_LIMITS.size[1]} className="size-full" />
              </div>
            </div>
            <SheetGroup className="sheet-padded">
              <div className="flex items-center gap-5">
                <PhotoFraming photo={current.photo} value={value} onChange={setValue} />
                <div className="grid min-w-0 flex-1 gap-1">
                  <span className="text-base font-medium">Zoom</span>
                  <Slider
                    aria-label="Zoom"
                    className="h-11"
                    min={AVATAR_LIMITS.zoom[0]}
                    max={AVATAR_LIMITS.zoom[1]}
                    step={0.05}
                    value={[value.zoom]}
                    onValueChange={([zoom]) =>
                      setValue((v) => keepInside({ ...v, zoom: zoom! }, current.photo.width, current.photo.height))
                    }
                  />
                  <p className="text-sm text-muted-foreground">Arraste a foto até o rosto preencher o círculo.</p>
                </div>
              </div>
            </SheetGroup>
          </>
        )}
        <SheetGroup>
          <SheetAction icon={ImagePlus} onClick={() => input.current?.click()}>
            {current ? "Escolher outra foto" : "Escolher foto da galeria"}
          </SheetAction>
        </SheetGroup>
        {current ? (
          <>
            <SheetGroup className="sheet-padded">
              <Samples
                photo={current.photo}
                frame={frame}
                value={value.style}
                onChange={(style) => setValue((v) => ({ ...v, style }))}
              />
            </SheetGroup>
            <SheetGroup className="photo-adjust">
              {adjustmentsFor(value.style).map(([key, label, icon]) => (
                <SheetRow key={key} icon={icon} label={label}>
                  <Slider
                    aria-label={label}
                    className="h-11"
                    min={key === "size" ? AVATAR_LIMITS.size[0] : 0}
                    max={key === "size" ? AVATAR_LIMITS.size[1] : 100}
                    step={key === "size" ? 2 : 5}
                    value={[value[key]]}
                    onValueChange={([next]) => setValue((v) => ({ ...v, [key]: next! }))}
                  />
                </SheetRow>
              ))}
            </SheetGroup>
            <SheetGroup>
              <SheetAction
                icon={RotateCcw}
                onClick={() => setValue((v) => ({ ...DEFAULT_AVATAR, style: v.style, x: v.x, y: v.y, zoom: v.zoom }))}
              >
                Voltar aos ajustes originais
              </SheetAction>
            </SheetGroup>
          </>
        ) : (
          <SheetNote>Depois de escolher, você enquadra o rosto e decide como a foto aparece na tela Hoje.</SheetNote>
        )}
      </SheetForm>
    </FormSheet>
  );
}
