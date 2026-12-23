/**
 * Based on ScrollVelocity from React Bits (https://reactbits.dev).
 * Copyright (c) 2026 David Haz. MIT + Commons Clause License Condition v1.0:
 * free to use inside a website or app, not to be resold as a component. The
 * notice and licence must stay with this file: see ScrollVelocity.LICENSE.txt.
 *
 * Changed here: a row stands still until the page scrolls or someone drags it,
 * and the options this site doesn't use are gone.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';

const wrap = (min, max, v) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

const ScrollVelocity = ({ children, velocity = 70, copies = 2, className = '' }) => {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const speed = useSpring(useVelocity(scrollY), { damping: 40, stiffness: 300 });
  const factor = useTransform(speed, [0, 1000], [0, 2.4], { clamp: false });
  const still = useReducedMotion();
  const copyRef = useRef(null);
  const [width, setWidth] = useState(0);
  const direction = useRef(1);
  const fling = useRef(0);
  const drag = useRef({ id: null, x: 0, time: 0, velocity: 0 });

  useLayoutEffect(() => {
    const el = copyRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const x = useTransform(baseX, (v) => (width === 0 ? '0px' : `${wrap(-width, 0, v)}px`));

  useAnimationFrame((_, delta) => {
    if (still) return;
    const f = factor.get();
    const push = Math.abs(f);
    if (push < 0.004 && fling.current === 0) return;
    if (f !== 0) direction.current = Math.sign(f);
    let travel = direction.current * velocity * (delta / 1000) * (1 + push) * Math.min(1, push * 2.5);
    if (drag.current.id === null && fling.current !== 0) {
      travel += fling.current * (Math.min(delta, 64) / 1000);
      fling.current *= Math.exp(-delta / 420);
      if (Math.abs(fling.current) < 4) fling.current = 0;
    }
    baseX.set(baseX.get() + travel);
  });

  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, time: e.timeStamp, velocity: 0 };
    fling.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dt = Math.max(e.timeStamp - d.time, 1);
    d.velocity += ((dx / dt) * 1000 - d.velocity) * (1 - Math.exp(-dt / 50));
    d.x = e.clientX;
    d.time = e.timeStamp;
    baseX.set(baseX.get() + dx);
  };
  const up = (e) => {
    const d = drag.current;
    if (d.id !== e.pointerId) return;
    fling.current = still || e.timeStamp - d.time > 90 ? 0 : Math.max(-5000, Math.min(5000, d.velocity));
    d.id = null;
  };

  return (
    <div
      className={`lane cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <motion.div className="lane-track" style={{ x }}>
        {Array.from({ length: copies }, (_, i) => (
          <span key={i} ref={i === 0 ? copyRef : null} className="lane-copy" aria-hidden={i > 0 ? true : undefined}>{children}</span>
        ))}
      </motion.div>
    </div>
  );
};

export default ScrollVelocity;
