const SIZES = {
  sm: "h-9 w-9 text-sm",
  lg: "h-16 w-16 text-2xl font-display",
} as const;

const TONES = { moss: "bg-moss", wood: "bg-wood-light" } as const;

type Props = { name: string; url?: string | null; size?: keyof typeof SIZES; tone?: keyof typeof TONES };

/** Foto de perfil, o la inicial del nombre si no hay foto. Es decorativa: el nombre va al lado. */
export function Avatar({ name, url, size = "sm", tone = "moss" }: Props) {
  const box = `flex flex-none items-center justify-center overflow-hidden rounded-full ${SIZES[size]}`;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- la sirve /foto/[id] con su caché; next/image no aporta nada a 256 px.
      <img src={url} alt="" aria-hidden="true" className={`${box} object-cover bg-sand`} />
    );
  }
  return (
    <div aria-hidden="true" className={`${box} ${TONES[tone]} font-semibold text-paper-light`}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
