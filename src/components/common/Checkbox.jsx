import React from 'react';

const Checkbox = ({ id, label, error = '', className = '', ...props }) => (
  <div className={className}>
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
      <input
        id={id}
        type="checkbox"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-note` : undefined}
        className="h-5 w-5 shrink-0 cursor-pointer accent-ink"
        {...props}
      />
      {label}
    </label>
    {error && <p id={`${id}-note`} className="text-[15px] font-medium text-bad">{error}</p>}
  </div>
);

export default Checkbox;
