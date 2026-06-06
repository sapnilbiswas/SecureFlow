import React from 'react';
import {
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Area, AreaChart,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import Spinner from '../shared/Spinner';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 text-sm">
        <p className="text-white/60 mb-1">{label}</p>
        <p className="text-brand-400 font-semibold">
          {payload[0].value} fraud event{payload[0].value !== 1 ? 's' : ''}
        </p>
        {payload[1] && (
          <p className="text-orange-400 text-xs mt-0.5">
            Avg risk: {payload[1].value}
          </p>
        )}
      </div>
    );
  }
  return null;
};

const FraudTrendChart = ({ data, loading }) => {
  const formatted = (data || []).map((d) => ({
    ...d,
    dateLabel: (() => {
      try { return format(parseISO(d.date), 'MMM d'); } catch { return d.date; }
    })(),
  }));

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="section-title">Fraud Trend</h3>
          <p className="text-xs text-white/40 mt-0.5">Daily flagged + blocked — last 30 days</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-white/50">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-brand-400 rounded inline-block" />
            Events
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-orange-400 rounded inline-block" />
            Avg Risk
          </span>
        </div>
      </div>

      {loading ? (
        <div className="h-56 flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : formatted.length === 0 ? (
        <div className="h-56 flex items-center justify-center text-white/30 text-sm">
          No fraud events in the last 30 days
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={formatted} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="fraudGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b57f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b57f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="count"
              name="Fraud Events"
              stroke="#3b57f1"
              strokeWidth={2}
              fill="url(#fraudGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#3b57f1', stroke: '#fff', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="avgRiskScore"
              name="Avg Risk"
              stroke="#f97316"
              strokeWidth={1.5}
              fill="url(#riskGradient)"
              dot={false}
              strokeDasharray="4 2"
              activeDot={{ r: 3, fill: '#f97316' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default FraudTrendChart;
