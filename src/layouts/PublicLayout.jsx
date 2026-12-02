import React from 'react';
import Navbar from './Navbar';
import Footer from '../components/landing/Footer';

const PublicLayout = ({ children, minimal = false }) => {
  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-150">
      <Navbar isAuthenticatedLayout={false} minimal={minimal} />
      <main className="flex-1">
        {children}
      </main>
      {!minimal && <Footer />}
    </div>
  );
};

export default PublicLayout;
