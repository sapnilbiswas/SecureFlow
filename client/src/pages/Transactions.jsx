import React, { useState, useEffect, useCallback } from 'react';
import TransactionTable from '../components/transactions/TransactionTable';
import FraudScoreWidget from '../components/transactions/FraudScoreWidget';
import { api } from '../services/api';
import useSocket from '../hooks/useSocket';
import useFraudScore from '../hooks/useFraudScore';

const STATUSES   = ['', 'pending', 'approved', 'flagged', 'blocked'];
const RISK_LEVELS = ['', 'low', 'medium', 'high', 'critical'];

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination]     = useState(null);
  const [loading, setLoading]           = useState(true);
  const [selected, setSelected]         = useState(null);
  const [slideOver, setSlideOver]       = useState(false);
  const [page, setPage]                 = useState(1);

  const [filters, setFilters] = useState({
    status: '',
    riskLevel: '',
    merchant: '',
    startDate: '',
    endDate: '',
  });

  const { fraudAlerts } = useSocket();
  const { data: explanation, loading: explLoading, fetchExplanation } = useFraudScore();

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' };
      if (filters.status)    params.status    = filters.status;
      if (filters.riskLevel) params.riskLevel = filters.riskLevel;
      if (filters.merchant)  params.merchant  = filters.merchant;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate)   params.endDate   = filters.endDate;

      const res = await api.get('/transactions', { params });
      setTransactions(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('[Transactions] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Prepend new real-time transactions from socket alerts
  useEffect(() => {
    if (fraudAlerts.length > 0 && page === 1) {
      fetchTransactions();
    }
  }, [fraudAlerts]);

  const handleSelect = (txn) => {
    setSelected(txn);
    setSlideOver(true);
    if (txn.status === 'flagged' || txn.status === 'blocked') {
      fetchExplanation(txn._id);
    }
  };

  const handleFilterChange = (key, val) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ status: '', riskLevel: '', merchant: '', startDate: '', endDate: '' });
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Transactions</h2>
          <p className="text-sm text-white/40 mt-0.5">Live feed · click a row to inspect</p>
        </div>
        <button
          id="txn-refresh-btn"
          onClick={fetchTransactions}
          disabled={loading}
          className="btn-secondary"
        >
          <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-white/40 mb-1.5">Status</label>
            <select
              id="filter-status"
              className="select-field"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s} className="bg-surface-800">
                  {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All statuses'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-white/40 mb-1.5">Risk Level</label>
            <select
              id="filter-risk"
              className="select-field"
              value={filters.riskLevel}
              onChange={(e) => handleFilterChange('riskLevel', e.target.value)}
            >
              {RISK_LEVELS.map((r) => (
                <option key={r} value={r} className="bg-surface-800">
                  {r ? r.charAt(0).toUpperCase() + r.slice(1) : 'All levels'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-white/40 mb-1.5">Merchant</label>
            <input
              id="filter-merchant"
              type="text"
              className="input-field"
              placeholder="Search merchant..."
              value={filters.merchant}
              onChange={(e) => handleFilterChange('merchant', e.target.value)}
            />
          </div>

          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs text-white/40 mb-1.5">Start Date</label>
            <input
              id="filter-start-date"
              type="date"
              className="input-field"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs text-white/40 mb-1.5">End Date</label>
            <input
              id="filter-end-date"
              type="date"
              className="input-field"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>

          {hasActiveFilters && (
            <button
              id="filter-clear-btn"
              onClick={clearFilters}
              className="btn-secondary text-red-400 hover:text-red-300"
            >
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex gap-5">
        {/* Table */}
        <div className={`flex-1 min-w-0 transition-all duration-300 ${slideOver ? 'xl:w-2/3' : 'w-full'}`}>
          <TransactionTable
            transactions={transactions}
            loading={loading}
            selectedId={selected?._id}
            onSelect={handleSelect}
            pagination={pagination}
            onPageChange={setPage}
          />
        </div>

        {/* Slide-over detail panel */}
        {slideOver && selected && (
          <div className="hidden xl:block w-96 flex-shrink-0 animate-slide-in">
            <div className="glass-card p-5 sticky top-0">
              <div className="flex items-center justify-between mb-4">
                <h3 className="section-title">Transaction Detail</h3>
                <button
                  id="close-detail-panel"
                  onClick={() => setSlideOver(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <FraudScoreWidget
                transaction={selected}
                explanation={explanation?.explanation}
                loading={explLoading}
              />

              {/* Extra metadata */}
              <div className="mt-5 pt-5 border-t border-white/5 space-y-2 text-xs">
                {[
                  { label: 'User ID', value: selected.userId?._id || selected.userId },
                  { label: 'Device', value: selected.deviceFingerprint?.slice(0, 20) + '…' },
                  { label: 'IP Address', value: selected.location?.ipAddress },
                  { label: 'Currency', value: selected.currency },
                  { label: 'Processed', value: selected.processedAt ? new Date(selected.processedAt).toLocaleString() : '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-white/30">{label}</span>
                    <span className="text-white/70 font-mono truncate max-w-[180px]">{value || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile slide-over */}
      {slideOver && selected && (
        <div className="xl:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSlideOver(false)} />
          <div className="relative ml-auto w-full max-w-md bg-surface-800 border-l border-white/5 overflow-y-auto p-5 animate-slide-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Transaction Detail</h3>
              <button onClick={() => setSlideOver(false)} className="btn-secondary p-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <FraudScoreWidget
              transaction={selected}
              explanation={explanation?.explanation}
              loading={explLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
