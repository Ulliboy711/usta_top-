// Minimal i18n with React context. Stores language in localStorage.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "uz" | "ru" | "en";

import { uz } from "./locales/uz";
import { ru } from "./locales/ru";
import { en } from "./locales/en";

const dictionaries = { uz, ru, en } as const;
type Dict = typeof uz;

type I18nCtx = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: keyof Dict) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

const STORAGE_KEY = "ustatop_locale";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("uz");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && ["uz", "ru", "en"].includes(saved)) setLocaleState(saved);
    } catch {}
  }, []);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {}
  };

  const value = useMemo<I18nCtx>(() => {
    const dict = dictionaries[locale];
    return {
      locale,
      setLocale,
      t: (key) => (dict as Record<string, string>)[key as string] ?? (key as string),
    };
  }, [locale]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

/** Pick localized field (name_uz / name_ru / name_en) from a record. */
export function pickLocalized<T extends Record<string, unknown>>(
  row: T,
  base: string,
  locale: Locale,
): string {
  const key = `${base}_${locale}` as keyof T;
  const fallback = `${base}_uz` as keyof T;
  return (row[key] as string) ?? (row[fallback] as string) ?? "";
}
