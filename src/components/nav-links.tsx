"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; exact?: boolean };

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return items.map(({ href, label, exact }) => {
    const active = pathname === href || (!exact && pathname.startsWith(`${href}/`));
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`border-2 border-(--ink) rounded-(--r) px-3 py-1 text-[15px] shadow-[4px_4px_0_var(--shadow-c)] ${
          active ? "bg-(--hl) text-(--on-hl)" : "bg-(--card) text-(--txt)"
        }`}
      >
        {label}
      </Link>
    );
  });
}
