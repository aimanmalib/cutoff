"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { TryData } from "@/lib/engine";

const Data = createContext<TryData | null>(null);

/** data/try.json in the page's language, for the checker and its answer. */
export function useTryData(): TryData {
  const value = useContext(Data);
  if (!value) throw new Error("useTryData must be used inside <TryDataProvider>");
  return value;
}

export function TryDataProvider({ data, children }: { data: TryData; children: ReactNode }) {
  return <Data.Provider value={data}>{children}</Data.Provider>;
}
