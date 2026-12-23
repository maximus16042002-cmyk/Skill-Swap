import React from 'react';
import { Link } from 'react-router-dom';
import { buttonClass } from '../common/buttonStyles';
import { useAuth } from '../../context/AuthContext';

/** The slip again, left blank for whoever is reading. */
const Closing = () => {
  const { isAuthenticated } = useAuth();
  return (
    <section className="pb-20 sm:pb-28" aria-labelledby="closing-title">
      <div className="wrap">
        <h2 id="closing-title" className="slip text-[1.75rem] font-bold leading-[1.05] [--cut:30px] [--shift:4%] sm:text-[3.25rem] sm:[--cut:54px] sm:[--shift:10%] lg:text-[4rem]">
          <span className="slip-half slip-get min-h-[84px] sm:min-h-[132px]" data-fill="open"><span className="sm:pl-3">What do you want to learn?</span></span>
          <span className="slip-half slip-give min-h-[84px] sm:min-h-[132px] sm:justify-end" data-fill="open"><span className="sm:pr-3">What can you teach?</span></span>
        </h2>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Link to={isAuthenticated ? '/discover' : '/register'} className={buttonClass({ size: 'lg' })}>
            {isAuthenticated ? 'Find a swap' : 'Join free'}
          </Link>
          {!isAuthenticated && <p className="text-lg text-muted">You’ll need your college email.</p>}
        </div>
      </div>
    </section>
  );
};

export default Closing;
