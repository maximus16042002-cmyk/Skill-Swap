import { useCallback, useLayoutEffect, useState } from 'react';

const MARGIN = 8;

/**
 * Positions a floating panel (rendered in a portal) next to its anchor using
 * fixed coordinates, so it can never be clipped by an `overflow-hidden`
 * ancestor. Opens below the anchor, flips above when there isn't room, stays
 * inside the viewport horizontally and follows scroll/resize.
 *
 * @param {React.RefObject<HTMLElement>} anchorRef element the panel attaches to
 * @param {React.RefObject<HTMLElement>} panelRef  the floating panel
 * @param {boolean} open
 * @param {{ align?: 'left'|'right', offset?: number, matchWidth?: boolean, limit?: number }} [options] `limit` is the tallest the panel is ever shown
 * @returns {{ top: number, left: number, width?: number, maxHeight: number, placement: 'top'|'bottom' } | null}
 */
export const useAnchoredPosition = (anchorRef, panelRef, open, { align = 'left', offset = 8, matchWidth = false, limit = Infinity } = {}) => {
  const [position, setPosition] = useState(null);

  const update = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;

    const rect = anchor.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const width = matchWidth ? rect.width : panel.offsetWidth;
    const height = Math.min(panel.scrollHeight, limit);

    const spaceBelow = viewportH - rect.bottom - offset - MARGIN;
    const spaceAbove = rect.top - offset - MARGIN;
    const placement = height > spaceBelow && spaceAbove > spaceBelow ? 'top' : 'bottom';
    const maxHeight = Math.max(120, placement === 'bottom' ? spaceBelow : spaceAbove);
    const shownHeight = Math.min(height, maxHeight);

    const top = placement === 'bottom' ? rect.bottom + offset : rect.top - offset - shownHeight;
    const preferredLeft = align === 'right' ? rect.right - width : rect.left;
    const left = Math.max(MARGIN, Math.min(preferredLeft, viewportW - width - MARGIN));

    setPosition({ top, left, width: matchWidth ? rect.width : undefined, maxHeight, placement });
  }, [anchorRef, panelRef, align, offset, matchWidth, limit]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, update]);

  return position;
};

/** Inline style for a positioned panel; hidden until the first measurement. */
export const anchoredStyle = (position) =>
  position
    ? {
        position: 'fixed',
        top: position.top,
        left: position.left,
        width: position.width,
        maxHeight: position.maxHeight,
      }
    : { position: 'fixed', top: 0, left: 0, visibility: 'hidden' };
