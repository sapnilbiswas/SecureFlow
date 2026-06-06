import { useState, useCallback, useRef } from 'react';
import { api } from '../services/api';

const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Hook to fetch and cache Gemini fraud score explanations for a transaction.
 *
 * @param {string} transactionId - The transaction _id or transactionId string
 * @returns {{
 *   data: Object|null,
 *   loading: boolean,
 *   error: string|null,
 *   fetchExplanation: (id: string) => Promise<void>,
 *   clearCache: () => void,
 * }}
 */
const useFraudScore = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetchExplanation = useCallback(async (txnId) => {
    if (!txnId) return;

    // Check cache
    const cached = cache.get(txnId);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      setData(cached.data);
      setError(null);
      return;
    }

    // Cancel previous request
    if (abortRef.current) {
      abortRef.current.abort();
    }
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const res = await api.get(`/ai/explain/${txnId}`, {
        signal: abortRef.current.signal,
      });
      const result = res.data.data;

      // Cache result
      cache.set(txnId, { data: result, ts: Date.now() });
      setData(result);
    } catch (err) {
      if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
        setError(err.response?.data?.message || 'Failed to load explanation');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const clearCache = useCallback(() => {
    cache.clear();
    setData(null);
    setError(null);
  }, []);

  return { data, loading, error, fetchExplanation, clearCache };
};

export default useFraudScore;
