export function ScoreRing({
  score,
  size = 136,
  strokeWidth = 10,
  label,
  grade: gradeOverride,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  grade?: 'A' | 'B' | 'C' | 'D' | 'F';
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const grade =
    gradeOverride ||
    (clamped >= 90 ? 'A' : clamped >= 80 ? 'B' : clamped >= 65 ? 'C' : clamped >= 50 ? 'D' : 'F');

  const strokeCls =
    clamped >= 80
      ? 'stroke-emerald-600 dark:stroke-emerald-500'
      : clamped >= 55
        ? 'stroke-amber-500'
        : 'stroke-red-600 dark:stroke-red-500';

  const textCls =
    clamped >= 80
      ? 'text-emerald-700 dark:text-emerald-400'
      : clamped >= 55
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400';

  const statusText =
    clamped >= 80 ? 'Healthy' : clamped >= 55 ? 'Needs Attention' : 'Critical Issues';

  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Score ${clamped} out of 100, Grade ${grade}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-700"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className={`${strokeCls} transition-all duration-500`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold tabular-nums font-display ${textCls}`}>
            {clamped}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">/ 100 · {grade}</span>
        </div>
      </div>
      {label && <span className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>}
      <span className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{statusText}</span>
    </div>
  );
}
