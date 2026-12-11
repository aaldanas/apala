type Props = { percent: number; label: string; text: string; size?: number };

/** Arco que se llena según el porcentaje leído, con el porcentaje en el centro. */
export function ProgressRing({ percent, label, text, size = 132 }: Props) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.max(0, Math.min(100, percent));
  const arc = (value / 100) * circumference;

  return (
    <div role="img" aria-label={label} className="relative flex-none" style={{ width: size, height: size }}>
      <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-sand" />
        {value > 0 && (
          <circle
            data-testid="progress-arc"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${arc} ${circumference}`}
            className="stroke-wood transition-[stroke-dasharray] duration-500"
          />
        )}
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-display text-[28px] font-semibold text-ink">
        {text}
      </span>
    </div>
  );
}
