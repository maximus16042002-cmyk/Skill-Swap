/**
 * Confetti bursts for milestone moments (accepted swaps, completed sessions,
 * new badges). Lazy-loaded so it never weighs on the initial bundle.
 */
const COLORS = ['#3b82f6', '#8b5cf6', '#f43f5e', '#f59e0b', '#fde68a'];

export const celebrate = async (intensity = 'normal') => {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const { default: confetti } = await import('canvas-confetti');
    const count = intensity === 'big' ? 220 : 120;
    confetti({ particleCount: count, spread: 80, origin: { y: 0.7 }, colors: COLORS, zIndex: 100, scalar: 0.9 });
    if (intensity === 'big') {
      setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: COLORS, zIndex: 100 }), 180);
      setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: COLORS, zIndex: 100 }), 320);
    }
  } catch (err) {
    // Decorative only
  }
};
