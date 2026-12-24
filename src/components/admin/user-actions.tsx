"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Messages } from "@/i18n/dictionaries";
import { adminErrorKey } from "@/lib/admin-errors";

type Labels = Messages["admin"]["users"]["actions"];

type Props = {
  labels: Labels;
  lang: string;
  userId: string;
  email: string;
  isAdmin: boolean;
  banned: boolean;
  locked: boolean;
};

type Block = "role" | "access" | "ban" | "danger";

const DURATIONS = ["3600", "86400", "604800", "2592000", "0"] as const;

export function UserActions({ labels, lang, userId, email, isAdmin, banned, locked }: Props) {
  const router = useRouter();
  const currentRole = isAdmin ? "admin" : "user";
  const [role, setRole] = useState(currentRole);
  const [notice, setNotice] = useState<{ block: Block; ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmBan, setConfirmBan] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [banReason, setBanReason] = useState("");
  const [banDuration, setBanDuration] = useState<(typeof DURATIONS)[number]>("86400");

  async function call(block: Block, path: string, body: unknown): Promise<{ link?: string } | null> {
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ block, ok: false, text: labels.errors[adminErrorKey(res.status, data)] });
        return null;
      }
      setNotice({ block, ok: true, text: labels.done });
      return (data ?? {}) as { link?: string };
    } catch {
      setNotice({ block, ok: false, text: labels.errors.network });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function run(block: Block, path: string, body: unknown) {
    const data = await call(block, path, body);
    if (data) router.refresh();
    return data;
  }

  async function regenerate() {
    setLink(null);
    setCopied(false);
    const data = await run("access", `/api/admin/users/${userId}/invitation?lang=${lang}`, {});
    if (data?.link) setLink(data.link);
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function ban() {
    const data = await run("ban", `/api/auth/admin/ban-user`, {
      userId,
      banReason: banReason || undefined,
      banExpiresIn: Number(banDuration) || undefined,
    });
    if (data) setConfirmBan(false);
  }

  async function remove() {
    // pas de refresh : cette page n'existe plus après la suppression
    if (await call("danger", `/api/auth/admin/remove-user`, { userId })) router.replace(`/${lang}/admin/users`);
  }

  const card = "flex flex-col gap-3 border-2 rounded-(--r) bg-(--card) p-4";
  const field = "border-2 border-(--ink) rounded-(--r) bg-(--card) px-2 py-1 text-[13px]";
  const btnBase =
    "border-2 border-(--ink) rounded-(--r) px-3 py-1 text-[13px] shadow-[4px_4px_0_var(--shadow-c)] disabled:opacity-60";
  const btn = `${btnBase} bg-(--card)`;
  const btnDanger = `${btnBase} bg-(--bad) text-(--on-bad)`;
  const message = (block: Block) =>
    notice?.block === block ? (
      <p role={notice.ok ? "status" : "alert"} className={`text-[13px] ${notice.ok ? "text-(--ok)" : "text-(--bad)"}`}>
        {notice.text}
      </p>
    ) : null;

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} border-(--ink)`}>
        <h3 className="text-[15px]">{labels.setRole}</h3>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={labels.setRole}
            disabled={busy}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className={field}
          >
            <option value="user">user</option>
            <option value="admin">admin</option>
          </select>
          <button
            type="button"
            disabled={busy || role === currentRole}
            className={btn}
            onClick={() => void run("role", `/api/auth/admin/set-role`, { userId, role })}
          >
            {labels.saveRole}
          </button>
        </div>
        {message("role")}
      </section>

      <section className={`${card} border-(--ink)`}>
        <h3 className="text-[15px]">{labels.access}</h3>
        <div className="flex flex-wrap items-center gap-3">
          {locked ? (
            <button type="button" disabled={busy} className={btn} onClick={() => void run("access", `/api/admin/users/${userId}/unlock`, {})}>
              {labels.unlock}
            </button>
          ) : null}
          <button type="button" disabled={busy} className={btn} onClick={() => void run("access", `/api/auth/admin/revoke-user-sessions`, { userId })}>
            {labels.revoke}
          </button>
          <button type="button" disabled={busy} className={btn} onClick={() => void regenerate()}>
            {labels.regenerate}
          </button>
        </div>
        {link ? (
          <div className="flex flex-col gap-2 text-[13px]">
            <span>{labels.linkLabel}</span>
            <code className="break-all rounded-(--r) border-2 border-(--ink) bg-(--bg) p-2">{link}</code>
            <button type="button" className={`${btn} self-start`} onClick={() => void copy()}>
              {copied ? labels.copied : labels.copy}
            </button>
          </div>
        ) : null}
        {message("access")}
      </section>

      <section className={`${card} border-(--ink)`}>
        <h3 className="text-[15px]">{labels.banTitle}</h3>
        {banned ? (
          <div>
            <button type="button" disabled={busy} className={btn} onClick={() => void run("ban", `/api/auth/admin/unban-user`, { userId })}>
              {labels.unban}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-[13px]">
                {labels.banReason}
                <input disabled={busy || confirmBan} value={banReason} onChange={(e) => setBanReason(e.target.value)} className={field} />
              </label>
              <label className="flex flex-col gap-1 text-[13px]">
                {labels.banDuration}
                <select
                  disabled={busy || confirmBan}
                  value={banDuration}
                  onChange={(e) => setBanDuration(e.target.value as (typeof DURATIONS)[number])}
                  className={field}
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {labels.durations[d]}
                    </option>
                  ))}
                </select>
              </label>
              {confirmBan ? null : (
                <button type="button" disabled={busy} className={btn} onClick={() => setConfirmBan(true)}>
                  {labels.ban}
                </button>
              )}
            </div>
            {confirmBan ? (
              <div className="flex flex-wrap items-center gap-3 text-[13px]">
                <span className="break-all">
                  {labels.confirmBan} <strong>{email}</strong> ({labels.durations[banDuration]})
                </span>
                <button type="button" disabled={busy} className={btn} onClick={() => setConfirmBan(false)}>
                  {labels.cancel}
                </button>
                <button type="button" disabled={busy} className={btnDanger} onClick={() => void ban()}>
                  {labels.confirmBanAction}
                </button>
              </div>
            ) : null}
          </>
        )}
        {message("ban")}
      </section>

      <section className={`${card} mt-4 border-(--bad)`}>
        <h3 className="text-[15px] text-(--bad)">{labels.danger}</h3>
        <label className="flex flex-col gap-1 text-[13px]">
          <span className="break-all">
            {labels.confirmDelete} <strong>{email}</strong>
          </span>
          <input
            autoComplete="off"
            disabled={busy}
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            className={`${field} w-full max-w-sm`}
          />
        </label>
        <div>
          <button type="button" disabled={busy || confirmEmail !== email} className={btnDanger} onClick={() => void remove()}>
            {labels.delete}
          </button>
        </div>
        {message("danger")}
      </section>
    </div>
  );
}
