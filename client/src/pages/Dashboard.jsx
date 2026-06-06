import React, { useEffect, useState } from 'react';
import StatsCards from '../components/dashboard/StatsCards';
import FraudTrendChart from '../components/dashboard/FraudTrendChart';
import RiskDistribution from '../components/dashboard/RiskDistribution';
import RecentAlerts from '../components/dashboard/RecentAlerts';
import SimulateTransactionModal from '../components/transactions/SimulateTransactionModal';
import { api } from '../services/api';

const Dashboard = () => {
  const [overview, setOverview]     = useState(null);
  const [trends, setTrends]         = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showSimulateModal, setShowSimulateModal] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [overviewRes, trendsRes, distRes, alertsRes] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/analytics/trends'),
        api.get('/analytics/risk-distribution'),
        api.get('/transactions?status=flagged&limit=5&sortBy=createdAt&sortOrder=desc'),
      ]);

      setOverview(overviewRes.data.data);
      setTrends(trendsRes.data.data);
      setDistribution(distRes.data.data);

      // Merge blocked too
      const blockedRes = await api.get('/transactions?status=blocked&limit=5&sortBy=createdAt&sortOrder=desc');
      const combined = [
        ...(alertsRes.data.data || []),
        ...(blockedRes.data.data || []),
      ]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
      setRecentAlerts(combined);
    } catch (err) {
      console.error('[Dashboard] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // Refresh every 60s
    const interval = setInterval(fetchAll, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Overview</h2>
          <p className="text-sm text-white/40 mt-0.5">
            Real-time fraud intelligence dashboard
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSimulateModal(true)}
            className="btn-primary"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Simulate TXN
          </button>
          <button
            id="dashboard-refresh-btn"
            onClick={fetchAll}
            className="btn-secondary"
            disabled={loading}
          >
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <StatsCards data={overview} loading={loading} />

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <FraudTrendChart data={trends} loading={loading} />
        </div>
        <RiskDistribution data={distribution} loading={loading} />
      </div>

      {/* Recent Alerts */}
      <RecentAlerts data={recentAlerts} loading={loading} />

      <SimulateTransactionModal 
        isOpen={showSimulateModal} 
        onClose={() => setShowSimulateModal(false)} 
      />
    </div>
  );
};

export default Dashboard;
