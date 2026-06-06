import React, { useEffect, useRef } from 'react';
import Spinner from '../shared/Spinner';

/**
 * Animated circular SVG score ring.
 * @param {Object} props
 * @param {number} props.score - 0–100
 * @param {number} [props.size=100]
 */
const ScoreRing = ({ score, size = 100 }) => {
  const radius = 40;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (score / 100) * circ;

  const color =
    score >= 86 ? '#ef4444' :
    score >= 61 ? '#f97316' :
    score >= 31 ? '#f59e0b' :
    '#10b981';

  const ringRef = useRef(null);

  useEffect(() => {
    if (ringRef.current) {
      ringRef.current.style.setProperty('--target-offset', offset);
      ringRef.current.style.strokeDashoffset = circ; // start full
      // Animate
      requestAnimationFrame(() => {
        if (ringRef.current) {
          ringRef.current.style.transition = 'stroke-dashoffset 1.4s ease-out';
          ringRef.current.style.strokeDashoffset = offset;
        }
      });
    }
  }, [score, offset, circ]);

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="transform -rotate-90">
      {/* Background track */}
      <circle
        cx="50" cy="50" r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.05)"
        strokeWidth="8"
      />
      {/* Score arc */}
      <circle
        ref={ringRef}
        cx="50" cy="50" r={radius}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ}
        style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
      />
    </svg>
  );
};

/**
 * FraudScoreWidget — shows score ring, Gemini explanation, flags, and reasoning.
 * @param {Object} props
 * @param {Object} props.transaction - Full transaction document
 * @param {Object} [props.explanation] - Gemini anomaly explanation (from useFraudScore)
 * @param {boolean} [props.loading]
 */
const FraudScoreWidget = ({ transaction, explanation, loading }) => {
  const score = transaction?.riskScore ?? 0;
  const level = transaction?.riskLevel || 'low';

  const levelLabel = {
    low: { label: 'Low Risk', color: 'text-emerald-400' },
    medium: { label: 'Medium Risk', color: 'text-amber-400' },
    high: { label: 'High Risk', color: 'text-orange-400' },
    critical: { label: 'Critical Risk', color: 'text-red-400' },
  }[level] || { label: level, color: 'text-white' };

  return (
    <div className="space-y-5">
      {/* Score ring + score */}
      <div className="flex items-center gap-6 p-5 rounded-xl bg-surface-700/50 border border-white/5">
        <div className="relative flex-shrink-0">
          <ScoreRing score={score} size={90} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-white tabular-nums">{score}</span>
            <span className="text-[10px] text-white/40">/100</span>
          </div>
        </div>
        <div>
          <p className={`text-lg font-bold ${levelLabel.color}`}>{levelLabel.label}</p>
          <p className="text-sm text-white/50 mt-1">
            {transaction?.status === 'blocked' ? '🚫 Blocked' :
             transaction?.status === 'flagged' ? '⚠️ Flagged for review' :
             transaction?.status === 'approved' ? '✅ Approved' : '⏳ Pending'}
          </p>
          <p className="text-xs text-white/30 mt-2 font-mono">{transaction?.transactionId}</p>
        </div>
      </div>

      {/* Gemini Explanation */}
      {transaction?.geminiExplanation && (
        <div className="p-4 rounded-xl bg-brand-600/10 border border-brand-500/20">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 rounded-md bg-brand-600 flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-brand-400 uppercase tracking-wider">Gemini Analysis</span>
          </div>
          <p className="text-sm text-white/80 leading-relaxed">{transaction.geminiExplanation}</p>
        </div>
      )}

      {/* Deep anomaly explanation */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-white/40">
          <Spinner size="sm" />
          Loading deep anomaly analysis...
        </div>
      )}

      {explanation && (
        <div className="p-4 rounded-xl bg-purple-600/10 border border-purple-500/20">
          <p className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-2">
            Anomaly Analysis
          </p>
          <p className="text-sm text-white/80 mb-3">{explanation.summary}</p>
          {explanation.anomalies?.length > 0 && (
            <ul className="space-y-1.5">
              {explanation.anomalies.map((a, i) => (
                <li key={i} className="text-xs text-white/60 flex items-start gap-2">
                  <span className="text-purple-400 mt-0.5">•</span>
                  {a}
                </li>
              ))}
            </ul>
          )}
          {explanation.recommendation && (
            <div className="mt-3 pt-3 border-t border-white/5">
              <p className="text-xs text-white/40 mb-1">Recommendation</p>
              <p className="text-xs text-white/70 font-medium">{explanation.recommendation}</p>
            </div>
          )}
        </div>
      )}

      {/* Flags */}
      {transaction?.flags?.length > 0 && (
        <div>
          <p className="text-xs text-white/40 uppercase tracking-wider mb-2">Triggered Flags</p>
          <div className="flex flex-wrap gap-2">
            {transaction.flags.map((flag) => (
              <span
                key={flag}
                className="px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-500/20
                           text-orange-400 text-xs font-mono"
              >
                {flag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Reasoning bullets */}
      {transaction?.geminiReasoning?.length > 0 && (
        <div>
          <p className="text-xs text-white/40 uppercase tracking-wider mb-2">Explainable AI (XAI) Reasons</p>
          <ul className="space-y-1.5">
            {transaction.geminiReasoning.map((r, i) => (
              <li key={i} className="text-xs text-white/60 flex items-start gap-2">
                <span className="text-brand-400 mt-0.5 flex-shrink-0">→</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default FraudScoreWidget;
