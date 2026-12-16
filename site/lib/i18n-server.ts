import { cookies } from "next/headers";
import { defaultLocale, dictionaries, isLocale, sharedVars, type Locale } from "@/lib/i18n";
import { LOCALE_COOKIE, createT } from "@/lib/i18n-client";

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : defaultLocale;
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: createT(dictionaries[locale], sharedVars), messages: dictionaries[locale] };
}
