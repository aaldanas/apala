import { spineStyle } from "@/lib/books/spine";

type Props = { seed: string; title: string; authors: string[]; coverUrl: string | null; size: "sm" | "lg" };

/** Portada real si el catálogo la tiene; si no, una portada dibujada con el color del lomo. */
export function BookCover({ seed, title, authors, coverUrl, size }: Props) {
  const box = size === "lg" ? "h-[180px] w-[120px] p-3 pl-5" : "h-[86px] w-[58px] p-1.5 pl-2.5";
  const shape = "flex-none rounded-[3px_8px_8px_3px] shadow-[inset_6px_0_0_rgba(0,0,0,.12),0_16px_24px_-12px_rgba(40,20,5,.55)]";
  if (coverUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- portadas externas de Open Library
    return <img src={coverUrl} alt="" className={`${box} ${shape} bg-sand object-cover p-0 pl-0`} />;
  }
  const spine = spineStyle(seed);
  return (
    <div aria-hidden="true" className={`${box} ${shape} flex flex-col justify-between overflow-hidden break-words hyphens-auto`} style={{ background: spine.background, color: spine.ink }}>
      <span className={`font-display font-semibold leading-tight ${size === "lg" ? "text-xl" : "text-[11px]"}`}>{title}</span>
      {size === "lg" && <span className="text-[10px] leading-tight">{authors.join(", ")}</span>}
    </div>
  );
}
