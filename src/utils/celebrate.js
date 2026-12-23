/**
 * A handful of paper arrows, the same shape and colours as a swap, for the few
 * moments worth marking (a finished session, a review). Loaded only when used,
 * and skipped for anyone who asked for less motion.
 */
const COLORS = ['#ff7a59', '#14724a'];
const ARROW = 'M0 0H9L14 5L9 10H0Z';

export const celebrate = async () => {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const { default: confetti } = await import('canvas-confetti');
    confetti({
      particleCount: 36,
      spread: 70,
      startVelocity: 32,
      ticks: 120,
      origin: { y: 0.7 },
      colors: COLORS,
      shapes: [confetti.shapeFromPath({ path: ARROW })],
      scalar: 1.3,
      zIndex: 100,
    });
  } catch {
    // Decorative only
  }
};
