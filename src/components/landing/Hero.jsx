import React from 'react';
import { Link } from 'react-router-dom';
import { buttonClass } from '../common/buttonStyles';
import { useAuth } from '../../context/AuthContext';

const Hero = () => {
  const { isAuthenticated } = useAuth();
  return (
    <section className="pt-5 sm:pt-8" aria-labelledby="hero-title">
      <h1 id="hero-title" className="hero-slip">
        <span className="hero-pass-get">
          <span className="hero-get"><span className="line">You teach me</span>{' '}<span className="line">Figma.</span></span>
        </span>
        <span className="hero-pass-give">
          <span className="hero-give"><span className="line">I teach you</span>{' '}<span className="line">Python.</span></span>
        </span>
      </h1>
      <div className="wrap mt-7 flex flex-col gap-6 pb-16 sm:mt-10 sm:pb-24 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
        <p className="max-w-[36rem] text-xl leading-normal sm:text-[1.375rem]">
          Skill Swap finds college students who can teach each other. You teach something you know, and they teach you something you want to learn. No money changes hands.
        </p>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:pt-1">
          <Link to={isAuthenticated ? '/discover' : '/register'} className={buttonClass({ size: 'lg' })}>
            {isAuthenticated ? 'Find a swap' : 'Join with your college email'}
          </Link>
          <a href="#try" className={buttonClass({ size: 'lg', variant: 'outline' })}>Try it first</a>
        </div>
      </div>
    </section>
  );
};

export default Hero;
