import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/training";

const PRESETS = [45, 60, 90, 120];

/** 90 → "1:30" */
export const restText = (sec: number) => formatClock(sec * 1000).replace(/^0(?=\d:)/, "");

type AudioSession = {
  ctx: AudioContext;
  sources: AudioScheduledSourceNode[];
};

/** Cria (ou reaproveita) o motor de áudio dentro do gesto do usuário. */
function createSession(): AudioSession | null {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    void ctx.resume().catch(() => undefined);
    return { ctx, sources: [] };
  } catch {
    return null;
  }
}

/** Som silencioso em loop: mantém a sessão de áudio viva em segundo plano. */
function startKeepAlive(session: AudioSession) {
  const { ctx } = session;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  source.connect(gain).connect(ctx.destination);
  source.start();
  session.sources.push(source);
}

/** Agenda o alarme no relógio do áudio — toca mesmo com o app em segundo plano. */
function scheduleAlarm(session: AudioSession, delaySec: number) {
  const { ctx } = session;
  const base = ctx.currentTime + Math.max(0, delaySec);
  // padrão longo e audível: 8 bipes ao longo de ~3s
  for (let i = 0; i < 8; i++) {
    const t = base + i * 0.4;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(i % 2 === 0 ? 990 : 740, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
    session.sources.push(osc);
  }
}

function stopSession(session: AudioSession | null) {
  if (!session) return;
  for (const s of session.sources) {
    try {
      s.stop();
    } catch {
      /* já finalizado */
    }
  }
  session.sources = [];
  session.ctx.close().catch(() => undefined);
}

function notifyDone() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate?.([300, 150, 300, 150, 300]);
  }
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification("Descanso terminado", { body: "Hora da próxima série 💪", tag: "rest" });
    }
  } catch {
    /* notificação indisponível */
  }
}

export type RestHandle = { start: (sec: number) => void; stop: () => void };
type Rest = { total: number; end: number; pausedLeft: number | null };

/** Barra fixa do descanso: começa sozinha ao concluir uma série e avisa quando acaba. */
export function RestBar({ ref }: { ref?: Ref<RestHandle> }) {
  const [rest, setRest] = useState<Rest | null>(null);
  const [left, setLeft] = useState(0);
  const session = useRef<AudioSession | null>(null);

  const silence = () => {
    stopSession(session.current);
    session.current = null;
  };
  useEffect(() => silence, []);

  /** Chamado sempre num toque: é o que deixa o iPhone tocar o alarme. */
  function run(sec: number, total = sec) {
    silence();
    const audio = createSession();
    session.current = audio;
    if (audio) {
      startKeepAlive(audio);
      scheduleAlarm(audio, sec);
    }
    setLeft(sec);
    setRest({ total: Math.max(total, sec), end: Date.now() + sec * 1000, pausedLeft: null });
  }
  function stop() {
    silence();
    setRest(null);
  }
  useImperativeHandle(ref, () => ({
    start: (sec) => {
      if (sec <= 0) return stop();
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "default")
          void Notification.requestPermission();
      } catch {
        /* sem suporte */
      }
      run(sec);
    },
    stop,
  }));

  useEffect(() => {
    if (!rest || rest.pausedLeft != null) return;
    const tick = () => {
      const now = Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
      setLeft(now);
      if (now > 0) return;
      notifyDone();
      // o som já foi agendado no início; encerra a sessão depois do alarme tocar
      const audio = session.current;
      session.current = null;
      window.setTimeout(() => stopSession(audio), 4000);
      setRest(null);
    };
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [rest]);

  function add(sec: number) {
    if (!rest) return;
    if (rest.pausedLeft == null) return run(left + sec, rest.total);
    setLeft(left + sec);
    setRest({ ...rest, total: Math.max(rest.total, left + sec), pausedLeft: left + sec });
  }
  function toggle() {
    if (!rest) return;
    if (rest.pausedLeft != null) return run(rest.pausedLeft, rest.total);
    silence();
    setRest({ ...rest, pausedLeft: left });
  }

  // No body: um ancestral animado prenderia a barra ao conteúdo em vez da tela.
  return createPortal(
    <div className="tr-rest" role="group" aria-label="Descanso">
      {rest ? (
        <>
          <div className="tr-ring" style={{ "--p": left / rest.total } as React.CSSProperties}>
            <span className="num" role="timer">
              {restText(left)}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold leading-snug">Descanso</p>
            <p className="text-sm leading-snug text-muted-foreground">
              {rest.pausedLeft != null ? "Pausado" : "Avisa ao acabar"}
            </p>
          </div>
          <Button
            size="icon"
            className="size-11 rounded-full"
            onClick={toggle}
            aria-label={rest.pausedLeft != null ? "Continuar descanso" : "Pausar descanso"}
          >
            {rest.pausedLeft != null ? <Play /> : <Pause />}
          </Button>
          <Button className="h-11 px-3" onClick={() => add(15)}>
            +15 s
          </Button>
          <Button className="h-11 px-3" onClick={stop}>
            Pular
          </Button>
        </>
      ) : (
        <>
          <span className="flex flex-1 items-center gap-1.5 text-base font-medium">
            <Timer className="size-4.5 max-[374px]:hidden" aria-hidden="true" /> Descanso
          </span>
          {PRESETS.map((sec) => (
            <Button key={sec} className="num h-11 px-3" onClick={() => run(sec)}>
              {restText(sec)}
            </Button>
          ))}
        </>
      )}
    </div>,
    document.body,
  );
}
