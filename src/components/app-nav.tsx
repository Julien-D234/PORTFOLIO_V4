import { NavLinks, type NavItem } from "@/components/nav-links";
import { SignOutButton } from "@/components/sign-out-button";
import type { Messages } from "@/i18n/dictionaries";
import { GAMES_ENABLED } from "@/lib/features";

// Composant serveur : les liens admin ne sont transmis au navigateur que pour un admin.
// Simple affichage, la protection reste assurée par requireAdmin sur chaque page.
export function AppNav({ dict, lang, isAdmin }: { dict: Messages; lang: string; isAdmin: boolean }) {
  const nav = dict.admin.nav;
  const items: NavItem[] = isAdmin
    ? [
        { href: `/${lang}/admin`, label: nav.dashboard, exact: true },
        { href: `/${lang}/admin/users`, label: nav.users },
        { href: `/${lang}/admin/projects`, label: nav.projects },
        ...(GAMES_ENABLED ? [{ href: `/${lang}/admin/games`, label: nav.games }] : []),
        { href: `/${lang}/admin/audit`, label: nav.audit },
        { href: `/${lang}/profile`, label: nav.profile },
      ]
    : [
        { href: `/${lang}/projects`, label: nav.projects },
        { href: `/${lang}/profile`, label: nav.profile },
      ];
  return (
    <nav className="flex flex-wrap gap-2">
      <NavLinks items={items} />
      <SignOutButton labels={dict.auth.signOut} lang={lang} />
    </nav>
  );
}
