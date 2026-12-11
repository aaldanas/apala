"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

const ITEMS = [
  { href: "/feed", key: "feed", icon: <path d="M4 6h16M4 12h16M4 18h10" /> },
  { href: "/buscar", key: "search", icon: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></> },
  { href: "/apala", key: "shelf", icon: <path d="M5 4v15M9 6v13M13 4v15M16 7l3.5 11.5M3 20h18" /> },
  { href: "/perfil", key: "profile", icon: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.3-3.6 4.1-5.4 7.5-5.4s6.2 1.8 7.5 5.4" /></> },
] as const;

export function BottomNav() {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="sticky bottom-0 z-10 border-t border-line bg-paper-light pb-[max(env(safe-area-inset-bottom),14px)] pt-1.5">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map((item) => {
          const current = pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 flex-col items-center gap-1 py-1.5 text-[11px] ${
                  current ? "font-semibold text-ink" : "font-medium text-ink-soft"
                }`}
              >
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  {item.icon}
                </svg>
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
