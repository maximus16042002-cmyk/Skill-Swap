import React from 'react';

/** An address that breaks before the @ when there isn't room for one line. */
const Email = ({ children }) => {
  const [name, ...rest] = String(children || '').split('@');
  return <span className="[overflow-wrap:anywhere] md:[overflow-wrap:break-word]">{name}<wbr />{rest.length > 0 && `@${rest.join('@')}`}</span>;
};

export default Email;
