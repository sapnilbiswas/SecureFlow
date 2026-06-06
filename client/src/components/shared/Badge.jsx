import React from 'react';

const RISK_STYLES = {
  low:      'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  medium:   'bg-amber-500/15 text-amber-400 border-amber-500/20',
  high:     'bg-orange-500/15 text-orange-400 border-orange-500/20',
  critical: 'bg-red-500/15 text-red-400 border-red-500/20',
};

const STATUS_STYLES = {
  pending:     'bg-blue-500/15 text-blue-400 border-blue-500/20',
  approved:    'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  flagged:     'bg-orange-500/15 text-orange-400 border-orange-500/20',
  blocked:     'bg-red-500/15 text-red-400 border-red-500/20',
  open:        'bg-blue-500/15 text-blue-400 border-blue-500/20',
  investigating:'bg-purple-500/15 text-purple-400 border-purple-500/20',
  escalated:   'bg-orange-500/15 text-orange-400 border-orange-500/20',
  resolved:    'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  closed:      'bg-gray-500/15 text-gray-400 border-gray-500/20',
  admin:       'bg-brand-500/15 text-brand-400 border-brand-500/20',
  analyst:     'bg-purple-500/15 text-purple-400 border-purple-500/20',
  viewer:      'bg-gray-500/15 text-gray-400 border-gray-500/20',
};

/**
 * Generic badge component for risk levels, statuses, and roles.
 *
 * @param {Object} props
 * @param {string} props.value - The value to display (e.g. 'critical', 'flagged')
 * @param {'risk'|'status'|'role'|'custom'} [props.type='status']
 * @param {string} [props.className]
 * @param {string} [props.customStyle] - Custom Tailwind classes for 'custom' type
 */
const Badge = ({ value, type = 'status', className = '', customStyle = '' }) => {
  let style = '';

  if (type === 'risk') {
    style = RISK_STYLES[value] || 'bg-gray-500/15 text-gray-400 border-gray-500/20';
  } else if (type === 'role') {
    style = STATUS_STYLES[value] || 'bg-gray-500/15 text-gray-400 border-gray-500/20';
  } else if (type === 'custom') {
    style = customStyle;
  } else {
    style = STATUS_STYLES[value] || 'bg-gray-500/15 text-gray-400 border-gray-500/20';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold
                  uppercase tracking-wider border ${style} ${className}`}
    >
      {value}
    </span>
  );
};

export default Badge;
