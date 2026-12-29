import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Dumbbell, Layers, Repeat, Trash2, Video, Wrench } from "lucide-react";
import { toast } from "sonner";
import { currentUserId, db } from "@/lib/db";
import {
  MAX_MEDIA_MB,
  MUSCLE_GROUPS,
  findDuplicate,
  mediaKind,
  type LibraryExercise,
} from "@/lib/training";
import { Button } from "@/components/ui/button";
import {
  SheetAction,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetName,
  SheetRow,
  SheetSelect,
  SheetText,
} from "@/components/FormSheet";
import { deleteExerciseMedia, uploadExerciseMedia, useMediaUrl } from "./ExerciseMedia";
import { RestField } from "./RestField";

export const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground";

/** Cadastro/edição de um exercício da biblioteca (com imagem ou vídeo). */
export function ExerciseForm({
  initial,
  library,
  onSaved,
  onUseExisting,
  submitLabel = "Salvar",
  initialName = "",
  note,
}: {
  initial?: LibraryExercise;
  library: LibraryExercise[];
  onSaved: (ex: LibraryExercise) => void | Promise<void>;
  onUseExisting?: (ex: LibraryExercise) => void;
  submitLabel?: string;
  initialName?: string;
  note?: string;
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    name: initial?.name ?? initialName,
    muscle_group: initial?.muscle_group ?? "",
    equipment: initial?.equipment ?? "",
    description: initial?.description ?? "",
    default_sets: String(initial?.default_sets ?? 3),
    default_reps: initial?.default_reps ?? "10",
    default_rest_sec: String(initial?.default_rest_sec ?? 60),
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeMedia, setRemoveMedia] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"" | "upload" | "save">("");
  const [uploading, setUploading] = useState(false);
  // upload começa assim que o arquivo é escolhido; salvar só aguarda terminar
  const uploadRef = useRef<{ file: File; promise: Promise<string> } | null>(null);
  const savedRef = useRef(false);

  // fechou sem salvar: apaga o arquivo enviado
  useEffect(
    () => () => {
      if (!savedRef.current) discardPending();
    },
    [],
  );

  function discardPending() {
    const pending = uploadRef.current;
    uploadRef.current = null;
    if (pending) pending.promise.then((p) => deleteExerciseMedia(p)).catch(() => undefined);
  }

  function startUpload(picked: File) {
    const kind = mediaKind(picked)!;
    discardPending();
    setUploading(true);
    const promise = uploadExerciseMedia(picked, kind);
    const entry = { file: picked, promise };
    uploadRef.current = entry;
    promise
      .catch(() => {
        if (uploadRef.current === entry) {
          toast.error("Não foi possível enviar a mídia. Verifique a internet e tente de novo.");
          uploadRef.current = null;
          setFile(null);
          setPreview(null);
        }
      })
      .finally(() => {
        if (uploadRef.current === entry || !uploadRef.current) setUploading(false);
      });
  }

  const dup = !initial ? findDuplicate(library, f.name) : undefined;
  const fileKind = file ? mediaKind(file) : null;
  const stored = useMediaUrl(initial?.media_path);
  const hasStored = !!initial?.media_path && !removeMedia && !file;
  const shown =
    preview && fileKind
      ? { url: preview, kind: fileKind }
      : hasStored
        ? { url: stored.data, kind: initial.media_type }
        : null;

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!mediaKind(picked)) {
      toast.error("Formato não suportado. Use imagem ou vídeo.");
      return;
    }
    if (picked.size > MAX_MEDIA_MB * 1024 * 1024) {
      toast.error(`Arquivo muito grande (máx. ${MAX_MEDIA_MB} MB).`);
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
    setRemoveMedia(false);
    startUpload(picked);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || busy) return;
    setBusy(true);
    try {
      let media_path = initial?.media_path ?? null;
      let media_type = initial?.media_type ?? null;
      const oldPath = initial?.media_path ?? null;
      if (file && fileKind) {
        setStage("upload");
        if (!uploadRef.current || uploadRef.current.file !== file) startUpload(file);
        media_path = await uploadRef.current!.promise;
        media_type = fileKind;
        // mostra a mídia na hora usando o arquivo local, sem baixar de novo
        if (preview) qc.setQueryData(["media-url", media_path], preview);
      } else if (removeMedia) {
        media_path = null;
        media_type = null;
      }
      const values = {
        name: f.name.trim(),
        muscle_group: f.muscle_group || null,
        equipment: f.equipment.trim() || null,
        description: f.description.trim() || null,
        default_sets: Math.max(1, Number(f.default_sets) || 3),
        default_reps: f.default_reps.trim() || "10",
        default_rest_sec: Math.max(0, Number(f.default_rest_sec) || 0),
        media_path,
        media_type,
      };
      setStage("save");
      const q = initial
        ? db.from("exercise_library").update(values).eq("id", initial.id)
        : db.from("exercise_library").insert({ ...values, user_id: await currentUserId() });
      const { data, error } = await q.select().single();
      if (error) throw error;
      savedRef.current = true;
      uploadRef.current = null;
      // apaga a mídia antiga em segundo plano
      if (oldPath && oldPath !== media_path) void deleteExerciseMedia(oldPath);
      if (initial && initial.name !== values.name) {
        // mantém o nome igual nos treinos que usam este exercício
        await db.from("exercises").update({ name: values.name }).eq("library_id", initial.id);
        void qc.invalidateQueries({ queryKey: ["exercises"] });
      }
      // atualiza a lista na hora, sem esperar nova consulta
      qc.setQueriesData<LibraryExercise[]>({ queryKey: ["exercise_library"] }, (rows) => {
        if (!rows) return rows;
        const saved = data as LibraryExercise;
        return initial ? rows.map((r) => (r.id === saved.id ? saved : r)) : [...rows, saved];
      });
      void qc.invalidateQueries({ queryKey: ["exercise_library"] });
      await onSaved(data as LibraryExercise);
    } catch (err) {
      const msg = (err as Error).message || "";
      toast.error(
        /exceeded|too large|413/i.test(msg)
          ? "Arquivo grande demais para enviar."
          : `Não foi possível salvar. ${msg}`,
      );
    } finally {
      setBusy(false);
      setStage("");
    }
  }

  return (
    <SheetForm onSubmit={submit} saving={busy} saveLabel={submitLabel}>
      <button
        type="button"
        className="tr-media tr-media-empty tr-drop"
        onClick={() => fileRef.current?.click()}
      >
        {shown?.url &&
          (shown.kind === "video" ? (
            <video src={`${shown.url}#t=0.1`} muted loop playsInline autoPlay />
          ) : (
            <img src={shown.url} alt="" />
          ))}
        {shown ? (
          <span className="tr-swap">Trocar</span>
        ) : (
          <>
            <Video aria-hidden="true" />
            Escolher vídeo ou foto
            <small>Um vídeo curto do movimento · até {MAX_MEDIA_MB} MB</small>
          </>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={pick}
      />
      {file && (
        <p className="sheet-note" aria-live="polite">
          {stage === "upload"
            ? "Enviando a mídia. Já vai salvar."
            : uploading
              ? "Enviando a mídia. Você pode continuar preenchendo."
              : "Mídia enviada"}
        </p>
      )}
      <SheetName
        label="Nome do exercício"
        value={f.name}
        onChange={(e) => setF({ ...f, name: e.target.value })}
        required
      />
      {dup && (
        <SheetGroup className="sheet-padded text-sm">
          <p>
            Já existe <strong>{dup.name}</strong> na sua biblioteca.
          </p>
          {onUseExisting && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="mt-2"
              onClick={() => onUseExisting(dup)}
            >
              Usar o existente
            </Button>
          )}
        </SheetGroup>
      )}

      <SheetGroup>
        <SheetRow icon={Dumbbell} label="Grupo muscular">
          <SheetSelect
            value={f.muscle_group}
            options={[{ value: "", label: "Escolher" }, ...MUSCLE_GROUPS]}
            onChange={(v) => setF({ ...f, muscle_group: v })}
          />
        </SheetRow>
        <SheetInput
          icon={Wrench}
          label="Equipamento"
          placeholder="Halteres"
          value={f.equipment}
          onChange={(e) => setF({ ...f, equipment: e.target.value })}
        />
      </SheetGroup>
      <SheetGroup>
        <SheetInput
          icon={Layers}
          label="Séries"
          inputMode="numeric"
          value={f.default_sets}
          onChange={(e) => setF({ ...f, default_sets: e.target.value.replace(/\D/g, "") })}
        />
        <SheetInput
          icon={Repeat}
          label="Repetições"
          placeholder="8-12"
          value={f.default_reps}
          onChange={(e) => setF({ ...f, default_reps: e.target.value })}
        />
      </SheetGroup>
      <RestField
        value={f.default_rest_sec}
        onChange={(sec) => setF({ ...f, default_rest_sec: sec })}
      />
      <SheetText
        label="Instruções"
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })}
      />
      {(hasStored || file) && (
        <SheetGroup>
          <SheetAction
            icon={Trash2}
            danger
            onClick={() => {
              discardPending();
              setUploading(false);
              setFile(null);
              setPreview(null);
              setRemoveMedia(true);
            }}
          >
            Remover {(file ? fileKind : initial?.media_type) === "video" ? "vídeo" : "foto"}
          </SheetAction>
        </SheetGroup>
      )}
      {note && <p className="sheet-note">{note}</p>}
    </SheetForm>
  );
}
