import { formatRating } from "@/lib/books/rating";

/** Nota de solo lectura: ★★★★½ con el número al lado. */
export function Stars({ value, label }: { value: number; label: string }) {
  const full = Math.floor(value);
  return (
    <span aria-label={label} className="whitespace-nowrap text-star">
      <span aria-hidden="true" className="tracking-[2px]">
        {"★".repeat(full)}
        {value % 1 ? "½" : ""}
      </span>{" "}
      <span aria-hidden="true" className="font-display font-semibold text-ink">
        {formatRating(value)}
      </span>
    </span>
  );
}
