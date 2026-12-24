import type { ReactNode } from "react";
import { AppNav } from "@/components/app-nav";
import { getDictionary } from "@/i18n/dictionaries";
import { requireAdmin } from "@/server/guards";

export default async function AdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  await requireAdmin();
  const dict = await getDictionary(lang);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 p-6">
      <AppNav dict={dict} lang={lang} isAdmin />
      {children}
    </main>
  );
}
