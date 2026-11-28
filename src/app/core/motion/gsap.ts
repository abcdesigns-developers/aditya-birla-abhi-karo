import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registered = false;

/** One place to set up GSAP. Every section calls this instead of registering plugins itself. */
export function useGsap() {
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
  return { gsap, ScrollTrigger };
}

/**
 * Re-measure every ScrollTrigger, top of the page first. Use this instead of
 * ScrollTrigger.refresh(). A section that sets up late (e.g. after the web font
 * loads) would otherwise be measured before the pinned sections above it, miss
 * their extra scroll length, and pin and unpin in the wrong place.
 */
export function refreshInPageOrder() {
  const { ScrollTrigger } = useGsap();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

/** True when the user asked their OS for less motion (or when we can't tell, e.g. in tests). */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}