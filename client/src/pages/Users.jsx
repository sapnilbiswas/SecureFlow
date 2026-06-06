import React, { useState, useEffect, useCallback } from 'react';
import Badge from '../components/shared/Badge';
import Modal from '../components/shared/Modal';
import Spinner from '../components/shared/Spinner';
import { api } from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const ROLES = ['admin', 'analyst', 'viewer'];

const UserFormModal = ({ isOpen, onClose, onSaved, editUser }) => {
  const [form, setForm] = useState({
    email: '', password: '', fullName: '', role: 'viewer',
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState('');

  useEffect(() => {
    if (editUser) {
      setForm({ email: editUser.email, fullName: editUser.fullName, role: editUser.role, password: '' });
    } else {
      setForm({ email: '', password: '', fullName: '', role: 'viewer' });
    }
    setErrors('');
  }, [editUser, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors('');
    try {
      const body = { ...form };
      if (editUser && !body.password) delete body.password;

      let res;
      if (editUser) {
        res = await api.patch(`/users/${editUser._id}`, body);
        toast.success('User updated');
      } else {
        res = await api.post('/users', body);
        toast.success('User created');
      }
      onSaved(res.data.data);
      onClose();
    } catch (err) {
      setErrors(err.response?.data?.error || err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editUser ? 'Edit User' : 'Create User'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {errors}
          </div>
        )}

        <div>
          <label className="block text-xs text-white/40 mb-1.5">Full Name</label>
          <input id="user-form-name" type="text" className="input-field" required
            value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
        </div>

        <div>
          <label className="block text-xs text-white/40 mb-1.5">Email</label>
          <input id="user-form-email" type="email" className="input-field" required
            disabled={!!editUser}
            value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        </div>

        <div>
          <label className="block text-xs text-white/40 mb-1.5">
            Password {editUser ? '(leave blank to keep unchanged)' : ''}
          </label>
          <input id="user-form-password" type="password" className="input-field"
            required={!editUser}
            placeholder={editUser ? '••••••••' : 'Min 8 chars, A-Z, a-z, 0-9, special'}
            value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
        </div>

        <div>
          <label className="block text-xs text-white/40 mb-1.5">Role</label>
          <select id="user-form-role" className="select-field"
            value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
            {ROLES.map((r) => (
              <option key={r} value={r} className="bg-surface-800 capitalize">{r}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" id="user-form-submit" disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <Spinner size="sm" /> : null}
            {editUser ? 'Update User' : 'Create User'}
          </button>
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        </div>
      </form>
    </Modal>
  );
};

const Users = () => {
  const [users, setUsers]       = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [page, setPage]         = useState(1);
  const [search, setSearch]     = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      const res = await api.get('/users', { params });
      setUsers(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('[Users] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleDeactivate = async (user) => {
    if (!window.confirm(`Deactivate ${user.fullName || user.email}?`)) return;
    try {
      const res = await api.delete(`/users/${user._id}`);
      setUsers((prev) => prev.map((u) => (u._id === user._id ? res.data.data : u)));
      toast.success('User deactivated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deactivate');
    }
  };

  const handleSaved = (savedUser) => {
    setUsers((prev) => {
      const idx = prev.findIndex((u) => u._id === savedUser._id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = savedUser;
        return updated;
      }
      return [savedUser, ...prev];
    });
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">User Management</h2>
          <p className="text-sm text-white/40 mt-0.5">Manage analyst and viewer accounts</p>
        </div>
        <button
          id="create-user-btn"
          onClick={() => { setEditUser(null); setModalOpen(true); }}
          className="btn-primary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create User
        </button>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <input
          id="users-search"
          type="text"
          className="input-field max-w-sm"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 bg-surface-700/30">
              {['Full Name', 'Email', 'Role', 'Status', 'Last Login', 'Actions'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-16 text-center">
                  <Spinner size="lg" className="mx-auto" />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-white/30 text-sm">
                  No users found
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user._id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand-700 flex items-center justify-center
                                      text-brand-300 text-sm font-bold flex-shrink-0">
                        {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <span className="text-sm font-medium text-white">{user.fullName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-white/60 font-mono">{user.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge value={user.role} type="role" />
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      user.isActive ? 'text-emerald-400' : 'text-gray-500'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-white/40">
                      {user.lastLogin
                        ? formatDistanceToNow(new Date(user.lastLogin), { addSuffix: true })
                        : 'Never'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        id={`edit-user-${user._id}`}
                        onClick={() => { setEditUser(user); setModalOpen(true); }}
                        className="text-xs btn-secondary py-1 px-2.5"
                      >
                        Edit
                      </button>
                      {user.isActive && (
                        <button
                          id={`deactivate-user-${user._id}`}
                          onClick={() => handleDeactivate(user)}
                          className="text-xs btn-danger py-1 px-2.5"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
            <p className="text-xs text-white/30">
              {pagination.total} total users
            </p>
            <div className="flex gap-1">
              <button onClick={() => setPage(page - 1)} disabled={!pagination.hasPrevPage}
                className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-30">← Prev</button>
              <button onClick={() => setPage(page + 1)} disabled={!pagination.hasNextPage}
                className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-30">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <UserFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        editUser={editUser}
      />
    </div>
  );
};

export default Users;
