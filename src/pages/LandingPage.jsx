import React from 'react';
import PublicLayout from '../layouts/PublicLayout';
import Hero from '../components/landing/Hero';
import BentoShowcase from '../components/landing/BentoShowcase';
import PlatformTour, { SkillMarquee } from '../components/landing/PlatformTour';
import HowItWorks from '../components/landing/HowItWorks';
import CategoryShowcase from '../components/landing/CategoryShowcase';
import CollegeSpotlight from '../components/landing/CollegeSpotlight';
import FinalCTA from '../components/landing/FinalCTA';

const LandingPage = () => {
  return (
    <PublicLayout>
      {/* 1. Hero with headline, CTAs, and two-student exchange visual preview */}
      <Hero />

      {/* 2. Skills marquee + interactive tour of the live platform (Sprints 9–12) */}
      <SkillMarquee />
      <PlatformTour />

      {/* 3. Inspo-Architected Bento Grid & Stat Row Showcase */}
      <BentoShowcase />

      {/* 4. How It Works: Discover, Connect, Exchange */}
      <HowItWorks />

      {/* 5. Example Skill Categories: Programming, Design, Languages, Photography, Music, Fitness, Academics, Other */}
      <CategoryShowcase />

      {/* 6. College-focused Section: Exclusively for Mount Carmel College students */}
      <CollegeSpotlight />

      {/* 7. Strong Final CTA */}
      <FinalCTA />
    </PublicLayout>
  );
};

export default LandingPage;
