import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { buttonClass } from '../components/common/buttonStyles';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';

/** A swap that only goes one way: you asked, and nothing comes back. */
const NotFoundPage = () => {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  usePageTitle('Page not found');
  const asked = pathname.length > 40 ? `${pathname.slice(0, 40)}…` : pathname;
  return (
    <PublicLayout>
      <div className="wrap pb-20 pt-9 sm:pt-14">
        <h1 className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3rem]">Page not found</h1>
        <div className="slip mt-7 max-w-4xl [--cut:28px] sm:[--cut:44px]">
          <p className="slip-half slip-get min-h-28 pl-5 sm:min-h-36 sm:pl-8" data-fill="solid">
            <span className="text-lg leading-tight sm:text-xl">
              You asked for <span className="block text-2xl font-bold [overflow-wrap:anywhere] sm:text-4xl">{asked}</span>
            </span>
          </p>
          <p className="slip-half slip-give min-h-28 pl-12 sm:min-h-36 sm:pl-16" data-fill="open">
            <span className="text-2xl font-bold text-muted sm:text-4xl">We have nothing there</span>
          </p>
        </div>
        <p className="mt-6 max-w-xl text-lg text-muted">The link may be old, or the address may have a typo.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {isAuthenticated && <Link to="/dashboard" className={buttonClass({ size: 'lg' })}>Go to your home</Link>}
          <Link to="/" className={buttonClass({ size: 'lg', variant: isAuthenticated ? 'outline' : 'primary' })}>Go to the front page</Link>
        </div>
      </div>
    </PublicLayout>
  );
};

export default NotFoundPage;
