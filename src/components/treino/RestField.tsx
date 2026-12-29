import { useState } from "react";
import { Timer } from "lucide-react";
import { SheetGroup, SheetInput, SheetSegments } from "@/components/FormSheet";

const COMMON = ["45", "60", "90", "120"];

/** Descanso entre as séries: os tempos mais usados ou outro, em segundos. */
export function RestField({ value, onChange }: { value: string; onChange: (sec: string) => void }) {
  const [other, setOther] = useState(!COMMON.includes(value));
  return (
    <SheetGroup>
      <span className="sheet-caption">Descanso entre as séries</span>
      <SheetSegments
        label="Descanso entre as séries"
        value={other ? "other" : value}
        options={[
          ["45", "0:45"],
          ["60", "1:00"],
          ["90", "1:30"],
          ["120", "2:00"],
          ["other", "Outro"],
        ]}
        onChange={(v) => {
          setOther(v === "other");
          if (v !== "other") onChange(v);
        }}
      />
      {other && (
        <SheetInput
          icon={Timer}
          label="Segundos"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 3))}
        />
      )}
    </SheetGroup>
  );
}
