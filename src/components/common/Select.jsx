import React from 'react';

/** A labelled drop-down. `options` are plain strings, or [value, label] pairs. */
const Select = ({ label, id, options, className = '', ...props }) => (
  <div className={`w-full ${className}`}>
    <label htmlFor={id} className="field-label">{label}</label>
    <select id={id} className="field" {...props}>
      {options.map((option) => {
        const [value, text] = Array.isArray(option) ? option : [option, option];
        return <option key={value} value={value}>{text}</option>;
      })}
    </select>
  </div>
);

export default Select;
