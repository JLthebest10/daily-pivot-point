/**
 * The profile photo drawn with particles. Each person chooses how in the photo editor, and the
 * choices live in the account (`profiles.avatar_settings`); without them the photo stays as it is.
 */
export const PHOTO_STYLES = [
  ["solta", "Solta"],
  ["circulo", "Círculo"],
  ["poeira", "Poeira"],
  ["constelacao", "Constelação"],
  ["meio", "Meio a meio"],
  ["foto", "Foto normal"],
] as const;
export type PhotoStyle = (typeof PHOTO_STYLES)[number][0];

export type AvatarSettings = {
  style: PhotoStyle;
  /** Centre of the framing, as a share of the photo. */
  x: number;
  y: number;
  zoom: number;
  /** Side on screen, in px. */
  size: number;
  /** 0–100, 50 being the original drawing. */
  amount: number;
  dot: number;
  loose: number;
  light: number;
  contrast: number;
};

export const DEFAULT_AVATAR: AvatarSettings = {
  style: "solta",
  x: 0.5,
  y: 0.42,
  zoom: 1.15,
  size: 112,
  amount: 50,
  dot: 50,
  loose: 50,
  light: 50,
  contrast: 50,
};

/** Until someone chooses, the photo stays a plain circle. */
export const PLAIN_AVATAR: AvatarSettings = { ...DEFAULT_AVATAR, style: "foto", y: 0.5, zoom: 1, size: 76 };

export const AVATAR_LIMITS = { zoom: [1, 6], size: [64, 140] } as const;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** Null when nothing was chosen yet. */
export function normalizeAvatar(value: unknown): AvatarSettings | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const style = PHOTO_STYLES.find(([key]) => key === v.style)?.[0];
  if (!style) return null;
  const number = (key: Exclude<keyof AvatarSettings, "style">, min: number, max: number) => {
    const n = v[key];
    return typeof n === "number" && Number.isFinite(n) ? clamp(n, min, max) : DEFAULT_AVATAR[key];
  };
  return {
    style,
    x: number("x", 0, 1),
    y: number("y", 0, 1),
    zoom: number("zoom", ...AVATAR_LIMITS.zoom),
    size: number("size", ...AVATAR_LIMITS.size),
    amount: number("amount", 0, 100),
    dot: number("dot", 0, 100),
    loose: number("loose", 0, 100),
    light: number("light", 0, 100),
    contrast: number("contrast", 0, 100),
  };
}

type Frame = Pick<AvatarSettings, "x" | "y" | "zoom">;

/** Keeps the framing inside the photo. */
export function keepInside<T extends Frame>(frame: T, width: number, height: number): T {
  const side = Math.min(width, height) / frame.zoom;
  const mx = side / 2 / width;
  const my = side / 2 / height;
  return { ...frame, x: clamp(frame.x, mx, 1 - mx), y: clamp(frame.y, my, 1 - my) };
}

export function cropOf(frame: Frame, width: number, height: number): [number, number, number, number] {
  const side = Math.min(width, height) / frame.zoom;
  const { x, y } = keepInside(frame, width, height);
  return [x * width - side / 2, y * height - side / 2, side, side];
}

/** Same seed, same drawing: the portrait never changes by itself. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Three box passes each way. Canvas `filter` is missing in Safari. */
function blur(source: Float32Array, n: number, r: number) {
  let from = Float32Array.from(source);
  let to = new Float32Array(source.length);
  for (let pass = 0; pass < 6; pass++) {
    const step = pass % 2 ? n : 1;
    const line = pass % 2 ? 1 : n;
    for (let l = 0; l < n; l++) {
      const start = l * line;
      const at = (i: number) => from[start + (i < 0 ? 0 : i >= n ? n - 1 : i) * step]!;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) {
        to[start + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
    [from, to] = [to, from];
  }
  return from;
}

const N = 224;
export type PhotoTones = { tone: Float32Array; spare: Float32Array; grey: Float32Array };

/** Light and shade of the framed face, evened out so dark and bright photos both read well. */
export function readTones(photo: HTMLCanvasElement, frame: Frame): PhotoTones | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(photo, ...cropOf(frame, photo.width, photo.height), 0, 0, N, N);
  return tonesOf(ctx.getImageData(0, 0, N, N).data);
}

export function tonesOf(d: Uint8ClampedArray): PhotoTones {
  const luma = new Float32Array(N * N);
  for (let i = 0; i < luma.length; i++)
    luma[i] = 0.299 * d[i * 4]! + 0.587 * d[i * 4 + 1]! + 0.114 * d[i * 4 + 2]!;

  // Range measured in the middle, where the face is.
  const middle: number[] = [];
  for (let y = Math.floor(N * 0.12); y < N * 0.85; y++)
    for (let x = Math.floor(N * 0.25); x < N * 0.75; x++) middle.push(luma[y * N + x]!);
  middle.sort((a, b) => a - b);
  const pick = (share: number) => middle[Math.floor((middle.length - 1) * share)]!;
  const low = pick(0.02);
  const high = Math.max(low + 40, pick(0.985));
  const median = clamp((pick(0.5) - low) / (high - low), 0.12, 0.8);
  const gamma = clamp(Math.log(0.44) / Math.log(median), 0.62, 1.5);

  // Colour of the backdrop, from the upper sides of the photo.
  const sides: [number[], number[], number[]] = [[], [], []];
  for (let y = 0; y < N * 0.55; y += 3)
    for (let k = 0; k < 14; k += 2)
      for (const x of [k, N - 1 - k])
        sides.forEach((channel, c) => channel.push(d[(y * N + x) * 4 + c]!));
  const [red, green, blue] = sides.map((v) => v.sort((a, b) => a - b)[v.length >> 1]!) as [number, number, number];

  const around = blur(luma, N, 11);
  const tone = new Float32Array(N * N);
  const grey = new Float32Array(N * N);
  const spare = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      grey[i] = clamp((luma[i]! - low) / (high - low)) ** gamma;
      const local = clamp(((luma[i]! + 3) / (around[i]! + 16) - 0.25) / 1.6);
      tone[i] = 0.58 * grey[i]! + 0.42 * local;
      const outside = clamp((Math.hypot((x / N - 0.5) / 0.27, (y / N - 0.42) / 0.36) - 0.92) / 0.25);
      const away = Math.hypot(d[i * 4]! - red, d[i * 4 + 1]! - green, d[i * 4 + 2]! - blue);
      spare[i] = outside * (0.42 + 0.45 * Math.exp(-((away / 38) ** 2)));
    }
  const soft = blur(tone, N, 2);
  for (let i = 0; i < tone.length; i++)
    tone[i] = clamp((tone[i]! + (tone[i]! - soft[i]!) * 0.9 - 0.08) / 0.9);
  return { tone, spare, grey };
}

/** The drawing is made on a square of this side, then scaled to the canvas. */
const C = 448;
const HALF = C / 2;
/** 0–100 to a factor, 1 at the middle. */
const factor = (value: number, reach: number) => reach ** ((value - 50) / 50);

export function paintPhoto(
  canvas: HTMLCanvasElement,
  photo: HTMLCanvasElement,
  /** Not needed for the plain photo. */
  tones: PhotoTones | null,
  settings: AvatarSettings,
  dark: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / C, canvas.height / C);
  ctx.globalAlpha = 1;
  const { style } = settings;
  if (style === "foto") {
    ctx.save();
    ctx.beginPath();
    ctx.arc(HALF, HALF, HALF, 0, 7);
    ctx.clip();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, ...cropOf(settings, photo.width, photo.height), 0, 0, C, C);
    ctx.restore();
    return;
  }
  if (!tones) return;

  const ink = dark ? "#fff" : "#22242a";
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  const random = seeded(4);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.2832 * random());
  const lift = (settings.light - 50) / 110;
  const contrast = factor(settings.contrast, 2.2);
  const more = factor(settings.amount, 1.55);
  const dotSize = factor(settings.dot, 1.6);
  const loose = settings.loose / 50;
  const adjust = (v: number) => clamp((v - 0.5) * contrast + 0.5 + lift);
  /** How much ink a point takes: light on the dark ground, shade on the light one. */
  const inkAt = (x: number, y: number) => {
    const i = Math.floor((clamp(y, 0, C - 1) / C) * N) * N + Math.floor((clamp(x, 0, C - 1) / C) * N);
    const v = adjust(tones.tone[i]!);
    return (dark ? v : 1 - v) * (1 - tones.spare[i]! * (dark ? 1 : 0.6));
  };
  const point = (x: number, y: number, r: number, alpha: number) => {
    if (alpha < 0.05) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.beginPath();
    ctx.arc(x, y, r * dotSize, 0, 6.2832);
    ctx.fill();
  };
  const fromCentre = (x: number, y: number) => Math.hypot(x - HALF, y - HALF) / HALF;

  if (style === "solta") {
    const n = Math.round(56 * more);
    const step = C / n;
    const soft = 0.12 + 0.22 * loose;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * step;
        const y = (j + 0.5) * step;
        const firm = clamp((0.98 - fromCentre(x, y)) / soft);
        if (random() > firm * 1.2) continue;
        const v = inkAt(x, y);
        const drift = (0.2 + (1 - firm) * 12) * loose;
        point(x + normal() * drift, y + normal() * drift, step * (0.12 + 0.42 * v), v * 1.55 * (0.4 + 0.6 * firm));
      }
  } else if (style === "circulo") {
    const step = 7.6 / more;
    for (let r = step; r < HALF - 6; r += step) {
      const count = Math.max(1, Math.floor((6.2832 * r) / step));
      for (let k = 0; k < count; k++) {
        const a = (6.2832 * k) / count + (r / step) * 0.4;
        const x = HALF + r * Math.cos(a);
        const y = HALF + r * Math.sin(a);
        const v = Math.max(inkAt(x, y), 0.16);
        point(x, y, step * (0.1 + 0.4 * v), v * 1.4);
      }
    }
    for (let k = 0; k < 150; k++) {
      const a = (6.2832 * k) / 150;
      point(HALF + (HALF - 4) * Math.cos(a), HALF + (HALF - 4) * Math.sin(a), 1.9, 0.75);
    }
  } else if (style === "poeira") {
    const cx = C * 0.55;
    const tries = Math.round(15000 * more ** 1.6);
    for (let k = 0; k < tries; k++) {
      const x = C * (0.1 + 0.9 * random());
      const y = C * random();
      const far = Math.hypot((x - cx) / (C * 0.43), (y - HALF) / (C * 0.49));
      const v = inkAt(x, y);
      if (random() > clamp((1 - far) / 0.3) * v ** 1.5 + (far < 1 ? 0.004 : 0)) continue;
      const left = clamp((cx - x) / (C * 0.34));
      const wind = random() < 0.55 ? -Math.log(1 - random()) * 26 * left ** 1.6 * loose : 0;
      point(x - wind * 1.9, y + wind * normal() * 0.35, 1.3 + 1.4 * random(), (0.55 + 0.5 * v) * (wind < 8 ? 1 : 0.75));
    }
  } else if (style === "constelacao") {
    const cell = 16;
    const across = Math.ceil(C / cell);
    const cells: number[][] = Array.from({ length: across * across }, () => []);
    const stars: { x: number; y: number; gap: number; v: number }[] = [];
    const near = (x: number, y: number, visit: (index: number) => boolean) => {
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      for (let j = Math.max(0, cy - 3); j <= Math.min(across - 1, cy + 3); j++)
        for (let i = Math.max(0, cx - 3); i <= Math.min(across - 1, cx + 3); i++)
          for (const index of cells[j * across + i]!) if (visit(index)) return true;
      return false;
    };
    for (let k = 0; k < 16000; k++) {
      const x = 6 + (C - 12) * random();
      const y = 6 + (C - 12) * random();
      if (fromCentre(x, y) > 0.97) continue;
      const v = inkAt(x, y);
      const gap = (8.5 + 22 * (1 - v)) / more;
      const taken = near(x, y, (i) => Math.hypot(x - stars[i]!.x, y - stars[i]!.y) < Math.min(gap, stars[i]!.gap));
      if (taken) continue;
      cells[Math.floor(y / cell) * across + Math.floor(x / cell)]!.push(stars.length);
      stars.push({ x, y, gap, v });
    }
    ctx.lineWidth = 1;
    const reach = 34 / Math.sqrt(more);
    stars.forEach((star, index) => {
      const links: [number, number][] = [];
      near(star.x, star.y, (i) => {
        const distance = Math.hypot(star.x - stars[i]!.x, star.y - stars[i]!.y);
        if (i !== index && distance < reach) links.push([distance, i]);
        return false;
      });
      for (const [, i] of links.sort((a, b) => a[0] - b[0]).slice(0, 4)) {
        ctx.globalAlpha = 0.1 + 0.42 * Math.min(star.v, stars[i]!.v);
        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(stars[i]!.x, stars[i]!.y);
        ctx.stroke();
      }
    });
    for (const { x, y, v } of stars) point(x, y, 1.5 + 2.5 * v, 0.35 + 0.8 * v);
  } else {
    // Half the photo, in grey, falling apart into points on the right.
    const edge = (y: number) => C * 0.53 - (y - HALF) * 0.12;
    const half = document.createElement("canvas");
    half.width = half.height = N;
    const halfCtx = half.getContext("2d");
    if (halfCtx) {
      const pixels = halfCtx.createImageData(N, N);
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const k = j * N + i;
          const x = ((i + 0.5) / N) * C;
          const y = ((j + 0.5) / N) * C;
          pixels.data.fill(255 * adjust(tones.grey[k]! * 0.94), k * 4, k * 4 + 3);
          pixels.data[k * 4 + 3] = 255 * clamp((edge(y) - x) / 26 + 0.5) * clamp((0.9 - fromCentre(x, y)) * 90);
        }
      halfCtx.putImageData(pixels, 0, 0);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(half, 0, 0, C, C);
    }
    const step = 7.4 / more;
    for (let j = 0; j * step < C; j++)
      for (let i = 0; i * step < C; i++) {
        const x = (i + 0.5) * step;
        const y = (j + 0.5) * step;
        if (fromCentre(x, y) > 0.9 || x < edge(y) - 14) continue;
        const progress = clamp((x - edge(y)) / (C * 0.36));
        if (random() < progress * 0.42) continue;
        const v = Math.max(inkAt(x, y), 0.12);
        const drift = progress ** 1.7 * -24 * Math.log(1 - random()) * loose;
        const rise = drift * (random() - 0.3);
        point(x + drift, y - rise, step * (0.14 + 0.4 * v) * (1 - 0.3 * progress), v * 1.3 + 0.05);
      }
  }
  ctx.globalAlpha = 1;
}

/** Decodes a photo into a canvas small enough for a phone's memory. */
export function loadPhoto(url: string, maxSide = 1280): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (/^https?:/.test(url)) image.crossOrigin = "anonymous";
    image.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no canvas"));
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
    image.onerror = () => reject(new Error("unreadable photo"));
    image.src = url;
  });
}
