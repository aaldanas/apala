"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition } from "react";
import { resizePhoto } from "@/lib/profile/resize";
import { Avatar } from "./Avatar";

type Props = {
  name: string;
  initial: string | null;
  setPhoto: (dataUrl: string) => Promise<string | null>;
  removePhoto: () => Promise<boolean>;
  resize?: (file: File) => Promise<string>;
};

/** Foto de perfil con botones para elegir una nueva o quitarla. */
export function PhotoPicker({ name, initial, setPhoto, removePhoto, resize = resizePhoto }: Props) {
  const t = useTranslations("Profile");
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const choose = (file: File | undefined) => {
    if (!file) return;
    setFailed(false);
    startTransition(async () => {
      try {
        const saved = await setPhoto(await resize(file));
        if (saved) setUrl(saved);
        else setFailed(true);
      } catch {
        setFailed(true);
      }
      if (input.current) input.current.value = "";
    });
  };

  const remove = () => {
    setFailed(false);
    startTransition(async () => {
      if (await removePhoto()) setUrl(null);
      else setFailed(true);
    });
  };

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} url={url} size="lg" tone="wood" />
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">{name}</h1>
        <div className="flex flex-wrap gap-x-4">
          <label
            htmlFor={inputId}
            aria-disabled={pending}
            className={`flex min-h-11 cursor-pointer items-center text-sm font-medium text-wood ${pending ? "opacity-60" : ""}`}
          >
            {url ? t("changePhoto") : t("addPhoto")}
          </label>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={pending}
            onChange={(e) => choose(e.target.files?.[0])}
          />
          {url && (
            <button type="button" onClick={remove} disabled={pending} className="min-h-11 text-sm font-medium text-ink-soft">
              {t("removePhoto")}
            </button>
          )}
        </div>
        <p role="status" className="text-[13px] text-brick">
          {failed ? t("photoFailed") : ""}
        </p>
      </div>
    </div>
  );
}
