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
      <Hero />

      <SkillMarquee />
      <PlatformTour />

      <BentoShowcase />

      <HowItWorks />

      <CategoryShowcase />

      <CollegeSpotlight />

      <FinalCTA />
    </PublicLayout>
  );
};

export default LandingPage;
