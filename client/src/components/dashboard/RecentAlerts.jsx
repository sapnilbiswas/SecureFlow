import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import Badge from '../shared/Badge';
import Spinner from '../shared/Spinner';

const ScoreBar = ({ score }) => {
  const color =
    score >= 86 ? 'bg-red-500' :
    score >= 61 ? 'bg-orange-500' :
    score >= 31 ? 'bg-amber-500' :
    'bg-emerald-500';

  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-xs font-mono text-white/60">{score}</span>
    </div>
  );
};

const RecentAlerts = ({ data, loading }) => {
  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="section-title">Recent Alerts</h3>
          <p className="text-xs text-white/40 mt-0.5">Latest flagged & blocked transactions</p>
        </div>
        {data?.length > 0 && (
          <span className="text-xs text-white/30">{data.length} shown</span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Spinner size="md" />
        </div>
      ) : !data || data.length === 0 ? (
        <div className="text-center py-10">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-white/40 text-sm">No recent alerts</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((txn, i) => (
            <div
              key={txn._id || i}
              className="p-3 rounded-xl bg-surface-700/40 border border-white/5 hover:border-white/10
                         transition-colors duration-150"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-white truncate">
                      {txn.merchantName || 'Unknown Merchant'}
                    </span>
                    <Badge value={txn.status} />
                  </div>
                  <p className="text-xs text-white/40 mt-0.5 truncate font-mono">
                    {txn.transactionId}
                  </p>
                  <ScoreBar score={txn.riskScore || 0} />
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-white">
                    ${txn.amount?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs text-white/30 mt-1">
                    {txn.createdAt
                      ? formatDistanceToNow(new Date(txn.createdAt), { addSuffix: true })
                      : '—'}
                  </p>
                </div>
              </div>
              {txn.geminiExplanation && (
                <p className="text-xs text-white/40 mt-2 line-clamp-1 italic">
                  "{txn.geminiExplanation}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentAlerts;
