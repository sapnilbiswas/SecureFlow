import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import Spinner from '../shared/Spinner';

const COLORS = {
  low:      '#10b981',
  medium:   '#f59e0b',
  high:     '#f97316',
  critical: '#ef4444',
};

const LABELS = {
  low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical',
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const { name, value } = payload[0];
    return (
      <div className="glass-card px-4 py-3 text-sm">
        <p className="font-semibold capitalize" style={{ color: COLORS[name] }}>
          {LABELS[name] || name}
        </p>
        <p className="text-white/60">{value} transaction{value !== 1 ? 's' : ''}</p>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ data }) => (
  <div className="flex flex-col gap-2 mt-2">
    {data.map((entry) => (
      <div key={entry.riskLevel} className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[entry.riskLevel] }} />
          <span className="text-white/60 capitalize">{LABELS[entry.riskLevel] || entry.riskLevel}</span>
        </div>
        <span className="text-white font-medium tabular-nums">{entry.count}</span>
      </div>
    ))}
  </div>
);

const RiskDistribution = ({ data, loading }) => {
  const chartData = (data || []).map((d) => ({
    name: d.riskLevel,
    value: d.count,
  }));

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="glass-card p-6">
      <div className="mb-5">
        <h3 className="section-title">Risk Distribution</h3>
        <p className="text-xs text-white/40 mt-0.5">Transactions by risk level</p>
      </div>

      {loading ? (
        <div className="h-52 flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-white/30 text-sm">
          No data available
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="relative w-full h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name] || '#6b7280'} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="text-2xl font-bold text-white">{total}</p>
              <p className="text-xs text-white/40">Total</p>
            </div>
          </div>
          <CustomLegend data={data || []} />
        </div>
      )}
    </div>
  );
};

export default RiskDistribution;
