import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuthContext } from '../../App';
import Spinner from '../shared/Spinner';
import { biometrics } from '../../utils/biometricsTracker';

const SCENARIOS = [
  { id: 'normal', label: 'Normal Transaction', desc: 'Typical purchase behavior' },
  { id: 'bot_attack', label: 'Bot Attack', desc: 'Inhumanly fast, 0 mouse movement' },
  { id: 'ato', label: 'Account Takeover', desc: 'New device, strange location' },
  { id: 'graph_collision', label: 'Graph Collision', desc: 'Shared IP across accounts' }
];

const SimulateTransactionModal = ({ isOpen, onClose }) => {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(false);
  const [scenario, setScenario] = useState('normal');
  const [amount, setAmount] = useState('50.00');

  useEffect(() => {
    if (isOpen) {
      biometrics.start();
    } else {
      biometrics.stop();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const bioMetricsData = biometrics.getMetrics();
      
      const payload = {
        transactionId: `TXN-SIM-${Date.now()}`,
        userId: user?._id,
        amount: parseFloat(amount),
        currency: 'USD',
        merchantName: 'Simulated Merchant',
        merchantCategory: 'retail',
        deviceFingerprint: `fp_user_${user?._id.slice(0,6)}`,
        location: {
          country: 'US',
          city: 'New York',
          ipAddress: '192.168.1.1'
        },
        biometrics: bioMetricsData
      };

      // Apply Scenario Overrides
      if (scenario === 'bot_attack') {
        payload.biometrics = {
          botProbability: 0.99,
          timeToSubmit: 150,
          mouseVelocityVariance: 0,
          backspaceCount: 0
        };
      } else if (scenario === 'ato') {
        payload.deviceFingerprint = `fp_hacker_${Date.now()}`;
        payload.location.country = 'RU';
        payload.location.city = 'Moscow';
      } else if (scenario === 'graph_collision') {
        payload.location.ipAddress = '10.0.0.99'; // Simulated shared IP
      }

      await api.post('/transactions', payload);
      
      onClose();
    } catch (err) {
      console.error('Simulation failed:', err);
      alert('Simulation failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface-800 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-white/5 relative">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">Simulate Transaction</h3>
          <button onClick={onClose} className="text-white/40 hover:text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Scenario</label>
            <div className="space-y-2">
              {SCENARIOS.map(s => (
                <label key={s.id} className={`flex items-start p-3 rounded-xl border cursor-pointer transition-colors ${scenario === s.id ? 'border-brand-500 bg-brand-500/10' : 'border-white/5 bg-surface-900 hover:bg-surface-700'}`}>
                  <input
                    type="radio"
                    name="scenario"
                    value={s.id}
                    checked={scenario === s.id}
                    onChange={(e) => setScenario(e.target.value)}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <div className="text-sm font-medium text-white">{s.label}</div>
                    <div className="text-xs text-white/40">{s.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-white/60 mb-1.5">Amount (USD)</label>
            <input
              type="number"
              className="input-field"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0.01"
              step="0.01"
              required
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center"
            >
              {loading ? <Spinner size="sm" /> : 'Run Simulation'}
            </button>
          </div>
          
          <p className="text-xs text-center text-white/40 mt-3">
            Mouse movements and typing speed are currently being tracked to calculate biometrics!
          </p>
        </form>
      </div>
    </div>
  );
};

export default SimulateTransactionModal;
