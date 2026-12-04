"use client";

import { CalendarDays, CircleCheck, House, LayoutGrid, MessageCircle, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { textePastille } from "@/components/ui/Pastille";
import { cx } from "@/lib/cx";

export type NavIcon = "home" | "calendar" | "messages" | "dispos" | "plus";

const ICONS: Record<NavIcon, LucideIcon> = {
  home: House,
  calendar: CalendarDays,
  messages: MessageCircle,
  dispos: CircleCheck,
  plus: LayoutGrid,
};

/** prefixes : autres pages où la zone reste allumée (les écrans ouverts depuis « Plus »). */
/** pastille : non lus, en haut à droite de l'icône (maquette M-Messages). */
export type BottomNavItem = { href: string; label: string; icon: NavIcon; prefixes?: string[]; pastille?: number };

/** Une conversation ouverte prend tout l'écran (maquette M-Conversation) : pas de barre. */
const PLEIN_ECRAN = /^\/m\/messagerie\/(?!nouvelle$)[^/]+$/;

const allume = (pathname: string, item: BottomNavItem) => {
  if (item.href === "/m") return pathname === "/m" || pathname.startsWith("/m/notifications");
  return [item.href, ...(item.prefixes ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
};

/** Maquette : barre blanche en pilule, 5 zones au maximum, la zone ouverte sur fond clair. */
export function BottomNav({ items }: { items: BottomNavItem[] }) {
  const pathname = usePathname();
  if (PLEIN_ECRAN.test(pathname)) return null;

  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-3 pb-[max(14px,env(safe-area-inset-bottom))]"
    >
      <ul className="flex rounded-full bg-card p-1 shadow-[0_6px_20px_rgb(13_42_47/0.16)]">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const actif = allume(pathname, item);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={actif ? "page" : undefined}
                className={cx(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs",
                  actif ? "bg-brand-50 font-bold text-brand-700" : "text-muted hover:text-ink",
                )}
              >
                <span className="relative">
                  <Icon className="size-[22px]" strokeWidth={2} aria-hidden />
                  {(item.pastille ?? 0) > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] leading-none font-bold text-card">
                      {textePastille(item.pastille ?? 0)}
                      <span className="sr-only"> non lus</span>
                    </span>
                  )}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
