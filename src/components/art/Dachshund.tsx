// Illustrated dachshund art. All pictures live in ./img: WebP with a transparent background, about
// 3x the size they are shown at. They are decoration next to text, so they have an empty alt text.
import dogFront from './img/dog-front.webp';
import dogRear from './img/dog-rear.webp';
import head from './img/head.webp';
import logo from './img/logo.webp';
import pointer from './img/pointer.webp';
import sleeping from './img/sleeping.webp';
import trophy from './img/trophy.webp';

interface ArtProps { className?: string }

export function DachshundHead({ className = 'h-20' }: ArtProps) {
  return <img src={head} alt="" className={className} />;
}

/**
 * Dog whose length shows `pct` (0-100): 0 is the shortest dog, 100 fills the container.
 * Rear and front keep their size, only the body between them grows (`.dog` in index.css).
 */
export function DachshundBar({ pct }: { pct: number }) {
  return (
    <div className="dog" style={{ width: `calc(var(--dog-min) + (100% - var(--dog-min)) * ${pct / 100})` }}>
      <div className="dog-body" />
      <img src={dogRear} alt="" className="dog-rear" />
      <img src={dogFront} alt="" className="dog-front" />
    </div>
  );
}

export function SleepingDachshund({ className = 'w-[420px] max-w-full' }: ArtProps) {
  return <img src={sleeping} alt="" className={className} />;
}

export function Trophy({ className = 'h-[120px] flex-none' }: ArtProps) {
  return <img src={trophy} alt="" className={className} />;
}

/** Dachshund head from above, nose down. Marks the winning segment of the wheel. */
export function DachshundPointer({ className = '' }: ArtProps) {
  return <img src={pointer} alt="" className={className} />;
}

export function LogoDog({ className = 'h-11' }: ArtProps) {
  return <img src={logo} alt="" className={className} />;
}
