import React from 'react';

/**
 * Spinner loading indicator.
 *
 * @param {Object} props
 * @param {'xs'|'sm'|'md'|'lg'|'xl'} [props.size='md']
 * @param {string} [props.className]
 * @param {string} [props.color] - Tailwind color class e.g. 'text-brand-400'
 */
const Spinner = ({ size = 'md', className = '', color = 'text-brand-400' }) => {
  const sizeClass = {
    xs: 'w-3 h-3 border',
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-2',
    xl: 'w-14 h-14 border-[3px]',
  }[size] || 'w-6 h-6 border-2';

  return (
    <div
      className={`${sizeClass} ${color} border-current border-t-transparent
                  rounded-full animate-spin ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
};

export default Spinner;
