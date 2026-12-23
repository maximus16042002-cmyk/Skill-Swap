import React from 'react';
import Navbar from './Navbar';
import Footer from '../components/landing/Footer';

const PublicLayout = ({ children, minimal = false }) => (
  <div className="flex min-h-screen flex-col bg-page text-ink">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[95] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-page">
      Skip to content
    </a>
    <Navbar minimal={minimal} />
    <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
      {children}
    </main>
    {!minimal && <Footer />}
  </div>
);

export default PublicLayout;
