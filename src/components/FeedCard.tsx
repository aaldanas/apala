"use client";

import Link from "next/link";
import { useNow, useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { NewComment } from "@/app/actions/social";
import { formatRating } from "@/lib/books/rating";
import type { FeedComment, FeedItem } from "@/lib/social/data";
import { BookCover } from "./BookCover";
import { SpoilerText } from "./SpoilerText";

type Props = {
  item: FeedItem;
  me: string;
  react: (activityId: string, on: boolean) => Promise<boolean>;
  comment: (activityId: string, body: string) => Promise<NewComment | null>;
  uncomment: (commentId: string) => Promise<boolean>;
};

/** Tarjeta del feed: quién, qué hizo con qué libro, su nota y reseña, me gusta y comentarios (RF-17 a RF-19). */
export function FeedCard({ item, me, react, comment, uncomment }: Props) {
  const t = useTranslations();
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const [liked, setLiked] = useState(item.liked);
  const [likes, setLikes] = useState(item.likes);
  const [comments, setComments] = useState<FeedComment[]>(item.comments);
  const [open, setOpen] = useState(item.comments.length > 0);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggleLike() {
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    startTransition(async () => {
      if (!(await react(item.id, next))) {
        setLiked(!next);
        setLikes((n) => n + (next ? -1 : 1));
      }
    });
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    startTransition(async () => {
      const saved = await comment(item.id, body);
      if (saved) {
        setComments((c) => [...c, saved]);
        setDraft("");
        setError(false);
      } else setError(true);
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      if (await uncomment(id)) setComments((c) => c.filter((x) => x.id !== id));
    });
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-sand bg-paper-light p-3.5">
      <div className="flex items-center gap-2.5">
        <div aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-moss text-sm font-semibold text-paper-light">
          {item.name.slice(0, 1).toUpperCase()}
        </div>
        <p className="flex-1 text-sm leading-snug">
          <Link href={`/persona/${item.userId}`} className="font-semibold">
            {item.name}
          </Link>{" "}
          {t(`Feed.${item.kind}`)}
        </p>
        <time dateTime={item.createdAt} className="text-xs text-ink-soft">
          {format.relativeTime(new Date(item.createdAt), now)}
        </time>
      </div>

      <Link href={`/libro/${item.bookId}`} className="flex items-start gap-3">
        <BookCover seed={item.bookId} title={item.title} authors={item.authors} coverUrl={item.coverUrl} size="sm" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[17px] font-semibold leading-tight">{item.title}</span>
          <span className="text-[13px] text-ink-soft">{item.authors.join(", ")}</span>
          {item.rating !== null && (
            <span aria-label={t("Rating.value", { value: formatRating(item.rating) })} className="tracking-[1px] text-star">
              {"★".repeat(Math.floor(item.rating))}
              {item.rating % 1 ? "½" : ""}
            </span>
          )}
        </div>
      </Link>

      {item.review &&
        (item.spoiler ? (
          <SpoilerText text={item.review} hiddenLabel={t("Book.spoiler")} />
        ) : (
          <p className="font-serif text-[15px] italic leading-relaxed">{item.review}</p>
        ))}

      <div className="flex gap-1.5 border-t border-[#ede3d2] pt-1.5">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={t("Feed.like", { count: likes })}
          onClick={toggleLike}
          className={`flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium ${liked ? "text-brick" : "text-ink-soft"}`}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
          </svg>
          {likes}
        </button>
        <button
          type="button"
          aria-expanded={open}
          aria-label={t("Feed.comments", { count: comments.length })}
          onClick={() => setOpen(!open)}
          className="flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-ink-soft"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M5 5h14v10H10l-4 4v-4H5z" />
          </svg>
          {comments.length}
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-2">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-2 text-sm">
              <p>
                <strong className="font-semibold">{c.name}</strong> {c.body}
              </p>
              {c.userId === me && (
                <button
                  type="button"
                  aria-label={t("Feed.deleteComment")}
                  onClick={() => remove(c.id)}
                  className="flex h-8 w-8 flex-none items-center justify-center text-ink-soft"
                >
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          <form onSubmit={send} className="flex gap-2">
            <label htmlFor={`comment-${item.id}`} className="sr-only">
              {t("Feed.commentLabel")}
            </label>
            <input
              id={`comment-${item.id}`}
              value={draft}
              maxLength={1000}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("Feed.commentPlaceholder")}
              className="min-h-10 flex-1 rounded-lg border border-[#d7c9af] bg-white/60 px-3 text-sm"
            />
            <button type="submit" disabled={pending || !draft.trim()} className="min-h-10 rounded-lg bg-wood px-3 text-[13px] font-semibold text-paper-light disabled:opacity-50">
              {t("Feed.send")}
            </button>
          </form>
          {error && (
            <p role="alert" className="text-sm text-brick">
              {t("Feed.error")}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
