import React from 'react';
import PublicLayout from '../layouts/PublicLayout';
import Hero from '../components/landing/Hero';
import PlatformTour from '../components/landing/PlatformTour';
import HowItWorks from '../components/landing/HowItWorks';
import CategoryShowcase from '../components/landing/CategoryShowcase';
import FinalCTA from '../components/landing/FinalCTA';

const LandingPage = () => {
  return (
    <PublicLayout>
      <Hero />
      <PlatformTour />
      <HowItWorks />
      <CategoryShowcase />
      <FinalCTA />
    </PublicLayout>
  );
};

export default LandingPage;
