import React from 'react';
import { formatDistanceToNow, format } from 'date-fns';
import Badge from '../shared/Badge';

const RiskBar = ({ score }) => {
  const color =
    score >= 86 ? 'bg-red-500' :
    score >= 61 ? 'bg-orange-500' :
    score >= 31 ? 'bg-amber-500' :
    'bg-emerald-500';

  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${score || 0}%` }} />
      </div>
      <span className="text-xs font-mono text-white/50 tabular-nums w-8">{score ?? '—'}</span>
    </div>
  );
};

/**
 * TransactionRow — single row in the transactions table.
 *
 * @param {Object} props
 * @param {Object} props.transaction
 * @param {boolean} props.isSelected
 * @param {() => void} props.onClick
 */
const TransactionRow = ({ transaction: txn, isSelected, onClick }) => {
  const isNew = Date.now() - new Date(txn.createdAt).getTime() < 30000;

  return (
    <tr
      onClick={onClick}
      className={`table-row cursor-pointer transition-colors duration-150
        ${isSelected ? 'bg-brand-600/10 border-l-2 border-l-brand-500' : ''}
        ${isNew ? 'animate-fade-in' : ''}
      `}
    >
      {/* ID */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          {isNew && (
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse flex-shrink-0" />
          )}
          <span className="text-xs font-mono text-white/60 truncate max-w-[120px]" title={txn.transactionId}>
            {txn.transactionId?.slice(0, 16)}…
          </span>
        </div>
      </td>

      {/* Amount */}
      <td className="px-4 py-3">
        <span className="text-sm font-semibold text-white">
          ${txn.amount?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className="text-xs text-white/30 ml-1">{txn.currency}</span>
      </td>

      {/* Merchant */}
      <td className="px-4 py-3">
        <p className="text-sm text-white truncate max-w-[160px]">{txn.merchantName || '—'}</p>
        <p className="text-xs text-white/30 capitalize">{txn.merchantCategory || ''}</p>
      </td>

      {/* Risk Score */}
      <td className="px-4 py-3">
        <RiskBar score={txn.riskScore} />
      </td>

      {/* Risk Level */}
      <td className="px-4 py-3">
        {txn.riskLevel ? <Badge value={txn.riskLevel} type="risk" /> : <span className="text-white/30 text-xs">—</span>}
      </td>

      {/* Status */}
      <td className="px-4 py-3">
        <Badge value={txn.status} />
      </td>

      {/* Location */}
      <td className="px-4 py-3">
        <span className="text-xs text-white/50">
          {txn.location?.city && txn.location?.country
            ? `${txn.location.city}, ${txn.location.country}`
            : txn.location?.country || '—'}
        </span>
      </td>

      {/* Timestamp */}
      <td className="px-4 py-3 text-right">
        <span className="text-xs text-white/40" title={format(new Date(txn.createdAt || txn.timestamp), 'PPpp')}>
          {formatDistanceToNow(new Date(txn.createdAt || txn.timestamp), { addSuffix: true })}
        </span>
      </td>
    </tr>
  );
};

export default TransactionRow;
