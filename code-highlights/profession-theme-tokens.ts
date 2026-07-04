// KAYNAK: packages/core/src/professions.ts  +  packages/ui/src/tokens.ts
// -----------------------------------------------------------------------------
// Neden önemli: CanVault'un ayırt edici özelliği — her meslek kendi temasıyla
// çalışır. Ama "tema" tanımı platform sınırını GEÇMEZ:
//
//   • packages/core   → yalnızca SEMANTİK token (mode / surface / accentFamily).
//                       İçinde Tailwind sınıfı, JSX ya da hex-dışı hiçbir DOM
//                       bağımlılığı YOK. Bu paketi mobile (react-native) de tüketir.
//   • packages/ui     → semantik token'ı SOMUT Tailwind sınıfına çözer. Web'e özel.
//
// Kritik detay: Tailwind derleyicisi kaynağı STATİK tarar; `bg-${x}-950` gibi
// dinamik string'leri göremez. Bu yüzden her aile/mod kombinasyonu LİTERAL
// yazılır ve `resolveTheme` eksik token'da yüksek sesle fırlatır — yeni bir
// meslek alt-dalı eksik token'la eklenirse token testi anında kırmızıya döner.
// -----------------------------------------------------------------------------

// ---- packages/core (platform-agnostik, SADECE veri+tip) ---------------------

export interface SubtypeTheme {
  mode: "light" | "dark";
  surface: "slate" | "stone" | "emerald" | "cyan" | "blue" | "purple" | "rose";
  accentFamily: "indigo" | "yellow" | "emerald" | "cyan" | "blue" | "purple";
  accent: string; // bağlantı çizgisi (hex) — platform-agnostik passthrough
}

// Örnek: her meslek alt-dalı yalnızca semantik token taşır (JSX/Tailwind YOK):
export const professionExample = {
  id: "gamedev",
  name: "Oyun Geliştirme",
  iconName: "Gamepad2", // lucide ADI — bileşen değil
  subtypes: [
    { id: "programming", name: "Oyun Programlama",
      theme: { mode: "dark", surface: "zinc", accentFamily: "red", accent: "#f87171" } },
  ],
};

// ---- packages/ui (web'e özel, semantik → somut Tailwind) --------------------

export interface ResolvedTheme {
  bg: string; text: string; card: string; dots: string; btn: string; accent: string;
}

const surfaceTokens = {
  slate: {
    dark:  { bg: "bg-slate-950", text: "text-slate-200", card: "bg-slate-900/80", dots: "bg-[radial-gradient(#334155_1px,transparent_1px)]" },
    light: { bg: "bg-slate-100", text: "text-slate-900", card: "bg-white/80",     dots: "bg-[radial-gradient(#cbd5e1_1px,transparent_1px)]" },
  },
  // ... her yüzey ailesi için LİTERAL sınıflar (Tailwind statik tarama gereği)
} as const;

const accentTokens = { indigo: "bg-indigo-600", yellow: "bg-yellow-600" /* ... */ } as const;

/** Semantik alt-dal temasını somut Tailwind sınıflarına çözer; eksikse fırlatır. */
export function resolveTheme(theme: SubtypeTheme): ResolvedTheme {
  const surface = (surfaceTokens as any)[theme.surface]?.[theme.mode];
  const btn = (accentTokens as any)[theme.accentFamily];
  if (!surface || !btn) {
    throw new Error(
      `Eksik tema token'ı: surface="${theme.surface}"/${theme.mode}, accentFamily="${theme.accentFamily}"`,
    );
  }
  return { ...surface, btn, accent: theme.accent };
}
