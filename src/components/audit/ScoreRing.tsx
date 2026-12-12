export function ScoreRing({
  score,
  size = 136,
  strokeWidth = 10,
  label,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const colorClass =
    clamped >= 80
      ? 'stroke-emerald-600 text-emerald-700'
      : clamped >= 55
        ? 'stroke-amber-500 text-amber-700'
        : 'stroke-red-600 text-red-700';

  const statusText =
    clamped >= 80 ? 'Healthy' : clamped >= 55 ? 'Needs Attention' : 'Critical Issues';

  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Score ${clamped} out of 100`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-[#E7D8BE]"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className={`${colorClass.split(' ')[0]} transition-all duration-500`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold tabular-nums font-display ${colorClass.split(' ')[1]}`}>
            {clamped}
          </span>
          <span className="text-xs font-medium text-[#7D6352]">/ 100</span>
        </div>
      </div>
      {label && <span className="mt-2 text-xs font-medium text-[#5C4332]">{label}</span>}
      <span className="mt-1 text-xs font-semibold text-[#2A1A10]">{statusText}</span>
    </div>
  );
}
