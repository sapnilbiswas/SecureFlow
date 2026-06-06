import React from 'react';
import TransactionRow from './TransactionRow';
import Spinner from '../shared/Spinner';

const COLUMNS = [
  { key: 'transactionId', label: 'Transaction ID' },
  { key: 'amount',        label: 'Amount' },
  { key: 'merchant',      label: 'Merchant' },
  { key: 'riskScore',     label: 'Risk Score' },
  { key: 'riskLevel',     label: 'Risk Level' },
  { key: 'status',        label: 'Status' },
  { key: 'location',      label: 'Location' },
  { key: 'timestamp',     label: 'Time', align: 'right' },
];

/**
 * TransactionTable — paginated, sortable table.
 *
 * @param {Object} props
 * @param {Object[]} props.transactions
 * @param {boolean} props.loading
 * @param {string|null} props.selectedId
 * @param {(txn: Object) => void} props.onSelect
 * @param {Object} props.pagination
 * @param {(page: number) => void} props.onPageChange
 */
const TransactionTable = ({
  transactions,
  loading,
  selectedId,
  onSelect,
  pagination,
  onPageChange,
}) => {
  return (
    <div className="glass-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 bg-surface-700/30">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider
                               whitespace-nowrap ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-16 text-center">
                  <Spinner size="lg" className="mx-auto" />
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-16 text-center">
                  <p className="text-white/30 text-sm">No transactions found</p>
                  <p className="text-white/20 text-xs mt-1">Try adjusting your filters</p>
                </td>
              </tr>
            ) : (
              transactions.map((txn) => (
                <TransactionRow
                  key={txn._id}
                  transaction={txn}
                  isSelected={selectedId === txn._id}
                  onClick={() => onSelect(txn)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
          <p className="text-xs text-white/30">
            {((pagination.page - 1) * pagination.limit) + 1}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </p>
          <div className="flex items-center gap-1">
            <button
              id="txn-prev-page"
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={!pagination.hasPrevPage || loading}
              className="px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-white
                         hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              ← Prev
            </button>
            <span className="px-3 py-1.5 text-xs text-white/40 tabular-nums">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              id="txn-next-page"
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={!pagination.hasNextPage || loading}
              className="px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-white
                         hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionTable;
