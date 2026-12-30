import { copy } from '@/copy';
import { useEffect, useRef, useState } from 'react';
import { landingRotation, pickIndex } from '@/domain/wheel';
import { cryptoUint32 } from '@/lib/random';
import { DachshundPointer } from './art/Dachshund';

export interface WheelSegment {
  key: string;
  label: string;
}

interface Props {
  segments: WheelSegment[]; // at least 2 to be spinnable
  onResult(segment: WheelSegment): void;
  onSpinStart?(): void;
  /** Index to land on, for callers that have already drawn the result. Random if left out. */
  pick?(): number;
  /** Text of the spin button. */
  spinLabel?: string;
}

const SPIN_MS = 4500;
const TURNS = 5;
const R = 200;

// Brown, white and the two tints. The label colour follows the fill for contrast.
const STYLES = [
  { fill: 'fill-brown', text: 'fill-white' },
  { fill: 'fill-white', text: 'fill-ink' },
  { fill: 'fill-tint-strong', text: 'fill-ink' },
  { fill: 'fill-tint', text: 'fill-ink' },
];
// Alternates brown/light all the way round, including where the last segment meets the first.
const styleFor = (i: number, count: number) =>
  STYLES[count % 2 === 1 && i === count - 1 ? 2 : i % 2 === 0 ? 0 : i % 4 === 1 ? 1 : 3];

const point = (deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return `${R * Math.sin(rad)} ${-R * Math.cos(rad)}`;
};

/**
 * Generic wheel of fortune. The winner is drawn (or taken from `pick`) before the animation starts
 * and reported through `onResult` once the wheel has stopped on it. With reduced motion the wheel jumps there directly.
 * Remount (change `key`) if the segments change.
 */
export function Wheel({ segments, onResult, onSpinStart, pick, spinLabel = copy.wheel.spin }: Props) {
  const [rotation, setRotation] = useState(0);
  const [duration, setDuration] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const count = segments.length;
  const slice = 360 / count;
  const fontSize = count <= 6 ? 22 : count <= 10 ? 18 : count <= 16 ? 14 : 10;
  const maxChars = Math.floor(130 / (fontSize * 0.58));

  const spin = () => {
    if (spinning || count < 2) return;
    const index = pick ? pick() : pickIndex(count, cryptoUint32);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    onSpinStart?.();
    setRotation((r) => landingRotation(r, index, count, reduced ? 0 : TURNS));
    setDuration(reduced ? 0 : SPIN_MS);
    if (reduced) return onResult(segments[index]);
    setSpinning(true);
    // A timer instead of `transitionend`, which does not fire if the transition is skipped.
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      onResult(segments[index]);
    }, SPIN_MS);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      {/* The height left over by the rest of the pop-up, so that it does not scroll. */}
      <div className="relative w-[min(560px,100vh-340px)] min-w-[240px] pt-[52px]">
        <DachshundPointer className="absolute left-1/2 top-0 z-10 h-[84px] max-w-none -translate-x-1/2" />
        <svg
          className="block w-full cursor-pointer" viewBox="-206 -206 412 412" onClick={spin}
          role="img" aria-label={copy.wheel.label(segments.map((s) => s.label))}
        >
          <g style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${duration}ms cubic-bezier(0.15, 0.6, 0.1, 1)` }}>
            {segments.map((s, i) => {
              const { fill, text } = styleFor(i, count);
              return (
                <g key={s.key}>
                  {count === 1 ? (
                    <circle r={R} className={`${fill} stroke-ink`} strokeWidth="4" />
                  ) : (
                    <path
                      d={`M0 0 L${point(i * slice)} A${R} ${R} 0 ${slice > 180 ? 1 : 0} 1 ${point((i + 1) * slice)} Z`}
                      className={`${fill} stroke-ink`} strokeWidth="4" strokeLinejoin="round"
                    />
                  )}
                  <text
                    transform={`rotate(${(i + 0.5) * slice - 90})`} x={R - 36}
                    textAnchor="end" dominantBaseline="central" fontSize={fontSize} fontWeight="800" className={text}
                  >
                    {s.label.length > maxChars ? `${s.label.slice(0, maxChars - 1)}…` : s.label}
                  </text>
                </g>
              );
            })}
          </g>
          <circle r="26" className="fill-white stroke-ink" strokeWidth="5" />
        </svg>
      </div>
      {/* A native button, so Enter and Space spin. aria-disabled keeps the focus during a spin. */}
      <button data-spin type="button" className="btn min-w-[260px] aria-disabled:opacity-40" aria-disabled={spinning || count < 2} onClick={spin}>
        {spinning ? copy.wheel.spinning : spinLabel}
      </button>
    </div>
  );
}
