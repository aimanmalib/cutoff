"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { createT, type Locale, type T, type Vars } from "@/lib/i18n-client";

const I18n = createContext<{ locale: Locale; locales: string[]; t: T } | null>(null);

/** Text for client components. Server components use getT() from lib/i18n-server. */
export function useT() {
  const value = useContext(I18n);
  if (!value) throw new Error("useT must be used inside <Providers>");
  return value;
}

type Props = { locale: Locale; locales: string[]; messages: object; shared: Vars; children: ReactNode };

export function Providers({ locale, locales, messages, shared, children }: Props) {
  const value = useMemo(() => ({ locale, locales, t: createT(messages, shared) }), [locale, locales, messages, shared]);
  return (
    <I18n.Provider value={value}>
      {/* reducedMotion="user": transforms are dropped for people who ask for less motion; state still changes. */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </I18n.Provider>
  );
}
