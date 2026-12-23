import React, { useEffect } from 'react';
import PublicLayout from '../layouts/PublicLayout';
import Hero from '../components/landing/Hero';
import TryIt from '../components/landing/TryIt';
import Week from '../components/landing/Week';
import BothPhones from '../components/landing/BothPhones';
import Skills from '../components/landing/Skills';
import Questions from '../components/landing/Questions';
import Closing from '../components/landing/Closing';
import '../components/landing/landing.css';

/** Smooth wheel scrolling, on this page only. Touch and reduced motion keep the browser's own. */
const useSmoothWheel = () => {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(pointer: coarse)').matches) return undefined;
    let lenis;
    let gone = false;
    import('lenis').then(({ default: Lenis }) => {
      if (!gone) lenis = new Lenis({ autoRaf: true, anchors: { offset: -72 }, lerp: 0.13, stopInertiaOnNavigate: true });
    }).catch(() => {});
    return () => {
      gone = true;
      lenis?.destroy();
    };
  }, []);
};

const LandingPage = () => {
  useSmoothWheel();
  return (
    <PublicLayout>
      <Hero />
      <TryIt />
      <Week />
      <BothPhones />
      <Skills />
      <Questions />
      <Closing />
    </PublicLayout>
  );
};

export default LandingPage;
