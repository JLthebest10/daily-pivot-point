/**
 * Glass that keeps its texture while it moves.
 *
 * A live backdrop blur cannot be used on a moving card: it is slow, and the browser stops
 * blurring as soon as anything around it fades. So while a screen moves, each card paints a
 * ready-made soft copy of the exact piece of wallpaper it will rest on, and the live blur
 * takes over, looking the same, once it has arrived.
 */
type Frost = { veils: string[]; width: number; height: number };

const VAR = "--still-glass";
/** Matches the cards' own `blur(10px) saturate(125%)`. */
const BLUR_PX = 10;
const SATURATION = 1.25;

const GLASS =
  ".glass-simulated, .surface, .glass, .bg-card, .glass-control, button, input, textarea, select, [role=combobox]";
const PAINTED = [
  "background-image",
  "background-size",
  "background-position",
  "background-repeat",
  "background-origin",
  "backdrop-filter",
  "-webkit-backdrop-filter",
] as const;

let frost: Frost | null = null;
let request = 0;

/** Splits a CSS list at its top-level commas. */
export function splitLayers(css: string): string[] {
  const layers: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i]!;
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) {
      layers.push(css.slice(start, i).trim());
      start = i + 1;
    }
  }
  layers.push(css.slice(start).trim());
  return layers;
}

const cover = (width: number, height: number, area: { width: number; height: number }) =>
  Math.max(area.width / width, area.height / height);

/** `css` is the wallpaper as shown (veils over one picture); `src` is that picture. */
export function publishStillGlass(css: string, src: string) {
  const mine = ++request;
  const image = new Image();
  image.onload = () => {
    if (mine !== request) return;
    try {
      const { naturalWidth: width, naturalHeight: height } = image;
      // One pixel of the tiny copy covers twice the blur radius; enlarging it smoothly is the blur.
      const scale = cover(width, height, { width: innerWidth, height: innerHeight }) / (BLUR_PX * 2);
      const w = Math.max(2, Math.round(width * scale));
      const h = Math.max(2, Math.round(height * scale));
      let from: CanvasImageSource = image;
      let [fw, fh] = [width, height];
      const shrink = (tw: number, th: number) => {
        const canvas = document.createElement("canvas");
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no canvas");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(from, 0, 0, tw, th);
        from = canvas;
        [fw, fh] = [tw, th];
        return { canvas, ctx };
      };
      // In halves, so every pixel of the picture counts and no star is left standing.
      while (fw > w * 2 && fh > h * 2) shrink(Math.ceil(fw / 2), Math.ceil(fh / 2));
      const { ctx } = shrink(w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      const d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        const grey = 0.213 * d[i]! + 0.715 * d[i + 1]! + 0.072 * d[i + 2]!;
        for (let c = i; c < i + 3; c++) d[c] = grey + (d[c]! - grey) * SATURATION;
      }
      ctx.putImageData(pixels, 0, 0);
      const { canvas } = shrink(w * 6, h * 6);
      document.documentElement.style.setProperty(VAR, `url("${canvas.toDataURL("image/png")}")`);
      frost = { veils: splitLayers(css).slice(0, -1), width, height };
    } catch {
      frost = null; // the cards keep their live blur
    }
  };
  image.src = src;
}

export function clearStillGlass() {
  request++;
  frost = null;
  document.documentElement.style.removeProperty(VAR);
}

/** Swaps the live blur of the glass inside `roots` for the still copy. Call with everything at rest; returns the undo. */
export function holdGlass(roots: HTMLElement[]): () => void {
  const picture = frost;
  if (!picture) return () => {};
  const area = document.querySelector('[data-testid="personal-background-layer"]')?.getBoundingClientRect() ?? {
    left: 0,
    top: 0,
    width: innerWidth,
    height: innerHeight,
  };
  const scale = cover(picture.width, picture.height, area);
  const w = picture.width * scale;
  const h = picture.height * scale;
  const x = area.left + (area.width - w) / 2;
  const y = area.top + (area.height - h) / 2;

  // All reads first, then all writes: one layout, not one per card.
  const plans: { el: HTMLElement; css: Record<string, string> }[] = [];
  for (const root of roots) {
    const inside = Array.from(root.querySelectorAll<HTMLElement>(GLASS));
    for (const el of root.matches(GLASS) ? [root, ...inside] : inside) {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.bottom < 0 || box.top > innerHeight * 1.5) continue;
      const style = getComputedStyle(el);
      const blur = style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter");
      if (!blur || blur === "none") continue;
      const css: Record<string, string> = { "backdrop-filter": "none", "-webkit-backdrop-filter": "none" };
      // Glass inside a card already sits on something soft.
      if (!el.parentElement?.closest(".glass-simulated")) {
        const own = style.backgroundImage === "none" ? [] : splitLayers(style.backgroundImage);
        const list = (value: string, veil: string, last: string) => {
          const values = splitLayers(value);
          return [
            ...own.map((_, i) => values[i % values.length]!),
            veil,
            ...picture.veils.map(() => veil),
            last,
          ].join(", ");
        };
        css["background-image"] = [
          ...own,
          `linear-gradient(${style.backgroundColor}, ${style.backgroundColor})`,
          ...picture.veils,
          `var(${VAR})`,
        ].join(", ");
        css["background-size"] = list(style.backgroundSize, "auto", `${w}px ${h}px`);
        css["background-position"] = list(style.backgroundPosition, "0 0", `${x - box.left}px ${y - box.top}px`);
        css["background-repeat"] = list(style.backgroundRepeat, "repeat", "no-repeat");
        css["background-origin"] = list(style.backgroundOrigin, "border-box", "border-box");
      }
      plans.push({ el, css });
    }
  }
  const before = plans.map(({ el, css }) => {
    const { style } = el;
    const saved = [...PAINTED, "transition"].map((name) => [name, style.getPropertyValue(name)] as const);
    style.transition = "none";
    for (const name of PAINTED) if (css[name]) style.setProperty(name, css[name]);
    return saved;
  });

  return () => {
    const put = (el: HTMLElement, name: string, value: string) =>
      value ? el.style.setProperty(name, value) : el.style.removeProperty(name);
    plans.forEach(({ el }, i) => before[i]!.forEach(([name, value]) => name !== "transition" && put(el, name, value)));
    // Settle the backgrounds before transitions are allowed again, or buttons would fade back.
    plans.forEach(({ el }) => void getComputedStyle(el).backgroundSize);
    plans.forEach(({ el }, i) => put(el, "transition", before[i]!.find(([name]) => name === "transition")![1]));
  };
}
