// src/components/admin/GymPageNotices.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, AlertTriangle, AlertCircle, Info, Send, Trash2, Edit,
  RefreshCw, Loader2, CheckCircle2, PauseCircle, PlayCircle,
  MessageSquare, BarChart3, X, ShieldAlert, Search
} from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { formatDateTime } from '../../services/adminHelpers';
import { SearchableGymInput } from './WhatsAppAccountsManager';

export const TARGET_PAGE_OPTIONS = [
  { value: 'whatsapp-notifications', label: 'WhatsApp Notifications' },
  { value: 'whatsapp-logs', label: 'WhatsApp Logs' },
  { value: 'whatsapp-chat', label: 'WhatsApp Chat' },
  { value: 'dashboard', label: 'Dashboard (Home)' },
  { value: 'members', label: 'Members' },
  { value: 'balance', label: 'Balance' },
  { value: 'payments', label: 'Payments' },
  { value: 'leads', label: 'Leads' },
  { value: 'follow-ups', label: 'Follow-Ups' },
  { value: 'membership-plans', label: 'Membership Plans' },
  { value: 'pt', label: 'Personal Training (PT)' },
  { value: 'staff', label: 'Staff' },
  { value: 'expenses', label: 'Expenses' },
  { value: 'devices', label: 'Biometric Devices' },
  { value: 'billing', label: 'Billing & Plan' },
  { value: 'all', label: 'All Pages (Global Banner)' },
];

const SEVERITY_OPTIONS = [
  { value: 'warning', label: 'Warning (Amber)' },
  { value: 'critical', label: 'Critical Alert (Red)' },
  { value: 'info', label: 'Information (Blue)' },
];

const PAGE_LABELS = TARGET_PAGE_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt.label;
  return acc;
}, {});

const INITIAL_FORM = {
  gym_id: '',
  target_page: 'whatsapp-notifications',
  severity: 'critical',
  title: '',
  message: '',
  sent_count: '',
  delivered_count: '',
  spam_count: '',
  is_dismissible: false,
  is_active: true,
};

const toOptionalInt = (val) => {
  if (val === '' || val === null || val === undefined) return null;
  const parsed = parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const GymPageNotices = ({ gyms: propGyms = [] }) => {
  const [gyms, setGyms] = useState(propGyms);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingWaStats, setLoadingWaStats] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filterSearch, setFilterSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'active' | 'paused'

  useEffect(() => {
    if (propGyms && propGyms.length > 0) {
      setGyms(propGyms);
    }
  }, [propGyms]);

  const fetchGymsIfNeeded = useCallback(async () => {
    if (propGyms && propGyms.length > 0) return;
    try {
      const res = await api.get('/admin/gyms?limit=1000');
      const list = Array.isArray(res.data) ? res.data : (res.data?.gyms || []);
      setGyms(list);
    } catch (err) {
      console.error('Failed to load gyms for notices:', err);
    }
  }, [propGyms]);

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/page-notices');
      setNotices(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching page notices:', err);
      toast.error(err.response?.data?.detail || 'Failed to load gym page notices');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGymsIfNeeded();
    fetchNotices();
  }, [fetchGymsIfNeeded, fetchNotices]);

  const handleLoadWhatsAppStats = async () => {
    if (!form.gym_id) {
      toast.error('Please select a gym first');
      return;
    }
    setLoadingWaStats(true);
    try {
      const res = await api.get(`/admin/gyms/${form.gym_id}/whatsapp-summary`);
      setForm((prev) => ({
        ...prev,
        sent_count: String(res.data?.sent_count ?? 0),
        delivered_count: String(res.data?.delivered_count ?? 0),
      }));
      toast.success(`Loaded WhatsApp stats for ${res.data?.gym_name || 'selected gym'}`);
    } catch (err) {
      console.error('Failed to load WhatsApp stats:', err);
      toast.error(err.response?.data?.detail || 'Could not fetch WhatsApp stats');
    } finally {
      setLoadingWaStats(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.gym_id) {
      toast.error('Please select a gym');
      return;
    }
    if (!form.message.trim()) {
      toast.error('Please enter a notification message');
      return;
    }

    const payload = {
      gym_id: Number(form.gym_id),
      target_page: form.target_page,
      severity: form.severity,
      title: form.title.trim() || null,
      message: form.message.trim(),
      sent_count: toOptionalInt(form.sent_count),
      delivered_count: toOptionalInt(form.delivered_count),
      spam_count: toOptionalInt(form.spam_count),
      is_dismissible: Boolean(form.is_dismissible),
      is_active: Boolean(form.is_active),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/admin/page-notices/${editingId}`, payload);
        toast.success('Page notice updated');
      } else {
        await api.post('/admin/page-notices', payload);
        toast.success('Page notice sent to gym');
      }
      resetForm();
      await fetchNotices();
    } catch (err) {
      console.error('Error saving page notice:', err);
      toast.error(err.response?.data?.detail || 'Failed to save notice');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (notice) => {
    setEditingId(notice.id);
    setForm({
      gym_id: String(notice.gym_id),
      target_page: notice.target_page || 'whatsapp-notifications',
      severity: notice.severity || 'warning',
      title: notice.title || '',
      message: notice.message || '',
      sent_count: notice.sent_count ?? '',
      delivered_count: notice.delivered_count ?? '',
      spam_count: notice.spam_count ?? '',
      is_dismissible: Boolean(notice.is_dismissible),
      is_active: Boolean(notice.is_active),
    });
  };

  const handleToggleActive = async (notice) => {
    try {
      await api.put(`/admin/page-notices/${notice.id}`, { is_active: !notice.is_active });
      toast.success(notice.is_active ? 'Notice paused' : 'Notice activated');
      await fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update notice status');
    }
  };

  const handleDelete = async (notice) => {
    if (!window.confirm(`Delete notice for ${notice.gym_name || `Gym #${notice.gym_id}`}?`)) return;
    try {
      await api.delete(`/admin/page-notices/${notice.id}`);
      toast.success('Notice deleted');
      if (editingId === notice.id) resetForm();
      await fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete notice');
    }
  };

  const selectedGymObj = gyms.find((g) => String(g.id) === String(form.gym_id));
  const hasPreviewStats =
    form.sent_count !== '' || form.delivered_count !== '' || form.spam_count !== '';

  const previewStyles = {
    critical: 'bg-red-950/60 border-red-700 text-red-100',
    warning: 'bg-amber-950/50 border-amber-700 text-amber-100',
    info: 'bg-blue-950/50 border-blue-700 text-blue-100',
  }[form.severity] || 'bg-amber-950/50 border-amber-700 text-amber-100';

  const filteredNotices = notices.filter((n) => {
    if (filterStatus === 'active' && !n.is_active) return false;
    if (filterStatus === 'paused' && n.is_active) return false;
    if (!filterSearch.trim()) return true;
    const q = filterSearch.toLowerCase();
    return (
      (n.gym_name || '').toLowerCase().includes(q) ||
      (n.gym_code || '').toLowerCase().includes(q) ||
      (n.title || '').toLowerCase().includes(q) ||
      (n.message || '').toLowerCase().includes(q) ||
      (PAGE_LABELS[n.target_page] || n.target_page || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-900/50 border border-purple-700/60 rounded-xl">
            <Bell className="h-5 w-5 text-purple-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Gym Page Alerts &amp; Notifications</h2>
            <p className="text-xs text-gray-400">
              Send targeted alerts to a specific gym (visible to both Gym Owner &amp; Staff) on a chosen page.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchNotices}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium border border-gray-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Create / Edit Form + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              {editingId ? `Editing Notice #${editingId}` : 'Create Targeted Page Alert'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-gray-400 hover:text-white inline-flex items-center gap-1"
              >
                <X className="h-3.5 w-3.5" /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Select Gym *
              </label>
              <SearchableGymInput
                gyms={gyms}
                value={form.gym_id}
                onChange={(val) => setForm((prev) => ({ ...prev, gym_id: val }))}
                placeholder="Search gym by name, code, ID, or phone..."
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Target Page *
              </label>
              <select
                value={form.target_page}
                onChange={(e) => setForm((prev) => ({ ...prev, target_page: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {TARGET_PAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Alert Title (Optional)
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. High WhatsApp Spam & Usage Alert"
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Severity
              </label>
              <select
                value={form.severity}
                onChange={(e) => setForm((prev) => ({ ...prev, severity: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {SEVERITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional WhatsApp Metrics */}
          <div className="bg-gray-800/60 border border-gray-700/70 rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-300">
                <BarChart3 className="h-4 w-4 text-purple-400" />
                Optional WhatsApp Stat Counters (Leave blank if not needed)
              </div>
              <button
                type="button"
                onClick={handleLoadWhatsAppStats}
                disabled={loadingWaStats || !form.gym_id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 text-xs disabled:opacity-40"
              >
                {loadingWaStats ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                Load Live Sent &amp; Delivered
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Sent Messages</label>
                <input
                  type="number"
                  min="0"
                  value={form.sent_count}
                  onChange={(e) => setForm((prev) => ({ ...prev, sent_count: e.target.value }))}
                  placeholder="e.g. 543"
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Delivered</label>
                <input
                  type="number"
                  min="0"
                  value={form.delivered_count}
                  onChange={(e) => setForm((prev) => ({ ...prev, delivered_count: e.target.value }))}
                  placeholder="e.g. 543"
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-red-300 mb-1">Reported SPAM</label>
                <input
                  type="number"
                  min="0"
                  value={form.spam_count}
                  onChange={(e) => setForm((prev) => ({ ...prev, spam_count: e.target.value }))}
                  placeholder="e.g. 34"
                  className="w-full bg-gray-900 border border-red-800/70 text-white rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
              Notification Message *
            </label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
              placeholder="Write the alert shown to this gym owner & staff on the selected page..."
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!form.is_dismissible}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, is_dismissible: !e.target.checked }))
                  }
                  className="rounded border-gray-600 bg-gray-800 text-purple-600 focus:ring-purple-500"
                />
                Sticky Alert (Gym cannot close it)
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="rounded border-gray-600 bg-gray-800 text-purple-600 focus:ring-purple-500"
                />
                Active immediately
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {editingId ? 'Update Alert' : 'Publish Alert'}
            </button>
          </div>
        </form>

        {/* Live Preview */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Live Preview (Gym View)</h3>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 border border-gray-700">
              {PAGE_LABELS[form.target_page] || form.target_page}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Target Gym:{' '}
            <span className="text-gray-200 font-medium">
              {selectedGymObj ? `${selectedGymObj.name} (#${selectedGymObj.id})` : 'Select a gym'}
            </span>
          </p>

          <div className={`rounded-xl border p-4 space-y-3 ${previewStyles}`}>
            <div className="flex items-start gap-2.5">
              {form.severity === 'critical' ? (
                <ShieldAlert className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              ) : form.severity === 'warning' ? (
                <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
              ) : (
                <Info className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                {form.title.trim() && (
                  <p className="font-bold text-sm mb-1">{form.title.trim()}</p>
                )}
                <p className="text-xs leading-relaxed whitespace-pre-line">
                  {form.message.trim() ||
                    'Your custom alert message will appear here on the selected page for both the gym owner and staff.'}
                </p>
              </div>
            </div>

            {hasPreviewStats && (
              <div className="flex flex-wrap gap-2 pt-1">
                {form.sent_count !== '' && (
                  <span className="px-2.5 py-1 rounded-lg bg-black/25 border border-white/15 text-xs font-semibold">
                    Sent Messages: {form.sent_count}
                  </span>
                )}
                {form.delivered_count !== '' && (
                  <span className="px-2.5 py-1 rounded-lg bg-black/25 border border-white/15 text-xs font-semibold">
                    Delivered: {form.delivered_count}
                  </span>
                )}
                {form.spam_count !== '' && (
                  <span className="px-2.5 py-1 rounded-lg bg-red-900/60 border border-red-500/50 text-red-100 text-xs font-bold">
                    Reported SPAM: {form.spam_count}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Existing Notices Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">
            Configured Gym Page Alerts ({filteredNotices.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                placeholder="Filter by gym, page, or message..."
                className="bg-gray-800 border border-gray-700 text-white rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="paused">Paused Only</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading alerts...
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="py-10 text-center text-gray-500 text-sm">
            No page alerts created yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-800">
            {filteredNotices.map((n) => (
              <div key={n.id} className="py-3.5 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white">
                      {n.gym_name || `Gym #${n.gym_id}`}
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">#{n.gym_id}</span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-purple-950 text-purple-300 border border-purple-800">
                      {PAGE_LABELS[n.target_page] || n.target_page}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium uppercase ${
                        n.severity === 'critical'
                          ? 'bg-red-950 text-red-300 border border-red-800'
                          : n.severity === 'warning'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-blue-950 text-blue-300 border border-blue-800'
                      }`}
                    >
                      {n.severity}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                        n.is_active
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-gray-800 text-gray-400 border border-gray-700'
                      }`}
                    >
                      {n.is_active ? 'Active' : 'Paused'}
                    </span>
                  </div>

                  {n.title && <p className="text-xs font-semibold text-gray-200">{n.title}</p>}
                  <p className="text-xs text-gray-300 whitespace-pre-line">{n.message}</p>

                  {(n.sent_count !== null || n.delivered_count !== null || n.spam_count !== null) && (
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {n.sent_count !== null && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-gray-800 text-gray-200 border border-gray-700">
                          Sent: {n.sent_count}
                        </span>
                      )}
                      {n.delivered_count !== null && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-gray-800 text-gray-200 border border-gray-700">
                          Delivered: {n.delivered_count}
                        </span>
                      )}
                      {n.spam_count !== null && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 font-semibold">
                          Reported SPAM: {n.spam_count}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-gray-500">
                    Updated: {formatDateTime ? formatDateTime(n.updated_at || n.created_at) : (n.updated_at || n.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(n)}
                    title={n.is_active ? 'Pause alert' : 'Activate alert'}
                    className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700"
                  >
                    {n.is_active ? (
                      <PauseCircle className="h-4 w-4 text-amber-400" />
                    ) : (
                      <PlayCircle className="h-4 w-4 text-emerald-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(n)}
                    title="Edit alert"
                    className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-blue-300 border border-gray-700"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(n)}
                    title="Delete alert"
                    className="p-2 rounded-lg bg-gray-800 hover:bg-red-950 text-red-400 border border-gray-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GymPageNotices;
