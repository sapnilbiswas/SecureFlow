import React from 'react';
import { formatDistanceToNow, format } from 'date-fns';
import Badge from '../shared/Badge';

const PRIORITY_COLORS = {
  critical: 'border-l-red-500 bg-red-500/5',
  high:     'border-l-orange-500 bg-orange-500/5',
  medium:   'border-l-amber-500 bg-amber-500/5',
  low:      'border-l-emerald-500 bg-emerald-500/5',
};

/**
 * CaseList — renders a list of cases.
 *
 * @param {Object} props
 * @param {Object[]} props.cases
 * @param {string|null} props.selectedId
 * @param {(c: Object) => void} props.onSelect
 * @param {Object} props.pagination
 * @param {(page: number) => void} props.onPageChange
 */
const CaseList = ({ cases, selectedId, onSelect, pagination, onPageChange }) => {
  if (cases.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-brand-600/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-white/40">No cases found</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {cases.map((c) => (
        <div
          key={c._id}
          id={`case-${c._id}`}
          onClick={() => onSelect(c)}
          className={`glass-card p-4 cursor-pointer border-l-4 transition-all duration-200
                      hover:border-white/10 ${PRIORITY_COLORS[c.priority] || ''}
                      ${selectedId === c._id ? 'ring-1 ring-brand-500/30' : ''}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs font-mono text-white/40">{c.caseNumber}</span>
                <Badge value={c.status} />
                <Badge value={c.priority} type="risk" />
              </div>
              <p className="text-sm font-semibold text-white truncate">{c.title}</p>
              {c.description && (
                <p className="text-xs text-white/40 mt-1 line-clamp-1">{c.description}</p>
              )}
            </div>
            <div className="text-right flex-shrink-0 text-xs text-white/30">
              {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
            </div>
          </div>

          <div className="flex items-center gap-4 mt-3 text-xs text-white/40">
            {c.assignedTo && (
              <span className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                {c.assignedTo.fullName || c.assignedTo.email}
              </span>
            )}
            <span className="flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {c.timeline?.length || 0} event{c.timeline?.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      ))}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-white/30">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={!pagination.hasPrevPage}
              className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-30"
            >
              ← Prev
            </button>
            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={!pagination.hasNextPage}
              className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-30"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CaseList;
