// Dachshund line art: black outlines, brown fills. Colors come from the theme only.
export function DachshundHead({ fill = '#8a5a2b', className = '' }: { fill?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 80 64" aria-hidden="true">
      <path d="M14 40 Q10 14 32 8 Q52 4 58 24 L74 28 Q80 32 76 42 Q72 48 58 48 Q40 52 14 40Z" fill={fill} stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="74" cy="33" r="5" fill="#111" />
      <circle cx="46" cy="24" r="3.5" fill="#111" />
      <path d="M26 14 Q6 24 14 56 Q32 56 34 26Z" fill="#8a5a2b" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function DachshundTail({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 30 46" aria-hidden="true">
      <path d="M28 42 Q8 38 4 6" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Dog whose body length is `pct` percent of its container. */
export function DachshundBar({ pct, lead = false }: { pct: number; lead?: boolean }) {
  return (
    <div className={`dog${lead ? ' lead' : ''}`} style={{ width: `${pct}%` }}>
      <DachshundTail className="dog-tail" />
      <div className="dog-body" />
      <DachshundHead fill="var(--fill)" className="dog-head" />
    </div>
  );
}

export function SleepingDachshund({ className = 'w-[340px] max-w-full' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 280 120" aria-hidden="true">
      <path d="M46 70 Q18 66 10 36" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
      <rect x="40" y="52" width="170" height="38" rx="19" fill="#8a5a2b" stroke="#111" strokeWidth="4" />
      <rect x="62" y="86" width="18" height="16" fill="#8a5a2b" stroke="#111" strokeWidth="4" />
      <rect x="170" y="86" width="18" height="16" fill="#8a5a2b" stroke="#111" strokeWidth="4" />
      <ellipse cx="214" cy="76" rx="26" ry="22" fill="#8a5a2b" stroke="#111" strokeWidth="4" />
      <rect x="220" y="74" width="48" height="22" rx="11" fill="#8a5a2b" stroke="#111" strokeWidth="4" />
      <circle cx="264" cy="80" r="5" fill="#111" />
      <path d="M212 68 q7 6 14 0" fill="none" stroke="#111" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M196 62 Q184 80 198 98 Q212 92 208 66Z" fill="#fff" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      <text x="222" y="40" fontSize="22" fontWeight="800" fill="#8a5a2b">z</text>
      <text x="240" y="24" fontSize="28" fontWeight="800" fill="#8a5a2b">Z</text>
    </svg>
  );
}

export function Trophy({ className = 'w-[110px] flex-none' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 72" aria-hidden="true">
      <path d="M14 6h32v22a16 16 0 0 1-32 0z" fill="#8a5a2b" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      <path d="M14 12H4q0 16 12 18M46 12h10q0 16-12 18" fill="none" stroke="#111" strokeWidth="4" />
      <path d="M30 44v14M18 66h24l-4-8H22z" fill="#8a5a2b" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

/** Dachshund head looking down, nose first. Marks the winning segment of the wheel. */
export function DachshundPointer({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 96" aria-hidden="true">
      <path d="M18 8 Q32 0 46 8 Q56 26 46 48 L40 82 Q32 96 24 82 L18 48 Q8 26 18 8Z" fill="#8a5a2b" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      <path d="M17 14 Q-2 24 6 56 Q18 60 20 36Z" fill="#8a5a2b" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      <path d="M47 14 Q66 24 58 56 Q46 60 44 36Z" fill="#8a5a2b" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="24" cy="34" r="3.5" fill="#111" />
      <circle cx="40" cy="34" r="3.5" fill="#111" />
      <ellipse cx="32" cy="84" rx="8" ry="7" fill="#111" />
    </svg>
  );
}

export function LogoDog({ className = 'h-11 w-14' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 90 44" aria-hidden="true">
      <path d="M4 30 Q-2 20 4 8" fill="none" stroke="#111" strokeWidth="4" strokeLinecap="round" />
      <rect x="4" y="16" width="52" height="16" rx="8" fill="#8a5a2b" stroke="#111" strokeWidth="3.5" />
      <rect x="12" y="30" width="7" height="9" fill="#8a5a2b" stroke="#111" strokeWidth="3" />
      <rect x="42" y="30" width="7" height="9" fill="#8a5a2b" stroke="#111" strokeWidth="3" />
      <ellipse cx="62" cy="20" rx="10" ry="9" fill="#8a5a2b" stroke="#111" strokeWidth="3.5" />
      <rect x="66" y="20" width="20" height="10" rx="5" fill="#8a5a2b" stroke="#111" strokeWidth="3.5" />
      <circle cx="84" cy="23" r="3" fill="#111" />
    </svg>
  );
}
