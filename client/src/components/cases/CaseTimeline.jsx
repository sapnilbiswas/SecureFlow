import React from 'react';
import { format } from 'date-fns';

/**
 * CaseTimeline — renders the case event timeline.
 * @param {Object[]} timeline
 */
const CaseTimeline = ({ timeline }) => {
  if (!timeline || timeline.length === 0) {
    return <p className="text-sm text-white/30">No timeline events yet.</p>;
  }

  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-3.5 top-0 bottom-0 w-px bg-white/10" />

      <div className="space-y-4">
        {timeline.map((entry, i) => (
          <div key={i} className="flex gap-4 relative">
            {/* Dot */}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 relative z-10
                             ${i === 0 ? 'bg-brand-600' : 'bg-surface-600 border border-white/10'}`}>
              <div className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-white' : 'bg-white/30'}`} />
            </div>

            <div className="flex-1 min-w-0 pb-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-white">{entry.action}</p>
                <span className="text-xs text-white/30 flex-shrink-0 tabular-nums">
                  {entry.timestamp ? format(new Date(entry.timestamp), 'MMM d, HH:mm') : '—'}
                </span>
              </div>
              {entry.performedBy && (
                <p className="text-xs text-white/40 mt-0.5">
                  by {entry.performedBy.fullName || entry.performedBy.email || 'System'}
                </p>
              )}
              {entry.note && (
                <p className="text-xs text-white/60 mt-1.5 p-2.5 rounded-lg bg-white/5 border border-white/5">
                  {entry.note}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CaseTimeline;
