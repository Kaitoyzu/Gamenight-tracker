import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Points before a result was edited, passed along by the edit screen, so the leaderboard can move
 * from the old standings to the new ones. They live in the history entry, which would replay the
 * animation on Back or reload: `played` removes them once the animation is done.
 */
export function useOldStandings() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const from = (state as { from?: Record<string, number> } | null)?.from;
  const played = useCallback(() => navigate(pathname + search, { replace: true, state: null }), [navigate, pathname, search]);
  return { from, played };
}
