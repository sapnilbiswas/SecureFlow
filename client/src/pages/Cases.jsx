import React, { useState, useEffect, useCallback } from 'react';
import CaseList from '../components/cases/CaseList';
import CaseDetail from '../components/cases/CaseDetail';
import { api } from '../services/api';

const STATUSES = ['', 'open', 'investigating', 'escalated', 'resolved', 'closed'];
const PRIORITIES = ['', 'critical', 'high', 'medium', 'low'];

const Cases = () => {
  const [cases, setCases]       = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage]         = useState(1);
  const [filters, setFilters]   = useState({ status: '', priority: '' });

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (filters.status)   params.status   = filters.status;
      if (filters.priority) params.priority = filters.priority;

      const res = await api.get('/cases', { params });
      setCases(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('[Cases] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { fetchCases(); }, [fetchCases]);

  const handleSelect = async (c) => {
    try {
      const res = await api.get(`/cases/${c._id}`);
      setSelected(res.data.data);
      setModalOpen(true);
    } catch (err) {
      console.error('[Cases] Get case error:', err);
    }
  };

  const handleUpdate = (updated) => {
    setSelected(updated);
    setCases((prev) => prev.map((c) => (c._id === updated._id ? { ...c, ...updated } : c)));
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Fraud Cases</h2>
          <p className="text-sm text-white/40 mt-0.5">Review, assign, and resolve fraud cases</p>
        </div>
        <button
          id="cases-refresh-btn"
          onClick={fetchCases}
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
      <div className="glass-card p-4 flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs text-white/40 mb-1.5">Status</label>
          <select
            id="cases-filter-status"
            className="select-field"
            value={filters.status}
            onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value })); setPage(1); }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s} className="bg-surface-800">
                {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All statuses'}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs text-white/40 mb-1.5">Priority</label>
          <select
            id="cases-filter-priority"
            className="select-field"
            value={filters.priority}
            onChange={(e) => { setFilters((f) => ({ ...f, priority: e.target.value })); setPage(1); }}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p} className="bg-surface-800">
                {p ? p.charAt(0).toUpperCase() + p.slice(1) : 'All priorities'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Cases', value: pagination?.total ?? '—', color: 'text-white' },
          { label: 'Open', value: cases.filter((c) => c.status === 'open').length, color: 'text-blue-400' },
          { label: 'Critical', value: cases.filter((c) => c.priority === 'critical').length, color: 'text-red-400' },
          { label: 'Resolved', value: cases.filter((c) => c.status === 'resolved').length, color: 'text-emerald-400' },
        ].map((s) => (
          <div key={s.label} className="glass-card p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-white/40 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Cases list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <CaseList
          cases={cases}
          selectedId={selected?._id}
          onSelect={handleSelect}
          pagination={pagination}
          onPageChange={setPage}
        />
      )}

      {/* Detail modal */}
      <CaseDetail
        caseDoc={selected}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onUpdate={handleUpdate}
      />
    </div>
  );
};

export default Cases;
