import React from 'react';

const Card = ({
  children,
  className = '',
  hover = false,
  padding = 'p-6',
  variant = 'default',
  ...props
}) => {
  const variantStyles = variant === 'glass' 
    ? 'bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs'
    : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs';

  const hoverStyles = hover 
    ? 'hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200' 
    : 'transition-colors duration-150';

  return (
    <div
      className={`${variantStyles} rounded-2xl sm:rounded-3xl ${hoverStyles} ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;

