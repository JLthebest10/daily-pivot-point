import type { InputHTMLAttributes, ReactNode } from "react";
import { useState } from "react";
import { Eye, EyeOff, Lock, type LucideIcon } from "lucide-react";
import { LOGIN_DUST, LOGIN_LOGO, LOGIN_NEBULA } from "@/lib/login-art";

/** Stars that twinkle over the still dust: x, y (scene units), size (px), seconds. */
const STARS: [number, number, number, number][] = [
  [402, 408, 2.5, 3.4], [448, 446, 2, 4.6], [352, 380, 2, 5.2], [418, 566, 2.5, 3.9], [330, 640, 2, 4.4],
  [452, 640, 2, 5.8], [296, 566, 1.5, 3.7], [386, 676, 2, 4.9], [560, 420, 1.5, 6.1], [246, 352, 1.5, 5.4],
  [690, 660, 1.5, 4.2], [150, 640, 1.5, 6.6], [784, 380, 2, 5], [110, 330, 1.5, 4.7],
];

function Dust() {
  return (
    <>
      <img src={LOGIN_NEBULA} alt="" className="auth-nebula" />
      <img src={LOGIN_DUST} alt="" className="auth-dust" />
      {STARS.map(([x, y, size, seconds], i) => (
        <span key={i} className="auth-star" style={{ left: `${x / 9.21}%`, top: `${(y - 200) / 9}%`, width: size, height: size, animationDuration: `${seconds}s`, animationDelay: `${-i * 0.7}s` }} />
      ))}
    </>
  );
}

/** Sign-in, sign-up and new-password screens: always dark, whatever the theme. */
export function AuthScreen({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="auth-screen">
      <header className="auth-hero">
        <div className="auth-scene">
          <div aria-hidden="true"><Dust /></div>
          <img src={LOGIN_LOGO} alt="Cerebrum" className="auth-logo" />
          <svg viewBox="0 0 921 900" className="auth-slogan" role="img" aria-label="Sua vida na mesma órbita">
            <text x="388" y="392" textLength="406" lengthAdjust="spacing">SUA VIDA NA MESMA ÓRBITA</text>
          </svg>
        </div>
      </header>
      <section className="auth-card">
        {/* The same light and dust, mirrored on the glass. */}
        <div aria-hidden="true" className="auth-reflection"><div className="auth-scene"><Dust /></div></div>
        <div aria-hidden="true" className="auth-sheen" />
        <div aria-hidden="true" className="auth-handle" />
        <div className="relative mx-auto w-full max-w-sm">
          <h1 className="text-[2.125rem] font-light leading-tight tracking-tight">{title}</h1>
          <p className="mt-1 text-[0.9375rem] text-white/55">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & { id: string; label: string; icon: LucideIcon; onValue: (value: string) => void; action?: ReactNode };

export function AuthField({ id, label, icon: Icon, onValue, action, ...input }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm text-white/90">{label}</label>
      <div className="auth-field">
        <Icon aria-hidden="true" strokeWidth={1.4} className="ml-3.5 size-5 shrink-0 text-white/60" />
        <input id={id} onChange={(e) => onValue(e.target.value)} {...input} />
        {action}
      </div>
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, "icon" | "action" | "type">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <AuthField
      {...props}
      icon={Lock}
      type={shown ? "text" : "password"}
      minLength={6}
      required
      action={
        <button type="button" aria-label={shown ? "Ocultar senha" : "Mostrar senha"} aria-pressed={shown} onClick={() => setShown(!shown)} className="plain-control flex size-12 shrink-0 items-center justify-center text-white/60">
          <Icon strokeWidth={1.4} className="size-5" />
        </button>
      }
    />
  );
}
