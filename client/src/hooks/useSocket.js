import { useEffect, useRef, useState, useCallback } from 'react';
import { getSocket } from '../services/socket';
import toast from 'react-hot-toast';

/**
 * Hook for Socket.IO connection and fraud alert listeners.
 * Automatically joins fraud-alerts and dashboard rooms.
 *
 * @returns {{
 *   isConnected: boolean,
 *   fraudAlerts: Array,
 *   clearAlerts: () => void,
 * }}
 */
const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    // ── Connection events ─────────────────
    const onConnect = () => {
      setIsConnected(true);
      socket.emit('join:room', 'fraud-alerts');
      socket.emit('join:room', 'dashboard');
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    // ── Fraud alert handler ───────────────
    const onFraudAlert = (payload) => {
      setFraudAlerts((prev) => [payload, ...prev].slice(0, 50)); // keep last 50

      // Show toast notification
      const level = payload.riskLevel;
      const message = `${level === 'critical' ? '🚨' : '⚠️'} Risk ${payload.riskScore}/100 — ${
        payload.merchantName || payload.transactionId
      }`;

      if (level === 'critical') {
        toast.error(message, { duration: 6000 });
      } else {
        toast(message, {
          icon: '⚠️',
          style: { background: '#1a2547', border: '1px solid rgba(249,115,22,0.3)', color: '#fff' },
          duration: 5000,
        });
      }
    };

    // ── Register listeners ────────────────
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('fraud:alert', onFraudAlert);

    // Set initial state if already connected
    if (socket.connected) {
      setIsConnected(true);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('fraud:alert', onFraudAlert);
    };
  }, []);

  const clearAlerts = useCallback(() => {
    setFraudAlerts([]);
  }, []);

  return { isConnected, fraudAlerts, clearAlerts };
};

export default useSocket;
