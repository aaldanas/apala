"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

const ITEMS = [
  { href: "/feed", key: "feed", icon: <path d="M4 6h16M4 12h16M4 18h10" /> },
  { href: "/buscar", key: "search", icon: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></> },
  { href: "/apala", key: "shelf", icon: <path d="M5 4v15M9 6v13M13 4v15M16 7l3.5 11.5M3 20h18" /> },
  { href: "/avisos", key: "notifications", icon: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></> },
  { href: "/perfil", key: "profile", icon: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.3-3.6 4.1-5.4 7.5-5.4s6.2 1.8 7.5 5.4" /></> },
] as const;

/** Barra inferior. `unread` es el número de avisos sin leer, que sale como insignia en Avisos. */
export function BottomNav({ unread = 0 }: { unread?: number }) {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="sticky bottom-0 z-10 border-t border-line bg-paper-light pb-[max(env(safe-area-inset-bottom),14px)] pt-1.5">
      <ul className="mx-auto grid max-w-md grid-cols-5">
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
                <span className="relative">
                  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    {item.icon}
                  </svg>
                  {item.key === "notifications" && unread > 0 && (
                    <span aria-hidden="true" className="absolute -top-1.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brick px-1 text-[10.5px] font-semibold leading-none text-paper-light">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </span>
                {t(item.key)}
                {item.key === "notifications" && unread > 0 && <span className="sr-only"> {t("unread", { count: unread })}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
