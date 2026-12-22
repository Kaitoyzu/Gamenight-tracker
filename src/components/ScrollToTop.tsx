import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Every screen starts at the top. BrowserRouter keeps the window's scroll position across
 * route changes, so a screen reached from a scrolled-down page would open scrolled down too.
 * Rendered once in App; reacts to the pathname only, so query or state changes keep the position.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
