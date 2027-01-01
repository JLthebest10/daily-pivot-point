import { useState } from "react";
import { ArrowLeft, Ban, Search } from "lucide-react";
import { MANNEQUINS, mannequinCover, type Mannequin } from "@/lib/mannequins";
import { MUSCLE_GROUPS, normalizeName } from "@/lib/training";
import { SheetAction, SheetGroup } from "@/components/FormSheet";
import { searchKeys } from "@/lib/search-keys";

/** Todos os bonecos, por músculo, para escolher o que faz o movimento do exercício. */
export function MannequinPicker({
  current,
  onPick,
  onBack,
}: {
  current: string | undefined;
  /** `null` = sem boneco. */
  onPick: (mannequin: Mannequin | null) => void;
  onBack: () => void;
}) {
  const [q, setQ] = useState("");
  const wanted = normalizeName(q);
  const found = MANNEQUINS.filter((m) =>
    normalizeName([m.name, m.group, ...m.aka].join(" ")).includes(wanted),
  );
  return (
    <div className="grid gap-3.5">
      <SheetGroup>
        <SheetAction icon={ArrowLeft} onClick={onBack}>
          Voltar
        </SheetAction>
      </SheetGroup>
      <SheetGroup>
        <div className="sheet-row tr-search">
          <Search aria-hidden="true" />
          <input
            {...searchKeys}
            type="search"
            aria-label="Buscar boneco"
            placeholder="Buscar movimento"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </SheetGroup>
      {found.length === 0 && <p className="sheet-note">Nenhum boneco com esse nome.</p>}
      {MUSCLE_GROUPS.map((group) => {
        const list = found.filter((m) => m.group === group);
        return (
          list.length > 0 && (
            <section key={group} className="grid gap-2">
              <h3 className="sheet-heading">{group}</h3>
              <ul className="tr-pick">
                {list.map((m) => (
                  <li key={m.key}>
                    <button
                      type="button"
                      aria-pressed={m.key === current}
                      onClick={() => onPick(m)}
                    >
                      <img src={mannequinCover(m.key)} alt="" loading="lazy" />
                      <span>{m.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
      {current && (
        <SheetGroup>
          <SheetAction icon={Ban} onClick={() => onPick(null)}>
            Deixar sem boneco
          </SheetAction>
        </SheetGroup>
      )}
    </div>
  );
}
