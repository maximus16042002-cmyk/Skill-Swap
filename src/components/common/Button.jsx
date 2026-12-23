import React from 'react';
import { Loader2 } from 'lucide-react';
import { buttonClass } from './buttonStyles';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  className = '',
  onClick,
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    onClick={onClick}
    className={buttonClass({ variant, size, className })}
    {...props}
  >
    {loading && <Loader2 size={17} className="shrink-0 animate-spin" />}
    {children}
  </button>
);

export default Button;
