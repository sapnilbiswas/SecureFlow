import React, { useState } from 'react';
import Modal from '../shared/Modal';
import Badge from '../shared/Badge';
import CaseTimeline from './CaseTimeline';
import Spinner from '../shared/Spinner';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

const STATUSES = ['open', 'investigating', 'escalated', 'resolved', 'closed'];

/**
 * CaseDetail — full case modal with timeline, status controls, and note adding.
 *
 * @param {Object} props
 * @param {Object} props.caseDoc
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {(updated: Object) => void} props.onUpdate
 */
const CaseDetail = ({ caseDoc, isOpen, onClose, onUpdate }) => {
  const [updating, setUpdating]   = useState(false);
  const [generating, setGenerating] = useState(false);
  const [note, setNote]           = useState('');
  const [newStatus, setNewStatus] = useState('');

  if (!caseDoc) return null;

  const handleAddNote = async () => {
    if (!note.trim()) return;
    setUpdating(true);
    try {
      const res = await api.patch(`/cases/${caseDoc._id}`, {
        timelineNote: note.trim(),
      });
      onUpdate(res.data.data);
      setNote('');
      toast.success('Note added to timeline');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add note');
    } finally {
      setUpdating(false);
    }
  };

  const handleGenerateSummary = async () => {
    setGenerating(true);
    try {
      const res = await api.get(`/cases/${caseDoc._id}/summary`);
      // Re-fetch the case to get the new timeline item
      const updatedRes = await api.get(`/cases/${caseDoc._id}`);
      onUpdate(updatedRes.data.data);
      toast.success('AI Summary Generated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate AI summary');
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (status) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/cases/${caseDoc._id}`, { status });
      onUpdate(res.data.data);
      setNewStatus('');
      toast.success(`Case status updated to "${status}"`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Case: ${caseDoc.caseNumber}`} size="xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Info + Actions */}
        <div className="space-y-5">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <Badge value={caseDoc.status} />
            <Badge value={caseDoc.priority} type="risk" />
          </div>

          {/* Title + Description */}
          <div>
            <h3 className="text-base font-semibold text-white mb-1">{caseDoc.title}</h3>
            {caseDoc.description && (
              <p className="text-sm text-white/60">{caseDoc.description}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { label: 'Case #', value: caseDoc.caseNumber },
              { label: 'Assigned To', value: caseDoc.assignedTo?.fullName || '—' },
              { label: 'Created By', value: caseDoc.createdBy?.fullName || '—' },
              { label: 'Transaction', value: caseDoc.transactionId?.transactionId || '—' },
              { label: 'Risk Score', value: caseDoc.transactionId?.riskScore ?? '—' },
              { label: 'Amount', value: caseDoc.transactionId?.amount ? `$${caseDoc.transactionId.amount.toLocaleString()}` : '—' },
            ].map(({ label, value }) => (
              <div key={label} className="p-2.5 rounded-xl bg-surface-700/50 border border-white/5">
                <p className="text-white/30 mb-0.5">{label}</p>
                <p className="text-white font-medium truncate">{value}</p>
              </div>
            ))}
          </div>

          {/* AI Case Summarization */}
          <div className="p-4 rounded-xl bg-brand-600/10 border border-brand-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-brand-400 uppercase tracking-wider">AI Investigation</p>
                <p className="text-xs text-white/50 mt-0.5">Generate a concise AI summary of this case.</p>
              </div>
              <button
                id="case-generate-summary-btn"
                onClick={handleGenerateSummary}
                disabled={generating || updating}
                className="btn-primary text-xs py-1.5 px-3"
              >
                {generating ? <Spinner size="xs" /> : 'Generate Summary'}
              </button>
            </div>
          </div>

          {/* Status Change */}
          <div className="p-4 rounded-xl bg-surface-700/40 border border-white/5 space-y-3">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">
              Change Status
            </p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  id={`case-status-${s}`}
                  onClick={() => handleStatusChange(s)}
                  disabled={updating || s === caseDoc.status}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize
                    ${s === caseDoc.status
                      ? 'bg-brand-600/30 text-brand-400 border border-brand-500/30 cursor-default'
                      : 'bg-surface-600 text-white/60 hover:text-white hover:bg-surface-500 border border-white/5'
                    } disabled:opacity-50`}
                >
                  {updating && s === newStatus ? <Spinner size="xs" /> : s}
                </button>
              ))}
            </div>
          </div>

          {/* Add Note */}
          <div className="space-y-2">
            <label className="text-xs text-white/40 font-medium uppercase tracking-wider">
              Add Note to Timeline
            </label>
            <textarea
              id="case-note-input"
              rows={3}
              className="input-field resize-none"
              placeholder="Enter investigation note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              id="case-add-note-btn"
              onClick={handleAddNote}
              disabled={!note.trim() || updating}
              className="btn-primary"
            >
              {updating ? <Spinner size="sm" /> : null}
              Add Note
            </button>
          </div>
        </div>

        {/* Right: Timeline */}
        <div>
          <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-4">
            Case Timeline ({caseDoc.timeline?.length || 0} events)
          </p>
          <CaseTimeline timeline={caseDoc.timeline} />
        </div>
      </div>
    </Modal>
  );
};

export default CaseDetail;
