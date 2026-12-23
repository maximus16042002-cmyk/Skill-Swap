import { useEffect } from 'react';

const FRONT_PAGE = 'Skill Swap: you teach me, I teach you';

/** Names the browser tab after the page you're on. */
export const usePageTitle = (name) => {
  useEffect(() => {
    document.title = name ? `${name} | Skill Swap` : FRONT_PAGE;
    return () => { document.title = FRONT_PAGE; };
  }, [name]);
};
