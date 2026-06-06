import { useContext, useCallback } from 'react';
import { AuthContext } from '../App';
import { api } from '../services/api';
import { disconnectSocket } from '../services/socket';
import toast from 'react-hot-toast';

/**
 * Auth hook — reads from AuthContext and provides helper methods.
 *
 * @returns {{
 *   user: Object|null,
 *   token: string|null,
 *   loading: boolean,
 *   isAdmin: boolean,
 *   isAnalyst: boolean,
 *   login: (token: string, user: Object) => void,
 *   logout: () => Promise<void>,
 *   hasRole: (role: string) => boolean,
 * }}
 */
const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider (inside App)');
  }

  const { user, token, loading, login, logout: contextLogout } = context;

  const logout = useCallback(async () => {
    try {
      disconnectSocket();
      await contextLogout();
      toast.success('Logged out successfully');
    } catch {
      // Logout silently even if API fails
      toast.success('Logged out');
    }
  }, [contextLogout]);

  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  return {
    user,
    token,
    loading,
    isAdmin: user?.role === 'admin',
    isAnalyst: user?.role === 'analyst' || user?.role === 'admin',
    isViewer: user?.role === 'viewer',
    login,
    logout,
    hasRole,
  };
};

export default useAuth;
