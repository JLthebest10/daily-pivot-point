import { normalizeName, type LibraryExercise } from "./training";

/** Os bonecos animados do app: um vídeo curto por exercício, em `public/exercicios/<key>.mp4` (e `.webp`, a capa). */
export type Mannequin = {
  key: string;
  name: string;
  group: string;
  equipment: string;
  /** Outros nomes. O nome do exercício combina quando tem todas as palavras de um deles. */
  aka: string[];
};

const m = (key: string, name: string, group: string, equipment: string, ...aka: string[]) =>
  ({ key, name, group, equipment, aka }) satisfies Mannequin;

export const MANNEQUINS: readonly Mannequin[] = [
  m("supino_reto", "Supino reto", "Peito", "Barra", "supino"),
  m(
    "supino_inclinado",
    "Supino inclinado com halteres",
    "Peito",
    "Halteres",
    "supino inclinado",
    "supino inclinada",
  ),
  m(
    "supino_vertical",
    "Supino vertical na máquina",
    "Peito",
    "Máquina",
    "supino vertical",
    "supino maquina",
    "supino sentado",
    "supino sentado maquina",
    "chest press",
  ),
  m("crucifixo", "Crucifixo com halteres", "Peito", "Halteres", "crucifixo"),
  m("voador", "Voador", "Peito", "Máquina", "peck deck", "pec deck", "crucifixo maquina"),
  m(
    "crossover",
    "Crossover na polia alta",
    "Peito",
    "Cabo",
    "crossover",
    "cross over",
    "crucifixo cabo",
    "crucifixo polia",
  ),
  m(
    "flexao",
    "Flexão de braço",
    "Peito",
    "Peso do corpo",
    "flexao",
    "flexao braco",
    "flexao bracos",
    "flexoes",
    "push up",
  ),
  m(
    "puxada_frente",
    "Puxada alta",
    "Costas",
    "Cabo",
    "puxada",
    "puxada frente",
    "puxador",
    "pulley frente",
    "pulley costas",
  ),
  m(
    "pulldown",
    "Pulldown",
    "Costas",
    "Cabo",
    "pull down",
    "pulldown polia",
    "pulldown barra",
    "puxada bracos estendidos",
    "puxada bracos esticados",
  ),
  m(
    "remada_baixa",
    "Remada baixa",
    "Costas",
    "Cabo",
    "remada cabo",
    "remada sentada",
    "remada triangulo",
    "remada polia",
  ),
  m("remada_curvada", "Remada curvada", "Costas", "Barra", "remada barra"),
  m(
    "remada_t",
    "Remada T-bar",
    "Costas",
    "Barra",
    "t bar",
    "tbar",
    "remada cavalinho",
    "cavalinho",
    "remada t",
  ),
  m(
    "remada_unilateral",
    "Remada unilateral",
    "Costas",
    "Halter",
    "remada serrote",
    "serrote",
    "remada halter",
    "remada halteres",
  ),
  m("barra_fixa", "Barra fixa", "Costas", "Barra fixa", "pull up"),
  m("levantamento_terra", "Levantamento terra", "Costas", "Barra", "deadlift", "terra"),
  m(
    "desenvolvimento",
    "Desenvolvimento com halteres",
    "Ombros",
    "Halteres",
    "desenvolvimento",
    "desenvolvimento sentado",
  ),
  m(
    "desenvolvimento_maquina",
    "Desenvolvimento na máquina",
    "Ombros",
    "Máquina",
    "desenvolvimento maquina",
    "desenvolvimento sentado maquina",
  ),
  m(
    "elevacao_lateral",
    "Elevação lateral",
    "Ombros",
    "Halteres",
    "elevacoes laterais",
    "abducao ombro",
  ),
  m("elevacao_frontal", "Elevação frontal", "Ombros", "Halteres", "elevacoes frontais"),
  m(
    "crucifixo_inverso",
    "Crucifixo inverso",
    "Ombros",
    "Halteres",
    "crucifixo invertido",
    "voador inverso",
    "voador invertido",
    "peck deck inverso",
    "peck deck invertido",
  ),
  m("encolhimento", "Encolhimento com halteres", "Ombros", "Halteres", "encolhimento"),
  m("rosca_direta", "Rosca direta", "Bíceps", "Barra", "rosca barra", "rosca biceps"),
  m(
    "rosca_alternada",
    "Rosca alternada",
    "Bíceps",
    "Halteres",
    "rosca halteres",
    "rosca simultanea",
  ),
  m("rosca_martelo", "Rosca martelo", "Bíceps", "Halteres", "biceps martelo"),
  m(
    "rosca_martelo_alternada",
    "Rosca martelo alternada",
    "Bíceps",
    "Halteres",
    "biceps martelo alternado",
    "rosca martelo alternado",
  ),
  m(
    "rosca_inclinada",
    "Rosca no banco inclinado",
    "Bíceps",
    "Halteres",
    "rosca inclinada",
    "rosca banco inclinado halteres",
    "biceps banco inclinado",
    "rosca 45",
  ),
  m("rosca_scott", "Rosca Scott", "Bíceps", "Barra", "biceps scott", "banco scott"),
  m(
    "scott_maquina",
    "Rosca Scott na máquina",
    "Bíceps",
    "Máquina",
    "scott maquina",
    "biceps scott maquina",
  ),
  m(
    "rosca_inversa",
    "Rosca inversa com barra W",
    "Bíceps",
    "Barra W",
    "rosca inversa",
    "rosca inversa barra",
    "biceps inverso barra",
    "rosca invertida",
  ),
  m(
    "triceps_corda",
    "Tríceps na corda",
    "Tríceps",
    "Cabo",
    "triceps corda",
    "triceps polia",
    "triceps pulley",
    "triceps cabo",
    "triceps barra",
  ),
  m("triceps_testa", "Tríceps testa", "Tríceps", "Barra", "triceps frances deitado"),
  m(
    "triceps_testa_polia",
    "Tríceps testa na polia",
    "Tríceps",
    "Cabo",
    "triceps testa cabo",
    "triceps testa cross",
  ),
  m(
    "triceps_frances_corda",
    "Tríceps francês na polia com corda",
    "Tríceps",
    "Cabo",
    "triceps frances corda",
    "triceps frances polia",
    "triceps frances polia baixa",
    "triceps frances cabo",
  ),
  m("triceps_banco", "Tríceps no banco", "Tríceps", "Banco", "triceps banco", "mergulho banco"),
  m("agachamento", "Agachamento livre", "Quadríceps", "Barra", "agachamento"),
  m("agachamento_smith", "Agachamento no Smith", "Quadríceps", "Smith", "agachamento smith"),
  m("hack", "Hack", "Quadríceps", "Máquina", "hack machine", "agachamento hack", "hack squat"),
  m("bulgaro", "Agachamento búlgaro", "Quadríceps", "Halteres", "bulgaro", "afundo bulgaro"),
  m(
    "leg_press",
    "Leg press 45°",
    "Quadríceps",
    "Máquina",
    "leg press",
    "leg 45",
    "leg",
    "leg press inclinado",
  ),
  m(
    "cadeira_extensora",
    "Cadeira extensora",
    "Quadríceps",
    "Máquina",
    "extensora",
    "extensao joelhos",
    "extensao joelho",
  ),
  m("afundo", "Afundo com halteres", "Quadríceps", "Halteres", "afundo", "avanco", "passada"),
  m(
    "mesa_flexora",
    "Mesa flexora",
    "Posterior",
    "Máquina",
    "flexora deitado",
    "flexora deitada",
    "flexora",
    "flexao pernas",
    "flexao joelhos",
  ),
  m("stiff", "Stiff", "Posterior", "Barra", "terra romeno", "levantamento terra romeno"),
  m(
    "elevacao_pelvica",
    "Elevação pélvica",
    "Glúteos",
    "Halter",
    "elevacao quadril",
    "hip thrust",
    "ponte gluteo",
  ),
  m("cadeira_abdutora", "Cadeira abdutora", "Glúteos", "Máquina", "abdutora", "abdutor"),
  m("cadeira_adutora", "Cadeira adutora", "Glúteos", "Máquina", "adutora", "adutor"),
  m(
    "panturrilha",
    "Panturrilha em pé",
    "Panturrilha",
    "Halteres",
    "panturrilha",
    "panturrilhas",
    "gemeos",
  ),
  m(
    "panturrilha_sentado",
    "Panturrilha no banco sóleo",
    "Panturrilha",
    "Máquina",
    "panturrilha sentado",
    "panturrilha sentada",
    "banco soleo",
    "soleo",
    "gemeos sentado",
  ),
  m(
    "panturrilha_smith",
    "Panturrilha no Smith com step",
    "Panturrilha",
    "Smith",
    "panturrilha smith",
    "gemeos smith",
  ),
  m(
    "abdominal",
    "Abdominal",
    "Abdômen",
    "Peso do corpo",
    "abdominais",
    "abdominal supra",
    "crunch",
  ),
  m(
    "elevacao_pernas",
    "Elevação de pernas",
    "Abdômen",
    "Peso do corpo",
    "elevacao perna",
    "abdominal infra",
  ),
  m("prancha", "Prancha", "Abdômen", "Peso do corpo"),
];

const byKey = new Map(MANNEQUINS.map((x) => [x.key, x]));

/** Palavras que mudam o movimento: sem um boneco que as tenha, é melhor não mostrar nenhum. */
const OTHER_MOVE =
  /^(declinad[oa]|inclinad[oa]|diamante|invers[oa]|invertid[oa]|sentad[oa]|sumo|bulgaro|hack|smith|frances|coice|lateral|frontal|concentrad[oa]|pistola|alta|obliquo|bicicleta|cavalinho|punho|unilateral|testa|maquina|supinad[oa]|corda)$/;
const FILLER = new Set(["de", "do", "da", "na", "no", "com", "em", "a", "o", "e", "para", "the"]);
const words = (s: string) =>
  normalizeName(s)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !FILLER.has(w));

const PHRASES = MANNEQUINS.flatMap((x) =>
  [x.name, ...x.aka].map((name) => ({ key: x.key, words: words(name) })),
);

/** O boneco que faz esse exercício, pelo nome. Na dúvida, nenhum: movimento errado ensina errado. */
export function mannequinByName(name: string): Mannequin | undefined {
  const own = words(name);
  let best: (typeof PHRASES)[number] | undefined;
  for (const p of PHRASES)
    if (p.words.every((w) => own.includes(w)) && p.words.length > (best?.words.length ?? 0))
      best = p;
  if (!best) return undefined;
  const { key, words: matched } = best;
  // "Panturrilha no leg press": o nome fala de dois exercícios.
  const twoMoves = PHRASES.some(
    (p) =>
      p.key !== key &&
      p.words.every((w) => own.includes(w)) &&
      !p.words.some((w) => matched.includes(w)),
  );
  if (twoMoves) return undefined;
  const known = new Set(PHRASES.filter((p) => p.key === key).flatMap((p) => p.words));
  if (own.some((w) => !matched.includes(w) && !known.has(w) && OTHER_MOVE.test(w)))
    return undefined;
  return byKey.get(key);
}

/** O boneco escolhido à mão mora em `media_path`, no lugar do arquivo que a pessoa enviaria. */
const PREFIX = "boneco:";
export const mannequinPath = (key: string) => PREFIX + key;
export const isMannequinPath = (path: string | null | undefined) => !!path?.startsWith(PREFIX);

type Shown = Pick<LibraryExercise, "name" | "media_path">;
/** O escolhido à mão; sem escolha, o do nome. */
export function mannequinOf(exercise: Shown | null | undefined): Mannequin | undefined {
  if (!exercise) return undefined;
  return isMannequinPath(exercise.media_path)
    ? byKey.get(exercise.media_path!.slice(PREFIX.length))
    : mannequinByName(exercise.name);
}

/**
 * Separa os exercícios do app dos que a pessoa criou. Um exercício salvo com o nome (ou apelido) de um
 * boneco é o próprio exercício do app: vem junto dele em `saved`, para as cargas continuarem as mesmas.
 */
export function splitLibrary<T extends Shown>(library: T[]) {
  const same = (l: T, name: string) =>
    words(l.name).sort().join(" ") === words(name).sort().join(" ");
  const ready = MANNEQUINS.map((mannequin) => {
    const mine = library.filter((l) => mannequinOf(l)?.key === mannequin.key);
    const saved = [mannequin.name, ...mannequin.aka]
      .map((name) => mine.find((l) => same(l, name)))
      .find(Boolean);
    return { mannequin, saved };
  });
  const taken = new Set(ready.map((r) => r.saved));
  return { ready, own: library.filter((l) => !taken.has(l)) };
}

/** O exercício tem o que mostrar: um boneco ou, sem ele, um vídeo ou foto enviado antes. */
export const hasPicture = (exercise: Shown | null | undefined) =>
  !!mannequinOf(exercise) || (!!exercise?.media_path && !isMannequinPath(exercise.media_path));

/** Muda quando os vídeos são refeitos, para o celular não ficar com os antigos guardados. */
const VERSION = 1;
export const mannequinVideo = (key: string) => `/exercicios/${key}.mp4?v=${VERSION}`;
export const mannequinCover = (key: string) => `/exercicios/${key}.webp?v=${VERSION}`;
