/**
 * Size and place of each text on Hoje. The app's own values are here (sizes at phone width, the
 * same as `--size` and `--y` in styles.css); what a person changes lives in `profiles.home_layout`.
 */
export type TextPlace = { size: number; x: number; y: number };

export const HOME_TEXTS = {
  greeting: { name: "Olá", size: 38, y: 0 },
  date: { name: "Data", size: 16, y: -7 },
  percent: { name: "Número da roda", size: 42, y: 4 },
  "percent-label": { name: "“do dia”", size: 16, y: -5 },
  productivity: { name: "Produtividade de hoje", size: 15, y: 0 },
  goals: { name: "Objetivos concluídos", size: 13, y: 0 },
  labels: { name: "Hábitos e Tarefas", size: 15, y: 0 },
  counts: { name: "Contagens", size: 21, y: 0 },
  sections: { name: "Títulos das seções", size: 14, y: 0 },
  tasks: { name: "Nome das tarefas", size: 15, y: 0 },
  times: { name: "Horário das tarefas", size: 12, y: 0 },
  weekdays: { name: "Dias da semana", size: 10, y: 0 },
  days: { name: "Dias do calendário", size: 12, y: 0 },
  upcoming: { name: "Próximos compromissos", size: 12, y: 0 },
} as const;

export type HomeTextId = keyof typeof HOME_TEXTS;
/** Only the texts that differ from the app's own. */
export type HomeLayout = Partial<Record<HomeTextId, TextPlace>>;

export const HOME_TEXT_IDS = Object.keys(HOME_TEXTS) as HomeTextId[];
export const MIN_SIZE = 8;
export const maxSize = (id: HomeTextId) => Math.round(Math.max(HOME_TEXTS[id].size * 2.6, 32));
const MAX_MOVE = 400;

export const ownPlace = (id: HomeTextId): TextPlace => ({ size: HOME_TEXTS[id].size, x: 0, y: HOME_TEXTS[id].y });
export const placeOf = (layout: HomeLayout, id: HomeTextId): TextPlace => layout[id] ?? ownPlace(id);

const between = (value: unknown, min: number, max: number, own: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : own;

/** The layout with one text changed; back to the app's own place, the text leaves the layout. */
export function withPlace(layout: HomeLayout, id: HomeTextId, change: Partial<TextPlace>): HomeLayout {
  const own = ownPlace(id);
  const wanted = { ...placeOf(layout, id), ...change };
  const place = {
    size: Math.round(between(wanted.size, MIN_SIZE, maxSize(id), own.size) * 2) / 2,
    x: Math.round(between(wanted.x, -MAX_MOVE, MAX_MOVE, own.x)),
    y: Math.round(between(wanted.y, -MAX_MOVE, MAX_MOVE, own.y)),
  };
  const { [id]: _, ...others } = layout;
  const same = place.size === own.size && place.x === own.x && place.y === own.y;
  return same ? others : { ...others, [id]: place };
}

/** Whatever the account holds, as a layout that is safe to draw. */
export function normalizeHomeLayout(saved: unknown): HomeLayout {
  let layout: HomeLayout = {};
  if (!saved || typeof saved !== "object") return layout;
  for (const id of HOME_TEXT_IDS) {
    const place = (saved as Record<string, unknown>)[id];
    if (place && typeof place === "object") layout = withPlace(layout, id, place as Partial<TextPlace>);
  }
  return layout;
}

export const sameLayout = (a: HomeLayout, b: HomeLayout) =>
  HOME_TEXT_IDS.every((id) => {
    const [p, q] = [placeOf(a, id), placeOf(b, id)];
    return p.size === q.size && p.x === q.x && p.y === q.y;
  });

const variablesOf = (id: HomeTextId, place: TextPlace) => [
  [`--text-${id}`, String(place.size / HOME_TEXTS[id].size)],
  [`--text-${id}-x`, `${place.x}px`],
  [`--text-${id}-y`, `${place.y}px`],
] as const;

export const homeLayoutVariables = (layout: HomeLayout): Record<string, string> =>
  Object.fromEntries(HOME_TEXT_IDS.flatMap((id) => (layout[id] ? variablesOf(id, layout[id]) : [])));

/** Boxes that take their own size from a text. */
const BOXES: Partial<Record<HomeTextId, string>> = {
  tasks: ".day-list",
  times: ".day-list",
  upcoming: "[data-upcoming]",
};

/**
 * What the editor is trying, as rules for the texts alone: on the root, every step of a drag
 * would make the browser work out the style of the whole page again.
 */
export const previewRules = (layout: HomeLayout) =>
  HOME_TEXT_IDS.map((id) => {
    const box = BOXES[id];
    const rules = variablesOf(id, placeOf(layout, id)).map(([name, value]) => `${name}: ${value};`).join(" ");
    return `[data-editing] :is([data-text="${id}"]${box ? `, ${box}` : ""}) { ${rules} }`;
  }).join("\n");

let painted: string[] = [];

/** Puts the account's layout on the page. */
export function applyHomeLayout(value: unknown) {
  const root = document.documentElement.style;
  const vars = homeLayoutVariables(normalizeHomeLayout(value));
  for (const name of painted) if (!(name in vars)) root.removeProperty(name);
  for (const [name, set] of Object.entries(vars)) root.setProperty(name, set);
  painted = Object.keys(vars);
}
