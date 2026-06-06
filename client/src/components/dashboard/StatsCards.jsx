import React from 'react';
import Spinner from '../shared/Spinner';

const StatCard = ({ id, icon, label, value, sub, trend, color = 'brand' }) => {
  const colorMap = {
    brand:    { icon: 'bg-brand-600/20 text-brand-400', border: 'hover:border-brand-500/20' },
    green:    { icon: 'bg-emerald-500/20 text-emerald-400', border: 'hover:border-emerald-500/20' },
    orange:   { icon: 'bg-orange-500/20 text-orange-400', border: 'hover:border-orange-500/20' },
    red:      { icon: 'bg-red-500/20 text-red-400', border: 'hover:border-red-500/20' },
  };
  const c = colorMap[color] || colorMap.brand;

  return (
    <div id={id} className={`stat-card ${c.border} group transition-all duration-300`}>
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl ${c.icon} flex items-center justify-center flex-shrink-0`}>
          {icon}
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            trend >= 0
              ? 'bg-red-500/10 text-red-400'
              : 'bg-emerald-500/10 text-emerald-400'
          }`}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-3xl font-bold text-white tabular-nums">
          {value ?? <Spinner size="sm" />}
        </p>
        <p className="text-sm text-white/50 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-white/30 mt-1">{sub}</p>}
      </div>
    </div>
  );
};

const StatsCards = ({ data, loading }) => {
  const stats = [
    {
      id: 'stat-total-transactions',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      label: 'Total Transactions',
      value: loading ? null : data?.totalTransactions?.toLocaleString(),
      sub: 'All time',
      color: 'brand',
    },
    {
      id: 'stat-flagged-today',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      label: 'Flagged Today',
      value: loading ? null : data?.flaggedToday?.toLocaleString(),
      sub: 'Requires review',
      color: 'orange',
    },
    {
      id: 'stat-blocked',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
            d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
        </svg>
      ),
      label: 'Blocked Transactions',
      value: loading ? null : data?.blockedTotal?.toLocaleString(),
      sub: 'Auto-blocked',
      color: 'red',
    },
    {
      id: 'stat-avg-risk',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      label: 'Avg Risk Score',
      value: loading ? null : `${data?.avgRiskScore ?? 0}/100`,
      sub: 'Across all transactions',
      color: data?.avgRiskScore > 60 ? 'red' : data?.avgRiskScore > 30 ? 'orange' : 'green',
    },
    {
      id: 'stat-open-cases',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
      ),
      label: 'Open Cases',
      value: loading ? null : data?.openCases?.toLocaleString(),
      sub: 'Awaiting review',
      color: 'orange',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {stats.map((stat) => (
        <StatCard key={stat.id} {...stat} />
      ))}
    </div>
  );
};

export default StatsCards;
