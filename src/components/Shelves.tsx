"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { MoveExtras, ShelfItem } from "@/lib/books/shelf-data";
import { moveBook, shelfOf, type ShelfStatus } from "@/lib/books/shelves";
import { spineStyle } from "@/lib/books/spine";

/** Orden de las baldas en pantalla (como en las maquetas). */
export const SHELF_ORDER: ShelfStatus[] = ["reading", "want", "read", "left"];

type Props = {
  items: ShelfItem[];
  move: (id: string, status: ShelfStatus, extras?: MoveExtras) => Promise<void>;
  reorder: (id: string, beforeId: string | null) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

type Step = "menu" | "ask" | "pages" | "left" | "remove";

export function Shelves({ items, move, reorder, remove }: Props) {
  const t = useTranslations();
  const [books, setBooks] = useState(items);
  const [openId, setOpenId] = useState<string | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  const [, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const selected = books.find((b) => b.id === openId) ?? null;

  function tap(id: string) {
    if (openId === id) setStep("menu");
    else {
      setOpenId(id);
      setStep(null);
    }
  }

  function closeMenu() {
    setStep(null);
  }

  function commitMove(status: ShelfStatus, extras: MoveExtras = {}) {
    if (!selected) return;
    const id = selected.id;
    setBooks((prev) =>
      moveBook(prev, id, status).map((b) =>
        b.id === id && extras.editionPages ? { ...b, pages: extras.editionPages } : b,
      ),
    );
    setStep(null);
    startTransition(() => move(id, status, extras));
  }

  function commitRemove() {
    if (!selected) return;
    const id = selected.id;
    setBooks((prev) => prev.filter((b) => b.id !== id));
    setOpenId(null);
    setStep(null);
    startTransition(() => remove(id));
  }

  function pick(status: ShelfStatus) {
    if (!selected || selected.status === status) return closeMenu();
    if (status === "reading") return setStep(selected.pages ? "ask" : "pages");
    if (status === "left") return setStep("left");
    commitMove(status);
  }

  function onDragEnd(status: ShelfStatus, event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const shelf = shelfOf(books, status);
    const from = shelf.findIndex((b) => b.id === active.id);
    const to = shelf.findIndex((b) => b.id === over.id);
    const reordered = arrayMove(shelf, from, to);
    const beforeId = reordered[to + 1]?.id ?? null;
    const id = String(active.id);
    setBooks((prev) => moveBook(prev, id, status, beforeId));
    startTransition(() => reorder(id, beforeId));
  }

  if (books.length === 0) return null;

  return (
    <>
      <div className="flex flex-col gap-3">
        {SHELF_ORDER.map((status) => {
          const shelf = shelfOf(books, status);
          return (
            <section key={status} aria-label={t(`Shelves.${status}`)} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between px-5">
                <h2 className="text-xs font-semibold uppercase tracking-[.08em] text-wood">{t(`Shelves.${status}`)}</h2>
                <span className="text-xs font-medium text-ink-soft">{t("Shelves.count", { count: shelf.length })}</span>
              </div>
              <div className="mx-2 rounded-t-md bg-paper-shelf">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => onDragEnd(status, e)}>
                  <SortableContext items={shelf.map((b) => b.id)} strategy={horizontalListSortingStrategy}>
                    <div className="flex h-36 items-end gap-[3px] overflow-x-auto px-3 pt-3 [scrollbar-width:none]">
                      {shelf.length === 0 ? (
                        <span className="self-center pb-3 font-display text-sm italic text-ink-soft">{t("Shelf.empty")}</span>
                      ) : (
                        shelf.map((book) => (
                          <Book key={book.id} book={book} open={openId === book.id} onTap={() => tap(book.id)} />
                        ))
                      )}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
              <div
                aria-hidden="true"
                className="mx-1 -mt-2 h-3 rounded-sm bg-gradient-to-b from-[#a0704a] to-[#7a4f2d] shadow-[0_7px_10px_-5px_rgba(60,35,15,.5)]"
              />
            </section>
          );
        })}
      </div>
      {selected && step && (
        <QuickMenu
          book={selected}
          step={step}
          setStep={setStep}
          pick={pick}
          commit={commitMove}
          remove={commitRemove}
          close={closeMenu}
        />
      )}
    </>
  );
}

function Book({ book, open, onTap }: { book: ShelfItem; open: boolean; onTap: () => void }) {
  const t = useTranslations("Shelf");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id });
  const spine = spineStyle(book.externalId ?? book.id);
  const authors = book.authors.join(", ");
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    background: spine.background,
    color: spine.ink,
    height: spine.height,
  };

  if (open) {
    return (
      <button
        ref={setNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        onClick={onTap}
        aria-label={t("coverAria", { title: book.title })}
        style={{ ...style, width: 84, transformOrigin: "left center" }}
        className="apala-flip relative flex flex-none flex-col justify-between overflow-hidden rounded-[2px_6px_6px_2px] p-2.5 pl-3.5 text-left shadow-[inset_5px_0_0_rgba(0,0,0,.16),0_12px_18px_-8px_rgba(40,20,5,.55)]"
      >
        {book.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- portadas externas de Open Library
          <img src={book.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <>
            <span className="font-display text-[13px] font-semibold leading-tight">{book.title}</span>
            <span className="text-[10px] leading-tight opacity-85">{authors}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={onTap}
      aria-label={t("spineAria", { title: book.title, authors })}
      style={{ ...style, width: spine.width }}
      className="flex flex-none cursor-grab touch-none items-center justify-center rounded-[3px_3px_1px_1px] py-2 shadow-[inset_-4px_0_0_rgba(0,0,0,.14),inset_2px_0_0_rgba(255,255,255,.14)]"
    >
      <span
        className="max-h-full overflow-hidden text-ellipsis whitespace-nowrap font-display text-[11px] font-semibold"
        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
      >
        {book.title}
      </span>
    </button>
  );
}

type MenuProps = {
  book: ShelfItem;
  step: Step;
  setStep: (step: Step | null) => void;
  pick: (status: ShelfStatus) => void;
  commit: (status: ShelfStatus, extras?: MoveExtras) => void;
  remove: () => void;
  close: () => void;
};

function QuickMenu({ book, step, setStep, pick, commit, remove, close }: MenuProps) {
  const t = useTranslations();
  const [pages, setPages] = useState("");
  const [leftMode, setLeftMode] = useState<"page" | "percent">("page");
  const [leftAt, setLeftAt] = useState("");

  const label = "text-xs font-semibold uppercase tracking-[.08em] text-wood";
  const input = "min-h-12 rounded-xl border-[1.5px] border-[#d7c9af] bg-white/60 px-4 text-lg";
  const primary = "min-h-12 rounded-xl bg-wood text-sm font-semibold text-paper-light";
  const ghost = "min-h-12 rounded-xl bg-sand text-sm font-semibold text-ink";

  function startWith(value: string) {
    const n = Number.parseInt(value, 10);
    commit("reading", n > 0 ? { editionPages: n } : {});
  }

  function leave() {
    const n = Number.parseInt(leftAt, 10);
    if (Number.isNaN(n)) return commit("left");
    commit("left", leftMode === "page" ? { leftAtPage: n } : { leftAtPercent: Math.min(100, Math.max(0, n)) });
  }

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-end">
      <button type="button" aria-label={t("Shelf.close")} onClick={close} className="absolute inset-0 bg-[rgba(40,24,10,.38)]" />
      <div
        role="dialog"
        aria-label={book.title}
        className="apala-sheet relative mx-auto flex w-full max-w-md flex-col gap-3.5 rounded-t-2xl bg-paper-light px-5 pt-5 pb-8 shadow-[0_-10px_30px_rgba(40,24,10,.2)]"
      >
        <div>
          <p className="font-display text-xl font-semibold">{book.title}</p>
          <p className="text-sm text-ink-soft">{book.authors.join(", ")}</p>
        </div>

        {step === "menu" && (
          <>
            <span className={label}>{t("Shelf.moveTo")}</span>
            <div className="grid grid-cols-2 gap-2">
              {SHELF_ORDER.map((status) => {
                const active = book.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pick(status)}
                    className={`min-h-11 rounded-xl border-[1.5px] border-wood text-sm font-semibold ${
                      active ? "bg-wood text-paper-light" : "text-ink"
                    }`}
                  >
                    {t(`Shelves.${status}`)}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link href={`/libro/${book.bookId}/cuaderno`} className={`${primary} flex items-center justify-center`}>
                {t("Shelf.rate")}
              </Link>
              <Link href={`/libro/${book.bookId}`} className={`${ghost} flex items-center justify-center`}>
                {t("Shelf.detail")}
              </Link>
            </div>
            <button type="button" onClick={() => setStep("remove")} className="min-h-11 text-sm font-medium text-brick">
              {t("Shelf.remove")}
            </button>
          </>
        )}

        {step === "remove" && (
          <>
            <p className="font-display text-lg font-semibold">{t("Shelf.removeQuestion", { title: book.title })}</p>
            <p className="text-sm text-ink-soft">{t("Shelf.removeHint")}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={ghost} onClick={close}>
                {t("Shelf.cancel")}
              </button>
              <button type="button" className="min-h-12 rounded-xl bg-brick text-sm font-semibold text-paper-light" onClick={remove}>
                {t("Shelf.removeConfirm")}
              </button>
            </div>
          </>
        )}

        {step === "ask" && (
          <>
            <span className={label}>{t("Shelf.start")}</span>
            <p className="font-display text-lg font-semibold">{t("Shelf.pagesQuestion", { pages: book.pages ?? 0 })}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={ghost} onClick={() => setStep("pages")}>
                {t("Shelf.no")}
              </button>
              <button type="button" className={primary} onClick={() => commit("reading")}>
                {t("Shelf.yes")}
              </button>
            </div>
          </>
        )}

        {step === "pages" && (
          <>
            <label htmlFor="edition-pages" className={label}>
              {t("Shelf.pagesLabel")}
            </label>
            <input
              id="edition-pages"
              type="number"
              inputMode="numeric"
              min={1}
              value={pages}
              placeholder={book.pages ? String(book.pages) : undefined}
              onChange={(e) => setPages(e.target.value)}
              className={input}
            />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={ghost} onClick={close}>
                {t("Shelf.cancel")}
              </button>
              <button type="button" className={primary} onClick={() => startWith(pages)}>
                {t("Shelf.start")}
              </button>
            </div>
          </>
        )}

        {step === "left" && (
          <>
            <span className={label}>{t("Shelf.leftQuestion")}</span>
            <div role="group" aria-label={t("Shelf.leftQuestion")} className="grid grid-cols-2 rounded-xl bg-sand p-[3px]">
              {(["page", "percent"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={leftMode === mode}
                  onClick={() => setLeftMode(mode)}
                  className={`min-h-9 rounded-lg text-sm font-semibold ${leftMode === mode ? "bg-paper-light" : ""}`}
                >
                  {mode === "page" ? t("Shelf.page") : "%"}
                </button>
              ))}
            </div>
            <label htmlFor="left-at" className="sr-only">
              {leftMode === "page" ? t("Shelf.page") : t("Shelf.percent")}
            </label>
            <input
              id="left-at"
              type="number"
              inputMode="numeric"
              min={0}
              value={leftAt}
              onChange={(e) => setLeftAt(e.target.value)}
              className={input}
            />
            <p className="text-sm text-ink-soft">
              {leftMode === "page" && book.pages ? t("Shelf.editionHas", { pages: book.pages }) : t("Shelf.percentHint")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={ghost} onClick={close}>
                {t("Shelf.cancel")}
              </button>
              <button type="button" className={primary} onClick={leave}>
                {t("Shelf.leave")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
