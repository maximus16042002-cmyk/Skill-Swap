import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  isDark: false,
});

const THEME_STORAGE_KEY = 'mcc_collegiate_theme_v2';

const savedTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
};

const deviceIsDark = () => window.matchMedia('(prefers-color-scheme: dark)');

/** Follows the device until the student picks a theme, then remembers the pick. */
export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => savedTheme() || (deviceIsDark().matches ? 'dark' : 'light'));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const device = deviceIsDark();
    const follow = () => { if (!savedTheme()) setTheme(device.matches ? 'dark' : 'light'); };
    device.addEventListener('change', follow);
    return () => device.removeEventListener('change', follow);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Works for this visit; it just won't be remembered.
    }
  };

  const isDark = theme === 'dark';

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default ThemeContext;
