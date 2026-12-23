import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../ui/Logo';

const REPO = 'https://github.com/maximus16042002-cmyk/Skill-Swap';
const LINK = 'inline-flex min-h-11 items-center text-ink underline decoration-edge decoration-1 underline-offset-4 hover:decoration-ink hover:decoration-2';

const Footer = () => (
  <footer className="border-t border-line">
    <div className="wrap flex flex-col gap-6 py-10 md:flex-row md:items-end md:justify-between">
      <div>
        <Logo />
        <p className="mt-3 max-w-md text-base text-muted">
          Built by one BCA student in Bengaluru, as a fifth semester project at Mount Carmel College (now Mount Carmel University).
        </p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-base">
        <Link to="/register" className={LINK}>Join free</Link>
        <Link to="/login" className={LINK}>Log in</Link>
        <a href={REPO} className={LINK}>See the code</a>
        <Link to="/admin/login" className={LINK}>Admin login</Link>
      </nav>
    </div>
  </footer>
);

export default Footer;
