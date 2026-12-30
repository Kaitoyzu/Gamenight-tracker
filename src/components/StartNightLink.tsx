import { copy } from '@/copy';
import type { CSSProperties } from 'react';
import { ButtonLink } from './ButtonLink';

/** Left and top in %, size in `--u` (index.css). Placed around the label, never behind it. */
const STARS = [[6, 26, 16], [12, 66, 11], [3, 74, 9], [27, 13, 9], [60, 13, 10], [72, 86, 11], [44, 88, 8]];

/**
 * The main button of the home screen (issue #2). Plain at rest; on hover and keyboard focus night
 * falls: the face turns dark, stars come out and a crescent moon with a paw print rises.
 * Styles: `.btn-night` in index.css.
 * `blocked`: a night is in progress. The button is disabled and says why (issue #53).
 */
export function StartNightLink({ blocked }: { blocked: boolean }) {
  if (blocked) {
    return (
      <>
        <button type="button" disabled aria-describedby="start-blocked" className="btn btn-lg btn-night">{copy.home.start}</button>
        <p id="start-blocked" className="text-[length:calc(24*var(--u))]">{copy.home.startBlocked}</p>
      </>
    );
  }
  return (
    <ButtonLink to="/new" className="btn btn-lg btn-night">
      <span className="night-sky" aria-hidden="true">
        {STARS.map(([left, top, size], i) => (
          <svg
            key={i} viewBox="0 0 20 20" className="night-star"
            style={{ '--n': i, left: `${left}%`, top: `calc(${top}% - ${size / 2} * var(--u))`, width: `calc(${size} * var(--u))`, height: `calc(${size} * var(--u))` } as CSSProperties}
          >
            <path d="M10 0l2.4 7.6L20 10l-7.6 2.4L10 20l-2.4-7.6L0 10l7.6-2.4Z" />
          </svg>
        ))}
        <svg viewBox="0 0 64 64" className="night-moon">
          <path className="fill-tint" d="M27.26 6.05A28 28 0 1 0 56.66 38.37 22 22 0 1 1 27.26 6.05Z" />
          <g className="fill-tint-strong">
            <path d="M8 15.5A28 28 0 0 0 49 53.6 32 32 0 0 1 8 15.5Z" />
            <circle cx="17" cy="27" r="2.6" />
            <circle cx="26" cy="43" r="3" />
          </g>
          <g className="fill-white" transform="translate(25.5 6.5) rotate(14 15 15) scale(1.32)">
            <ellipse cx="4.6" cy="10.4" rx="2.3" ry="3" />
            <ellipse cx="9.2" cy="5.6" rx="2.4" ry="3.2" />
            <ellipse cx="14.8" cy="5.6" rx="2.4" ry="3.2" />
            <ellipse cx="19.4" cy="10.4" rx="2.3" ry="3" />
            <path d="M12 10.6c-3.3 0-6.3 3.7-6.3 6.8 0 2.2 1.6 3.3 3.3 3.3 1.2 0 1.9-.5 3-.5s1.8.5 3 .5c1.7 0 3.3-1.1 3.3-3.3 0-3.1-3-6.8-6.3-6.8z" />
          </g>
        </svg>
      </span>
      <span className="relative">{copy.home.start}</span>
    </ButtonLink>
  );
}
