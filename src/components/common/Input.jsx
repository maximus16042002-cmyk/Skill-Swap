import React, { useState } from 'react';

/** A labelled text box. Errors replace the hint, so there is one line to read. */
const Input = ({
  label,
  id,
  type = 'text',
  error = '',
  helperText = '',
  className = '',
  showPasswordToggle = false,
  ...props
}) => {
  const [shown, setShown] = useState(false);
  const note = error || helperText;
  return (
    <div className={`w-full ${className}`}>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={showPasswordToggle && shown ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`field ${showPasswordToggle ? 'pr-[4.5rem]' : ''} ${error ? 'border-bad' : ''}`}
          {...props}
        />
        {showPasswordToggle && (
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            className="absolute inset-y-0 right-0 min-w-16 px-3 text-[15px] font-semibold text-muted -outline-offset-4 hover:text-ink"
            aria-label={shown ? 'Hide password' : 'Show password'}
          >
            {shown ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {note && <p id={`${id}-note`} className={`mt-1.5 text-[15px] leading-snug ${error ? 'font-medium text-bad' : 'text-muted'}`}>{note}</p>}
    </div>
  );
};

export default Input;
