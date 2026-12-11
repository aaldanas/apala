"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { NotificationItem } from "@/lib/social/notifications";

type Props = { initial: NotificationItem[]; markRead: () => Promise<boolean> };

/** Lista de avisos. Los nuevos se quedan resaltados mientras estás en la página. */
export function NotificationList({ initial, markRead }: Props) {
  const t = useTranslations("Notifications");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const router = useRouter();
  const [items] = useState(initial);

  useEffect(() => {
    if (!initial.some((n) => !n.read)) return;
    markRead().then((ok) => {
      if (ok) router.refresh();
    });
  }, [initial, markRead, router]);

  if (items.length === 0) return <p className="px-1.5 font-serif text-lg leading-relaxed">{t("empty")}</p>;

  return (
    <ul className="flex flex-col gap-2">
      {items.map((n) => {
        const href = n.kind === "joined" ? `/persona/${n.actorId}` : `/libro/${n.bookId}`;
        return (
          <li key={n.id}>
            <Link
              href={href}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 ${n.read ? "border-sand bg-paper-light" : "border-wood-light bg-paper"}`}
            >
              <div aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-moss text-sm font-semibold text-paper-light">
                {n.actorName.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm leading-snug">
                  {t(n.kind, { name: n.actorName, title: n.title ?? "" })}
                  {!n.read && <span className="ml-2 rounded-full bg-wood px-2 py-0.5 text-[11px] font-semibold text-paper-light">{t("new")}</span>}
                </p>
                {n.comment && <p className="line-clamp-2 font-serif text-[15px] italic leading-relaxed">“{n.comment}”</p>}
                <time dateTime={n.createdAt} className="text-xs text-ink-soft">
                  {format.relativeTime(new Date(n.createdAt), now)}
                </time>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
