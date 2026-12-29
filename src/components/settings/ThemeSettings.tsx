import { Moon, Sun, SunMoon } from "lucide-react";

import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { useTheme, type Theme } from "@/hooks/use-theme";

const THEMES: [Theme, string, typeof Sun][] = [
  ["light", "Claro", Sun],
  ["dark", "Escuro", Moon],
  ["system", "Automático", SunMoon],
];

export function ThemeSettings() {
  const { theme, setTheme } = useTheme();
  return (
    <Surface glass="liquid" className="grid grid-cols-3 gap-2 p-3" role="group" aria-label="Tema">
      {THEMES.map(([value, label, Icon]) => (
        <Button
          key={value}
          type="button"
          variant={theme === value ? "primary" : "ghost"}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className="h-auto flex-col py-3"
        >
          <Icon />
          {label}
        </Button>
      ))}
    </Surface>
  );
}
