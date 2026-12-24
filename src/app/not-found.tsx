import { headers } from "next/headers";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

// Remplace la 404 intégrée de Next, dont les styles inline sont bloqués par la CSP.
export default async function NotFound() {
  const lang = (await headers()).get("x-locale") ?? defaultLocale;
  const { notFound } = await getDictionary(lang);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-[30px]">404</h1>
      <p className="text-[15px] text-(--mut)">{notFound.message}</p>
    </main>
  );
}
