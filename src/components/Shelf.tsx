/** Ilustración de la balda con libros de la pantalla de bienvenida. */
export function ShelfIllustration() {
  return (
    <div aria-hidden="true" className="mx-auto w-64">
      <div className="flex h-28 items-end justify-center gap-1">
        <span className="h-24 w-6 rounded-t-sm bg-moss" />
        <span className="h-28 w-8 rounded-t-sm bg-[#c9a227]" />
        <span className="h-[88px] w-5 rounded-t-sm bg-brick" />
        <span className="h-[100px] w-7 rounded-t-sm bg-[#e4dccb]" />
        <span className="h-[104px] w-7 rounded-t-sm bg-[#1f3a5f]" />
        <span className="ml-5 h-24 w-7 origin-bottom-right -rotate-[14deg] rounded-t-sm bg-[#b5562f]" />
      </div>
      <div className="h-3 rounded-sm bg-gradient-to-b from-[#a0704a] to-[#7a4f2d] shadow-[0_8px_12px_-6px_rgba(60,35,15,.5)]" />
    </div>
  );
}
