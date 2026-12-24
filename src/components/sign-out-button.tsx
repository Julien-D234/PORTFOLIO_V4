"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Messages } from "@/i18n/dictionaries";

type Labels = Messages["auth"]["signOut"];

export function SignOutButton({ labels, lang }: { labels: Labels; lang: string }) {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  async function onClick() {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      if (res.ok) {
        router.push(`/${lang}/login`);
        router.refresh();
        return;
      }
    } catch {
      // réseau indisponible : la session est peut-être encore ouverte
    }
    setFailed(true);
    setLoading(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="border-2 border-(--ink) rounded-(--r) bg-(--card) px-3 py-1 text-[15px] shadow-[4px_4px_0_var(--shadow-c)] disabled:opacity-60 text-(--txt)"
      >
        {labels.label}
      </button>
      {failed ? (
        <p role="alert" className="text-[13px] text-(--bad)">
          {labels.error}
        </p>
      ) : null}
    </>
  );
}
