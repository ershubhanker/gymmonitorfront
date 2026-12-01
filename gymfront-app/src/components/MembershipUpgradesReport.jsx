// src/components/MembershipUpgradesReport.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  Calendar,
  Clock,
  Search,
  RefreshCw,
  Download,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  User,
  Phone,
  Mail,
  Building2,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  X,
  Filter,
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const getTodayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

const shiftDateStr = (yyyyMmDd, deltaDays) => {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().split('T')[0];
};

const formatISTDateTime = (isoStr) => {
  if (!isoStr) return '—';
  const normalized = isoStr.endsWith('Z') || isoStr.includes('+') ? isoStr : `${isoStr}Z`;
  const d = new Date(normalized);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatDateOnly = (dateStr) => {
  if (!dateStr) return '—';
  const clean = String(dateStr).split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function MembershipUpgradesReport({
  variant = 'gym', // 'gym' | 'admin'
  gyms = [],
  currencySymbol: propCurrency,
  onSelectMember,
}) {
  const { user } = useAuth();
  const isDark = variant === 'admin';
  const currencySymbol = propCurrency || (variant === 'admin' ? '₹' : user?.currency_symbol || '₹');

  const formatMoney = useCallback(
    (amount) => {
      const val = Number(amount || 0);
      return `${currencySymbol}${new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(val)}`;
    },
    [currencySymbol]
  );

  // Filter state
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'today' | 'yesterday' | 'last_7_days' | 'this_month' | 'single_date' | 'datetime_range'
  const [singleDate, setSingleDate] = useState(getTodayIST);
  const [startDateTime, setStartDateTime] = useState(() => `${shiftDateStr(getTodayIST(), -6)}T00:00`);
  const [endDateTime, setEndDateTime] = useState(() => `${getTodayIST()}T23:59`);
  const [dateField, setDateField] = useState('opted_at'); // 'opted_at' | 'effective_date'
  const [selectedGymId, setSelectedGymId] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Data & pagination state
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    total_upgrades: 0,
    total_new_plan_value: 0,
    total_old_plan_value: 0,
    total_adjusted_amount: 0,
    total_collected: 0,
    total_balance_due: 0,
  });
  const [page, setPage] = useState(1);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const buildQueryParams = useCallback(
    (targetPage = 1, customLimit = limit) => {
      const params = new URLSearchParams();
      params.append('skip', String((targetPage - 1) * customLimit));
      params.append('limit', String(customLimit));
      params.append('date_field', dateField);
      params.append('change_type', 'upgrade');

      if (variant === 'admin' && selectedGymId && selectedGymId !== 'all') {
        params.append('gym_id', String(selectedGymId));
      }
      if (debouncedSearch && debouncedSearch.trim()) {
        params.append('search', debouncedSearch.trim());
      }

      if (filterMode === 'single_date' && singleDate) {
        params.append('date_filter', singleDate);
      } else if (filterMode === 'datetime_range') {
        if (startDateTime) {
          params.append(
            'start_datetime',
            dateField === 'opted_at' ? startDateTime : startDateTime.split('T')[0]
          );
        }
        if (endDateTime) {
          params.append(
            'end_datetime',
            dateField === 'opted_at' ? endDateTime : endDateTime.split('T')[0]
          );
        }
      } else if (['today', 'yesterday', 'last_7_days', 'this_month'].includes(filterMode)) {
        params.append('date_filter', filterMode);
      }

      return params;
    },
    [
      dateField,
      variant,
      selectedGymId,
      debouncedSearch,
      filterMode,
      singleDate,
      startDateTime,
      endDateTime,
      limit,
    ]
  );

  const fetchUpgrades = useCallback(
    async (showToast = false) => {
      if (showToast) setRefreshing(true);
      else setLoading(true);
      try {
        const endpoint = variant === 'admin' ? '/admin/membership-upgrades' : '/gym/membership-upgrades';
        const params = buildQueryParams(page, limit);
        const res = await api.get(`${endpoint}?${params.toString()}`);
        const data = res.data || {};
        setItems(Array.isArray(data.items) ? data.items : []);
        setTotal(data.total ?? 0);
        if (data.summary) {
          setSummary(data.summary);
        }
        if (showToast) toast.success('Upgraded members list refreshed');
      } catch (err) {
        console.error('Error fetching upgraded members:', err);
        toast.error(err.response?.data?.detail || 'Failed to load upgraded members');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [variant, buildQueryParams, page, limit]
  );

  useEffect(() => {
    fetchUpgrades(false);
  }, [fetchUpgrades]);

  const handleModeChange = (mode) => {
    setFilterMode(mode);
    setPage(1);
    if (mode === 'single_date' && !singleDate) {
      setSingleDate(getTodayIST());
    }
    if (mode === 'datetime_range') {
      const today = getTodayIST();
      if (!startDateTime) setStartDateTime(`${today}T00:00`);
      if (!endDateTime) setEndDateTime(`${today}T23:59`);
    }
  };

  const handleExportCSV = async () => {
    try {
      const endpoint = variant === 'admin' ? '/admin/membership-upgrades' : '/gym/membership-upgrades';
      const params = buildQueryParams(1, 200);
      const res = await api.get(`${endpoint}?${params.toString()}`);
      const exportItems = res.data?.items || [];
      if (exportItems.length === 0) {
        toast.error('No records to export');
        return;
      }

      const headers = [
        'Upgrade ID',
        ...(variant === 'admin' ? ['Gym'] : []),
        'Member Name',
        'Phone',
        'Email',
        'Previous Plan',
        'Previous Plan Price',
        'Upgraded To Plan',
        'New Plan Price',
        'Opted Date & Time (IST)',
        'Effective Date',
        'Credit From Old Plan',
        'Adjusted Cost',
        'Paid On Upgrade',
        'Payment Method',
        'Transaction ID',
        'Balance Due',
        'Processed By',
        'Notes',
      ];

      const escapeCsv = (val) => {
        const s = val === null || val === undefined ? '' : String(val);
        return `"${s.replace(/"/g, '""')}"`;
      };

      const rows = exportItems.map((u) => [
        u.id,
        ...(variant === 'admin' ? [u.gym_name] : []),
        u.member_name,
        u.member_phone || '',
        u.member_email || '',
        u.old_plan_name,
        u.old_plan_price,
        u.new_plan_name,
        u.new_plan_price,
        formatISTDateTime(u.opted_at),
        u.effective_date || '',
        u.old_total_paid,
        u.adjusted_amount,
        u.amount_paid_on_upgrade,
        u.payment_method || '',
        u.transaction_id || '',
        u.new_membership_balance_due,
        u.processed_by_name || '',
        u.notes || '',
      ]);

      const csvContent = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `membership_upgrades_${getTodayIST()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${exportItems.length} upgrade record(s)`);
    } catch (err) {
      console.error('Export CSV failed:', err);
      toast.error('Failed to export CSV');
    }
  };

  const totalPages = Math.max(1, Math.ceil((total || 0) / limit));

  const presets = [
    { id: 'all', label: 'All Time' },
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'last_7_days', label: 'Last 7 Days' },
    { id: 'this_month', label: 'This Month' },
    { id: 'single_date', label: 'Specific Date' },
    { id: 'datetime_range', label: 'Date & Time Range' },
  ];

  // Theme classes
  const cardBg = isDark
    ? 'bg-gray-900 border border-gray-800'
    : 'bg-white border border-gray-200 shadow-sm';
  const inputCls = isDark
    ? 'bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:ring-purple-500'
    : 'bg-white border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-emerald-500';
  const textPrimary = isDark ? 'text-white' : 'text-gray-900';
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className="space-y-5">
      {/* ── HEADER BANNER ── */}
      <div className={`${cardBg} rounded-2xl p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                isDark
                  ? 'bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-400'
                  : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-200'
              }`}
            >
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${textPrimary}`}>
                Members Opted for Plan Upgrade
              </h2>
              <p className={`text-xs ${textSecondary}`}>
                Track members who upgraded their membership plan by specific date or date-time range (IST)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleExportCSV}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                isDark
                  ? 'bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              onClick={() => fetchUpgrades(true)}
              disabled={refreshing}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                isDark
                  ? 'bg-purple-600 hover:bg-purple-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              } disabled:opacity-50`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── FILTER PRESETS ── */}
        <div className="mt-4 pt-4 border-t border-gray-200/10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-medium flex items-center gap-1 mr-1 ${textSecondary}`}>
              <Filter className="h-3.5 w-3.5" />
              Period:
            </span>
            {presets.map((p) => {
              const active = filterMode === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handleModeChange(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? isDark
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-emerald-600 text-white shadow-sm'
                      : isDark
                      ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700/60'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* ── SPECIFIC DATE OR DATE-TIME RANGE CONTROLS ── */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {filterMode === 'single_date' && (
              <div className="md:col-span-3">
                <label className={`block text-xs font-medium mb-1 ${textSecondary}`}>
                  <Calendar className="h-3 w-3 inline mr-1" />
                  Select Specific Date
                </label>
                <input
                  type="date"
                  value={singleDate}
                  onChange={(e) => {
                    setSingleDate(e.target.value);
                    setPage(1);
                  }}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 ${inputCls}`}
                />
              </div>
            )}

            {filterMode === 'datetime_range' && (
              <>
                <div className="md:col-span-3">
                  <label className={`block text-xs font-medium mb-1 ${textSecondary}`}>
                    <Clock className="h-3 w-3 inline mr-1" />
                    From ({dateField === 'opted_at' ? 'Date & Time' : 'Date'})
                  </label>
                  <input
                    type={dateField === 'opted_at' ? 'datetime-local' : 'date'}
                    value={dateField === 'opted_at' ? startDateTime : startDateTime.split('T')[0]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStartDateTime(dateField === 'opted_at' ? val : `${val}T00:00`);
                      setPage(1);
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 ${inputCls}`}
                  />
                </div>
                <div className="md:col-span-3">
                  <label className={`block text-xs font-medium mb-1 ${textSecondary}`}>
                    <Clock className="h-3 w-3 inline mr-1" />
                    To ({dateField === 'opted_at' ? 'Date & Time' : 'Date'})
                  </label>
                  <input
                    type={dateField === 'opted_at' ? 'datetime-local' : 'date'}
                    value={dateField === 'opted_at' ? endDateTime : endDateTime.split('T')[0]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEndDateTime(dateField === 'opted_at' ? val : `${val}T23:59`);
                      setPage(1);
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 ${inputCls}`}
                  />
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <label className={`block text-xs font-medium mb-1 ${textSecondary}`}>Filter By</label>
              <select
                value={dateField}
                onChange={(e) => {
                  setDateField(e.target.value);
                  setPage(1);
                }}
                className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 ${inputCls}`}
              >
                <option value="opted_at">Upgrade Opted Date & Time</option>
                <option value="effective_date">Upgrade Effective Date</option>
              </select>
            </div>

            {variant === 'admin' && (
              <div className="md:col-span-2">
                <label className={`block text-xs font-medium mb-1 ${textSecondary}`}>Gym</label>
                <select
                  value={selectedGymId}
                  onChange={(e) => {
                    setSelectedGymId(e.target.value);
                    setPage(1);
                  }}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 ${inputCls}`}
                >
                  <option value="all">All Gyms</option>
                  {gyms.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div
              className={
                filterMode === 'datetime_range'
                  ? variant === 'admin'
                    ? 'md:col-span-2'
                    : 'md:col-span-4'
                  : filterMode === 'single_date'
                  ? variant === 'admin'
                    ? 'md:col-span-5'
                    : 'md:col-span-7'
                  : variant === 'admin'
                  ? 'md:col-span-8'
                  : 'md:col-span-10'
              }
            >
              <label className={`block text-xs font-medium mb-1 ${textSecondary}`}>Search</label>
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search member name, phone, plan, or notes..."
                  className={`w-full rounded-xl pl-9 pr-8 py-2 text-xs focus:outline-none focus:ring-2 ${inputCls}`}
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
                    title="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SUMMARY CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${cardBg} rounded-2xl p-4`}>
          <p className={`text-xs font-medium ${textSecondary}`}>Members Upgraded</p>
          <p className={`text-2xl font-bold mt-1 ${textPrimary}`}>
            {Number(summary.total_upgrades || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-500 mt-0.5">Opted within selected filter</p>
        </div>

        <div className={`${cardBg} rounded-2xl p-4`}>
          <p className={`text-xs font-medium ${textSecondary}`}>New Plan Value</p>
          <p className={`text-2xl font-bold mt-1 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
            {formatMoney(summary.total_new_plan_value)}
          </p>
          <p className={`text-[11px] mt-0.5 ${textSecondary}`}>
            Previous plans: {formatMoney(summary.total_old_plan_value)}
          </p>
        </div>

        <div className={`${cardBg} rounded-2xl p-4`}>
          <p className={`text-xs font-medium ${textSecondary}`}>Collected on Upgrade</p>
          <p className={`text-2xl font-bold mt-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
            {formatMoney(summary.total_collected)}
          </p>
          <p className={`text-[11px] mt-0.5 ${textSecondary}`}>
            Net upgrade delta: {formatMoney(summary.total_adjusted_amount)}
          </p>
        </div>

        <div className={`${cardBg} rounded-2xl p-4`}>
          <p className={`text-xs font-medium ${textSecondary}`}>Pending Balance Due</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              Number(summary.total_balance_due || 0) > 0
                ? isDark
                  ? 'text-amber-400'
                  : 'text-amber-600'
                : textPrimary
            }`}
          >
            {formatMoney(summary.total_balance_due)}
          </p>
          <p className={`text-[11px] mt-0.5 ${textSecondary}`}>Across upgraded memberships</p>
        </div>
      </div>

      {/* ── DATA TABLE ── */}
      <div className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div
          className={`px-5 py-3 border-b flex items-center justify-between ${
            isDark ? 'border-gray-800' : 'border-gray-200'
          }`}
        >
          <p className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            {total > 0 ? (
              <>
                Showing{' '}
                <span className={`font-semibold ${textPrimary}`}>
                  {items.length > 0 ? (page - 1) * limit + 1 : 0}
                </span>{' '}
                - <span className={`font-semibold ${textPrimary}`}>{Math.min(page * limit, total)}</span> of{' '}
                <span className={`font-semibold ${textPrimary}`}>{total.toLocaleString()}</span> upgrade(s)
              </>
            ) : (
              <span>0 upgraded members found</span>
            )}
          </p>
          {loading && (
            <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-purple-400' : 'text-emerald-600'}`}>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Loading...</span>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full text-sm">
            <thead>
              <tr
                className={
                  isDark
                    ? 'bg-gray-800/60 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider'
                    : 'bg-gray-50 border-b border-gray-200 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider'
                }
              >
                <th className="px-4 py-3">Member</th>
                {variant === 'admin' && <th className="px-4 py-3">Gym</th>}
                <th className="px-4 py-3">Plan Upgrade</th>
                <th className="px-4 py-3">Opted Date & Time (IST)</th>
                <th className="px-4 py-3">Effective & Expiry</th>
                <th className="px-4 py-3">Old Credit</th>
                <th className="px-4 py-3">Paid on Upgrade</th>
                <th className="px-4 py-3">Balance Due</th>
                <th className="px-4 py-3">Processed By & Notes</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-gray-100'}`}>
              {items.map((u) => {
                const hasBalance = Number(u.new_membership_balance_due || 0) > 0.01;
                return (
                  <tr
                    key={u.id}
                    className={
                      isDark ? 'hover:bg-gray-800/40 transition-colors' : 'hover:bg-gray-50/80 transition-colors'
                    }
                  >
                    {/* Member */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                            isDark
                              ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {u.member_name?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          {onSelectMember ? (
                            <button
                              onClick={() => onSelectMember(u.member_id)}
                              className={`text-sm font-semibold hover:underline text-left ${
                                isDark ? 'text-white' : 'text-gray-900 hover:text-emerald-600'
                              }`}
                            >
                              {u.member_name}
                            </button>
                          ) : (
                            <p className={`text-sm font-semibold ${textPrimary}`}>{u.member_name}</p>
                          )}
                          <div className={`flex flex-col text-xs ${textSecondary}`}>
                            {u.member_phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {u.member_phone}
                              </span>
                            )}
                            {u.member_email && (
                              <span className="flex items-center gap-1 truncate max-w-[180px]">
                                <Mail className="h-3 w-3" /> {u.member_email}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Gym (Admin only) */}
                    {variant === 'admin' && (
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-xs text-gray-300">
                          <Building2 className="h-3.5 w-3.5 text-purple-400" />
                          {u.gym_name}
                        </span>
                      </td>
                    )}

                    {/* Plan Upgrade */}
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                            isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {u.old_plan_name} ({formatMoney(u.old_plan_price)})
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                            isDark
                              ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/50'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {u.new_plan_name} ({formatMoney(u.new_plan_price)})
                        </span>
                      </div>
                    </td>

                    {/* Opted Date & Time */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className={`text-xs font-medium ${textPrimary}`}>{formatISTDateTime(u.opted_at)}</p>
                      <p className={`text-[11px] ${textSecondary}`}>Recorded #{u.id}</p>
                    </td>

                    {/* Effective & Expiry */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className={`text-xs ${textPrimary}`}>
                        <span className={textSecondary}>Eff:</span> {formatDateOnly(u.effective_date)}
                      </p>
                      {u.new_membership_end_date && (
                        <p className={`text-[11px] ${textSecondary}`}>
                          Ends: {formatDateOnly(u.new_membership_end_date)}
                        </p>
                      )}
                    </td>

                    {/* Old Credit */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className={`text-xs font-medium ${textPrimary}`}>{formatMoney(u.old_total_paid)}</p>
                      <p className={`text-[11px] ${textSecondary}`}>
                        {u.used_days}d used / {u.unused_days}d left
                      </p>
                    </td>

                    {/* Paid on Upgrade */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className={`text-xs font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                        {formatMoney(u.amount_paid_on_upgrade)}
                      </p>
                      {u.payment_method ? (
                        <p className={`text-[11px] capitalize flex items-center gap-1 ${textSecondary}`}>
                          <CreditCard className="h-3 w-3" />
                          {u.payment_method}
                        </p>
                      ) : (
                        <p className={`text-[11px] ${textSecondary}`}>No immediate payment</p>
                      )}
                    </td>

                    {/* Balance Due */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {hasBalance ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            isDark
                              ? 'bg-amber-900/50 text-amber-300 border border-amber-700/50'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          <AlertCircle className="h-3 w-3" />
                          {formatMoney(u.new_membership_balance_due)}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            isDark
                              ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-700/40'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Settled
                        </span>
                      )}
                    </td>

                    {/* Processed By & Notes */}
                    <td className="px-4 py-3">
                      <p className={`text-xs font-medium ${textPrimary}`}>{u.processed_by_name || '—'}</p>
                      {u.notes && (
                        <p className={`text-[11px] truncate max-w-[200px] ${textSecondary}`} title={u.notes}>
                          {u.notes}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!loading && items.length === 0 && (
            <div className="py-12 text-center">
              <TrendingUp className={`h-10 w-10 mx-auto mb-2 ${isDark ? 'text-gray-700' : 'text-gray-300'}`} />
              <p className={`text-sm font-medium ${textSecondary}`}>No upgraded members found for this date/range</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                Try selecting a wider date-time range or clearing filters
              </p>
            </div>
          )}
        </div>

        {/* ── PAGINATION BAR ── */}
        {totalPages > 1 && (
          <div
            className={`px-5 py-4 border-t flex flex-wrap items-center justify-between gap-3 ${
              isDark ? 'border-gray-800 bg-gray-900/50' : 'border-gray-200 bg-gray-50/70'
            }`}
          >
            <div className={`flex items-center gap-3 text-xs ${textSecondary}`}>
              <span>
                Page <span className={`font-medium ${textPrimary}`}>{page}</span> of{' '}
                <span className={`font-medium ${textPrimary}`}>{totalPages}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                  isDark
                    ? 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                    : 'bg-white border border-gray-300 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (page <= 3) pageNum = i + 1;
                  else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = page - 2 + i;

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      disabled={loading}
                      className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                        page === pageNum
                          ? isDark
                            ? 'bg-purple-600 text-white'
                            : 'bg-emerald-600 text-white'
                          : isDark
                          ? 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                          : 'bg-white border border-gray-300 hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || loading}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                  isDark
                    ? 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                    : 'bg-white border border-gray-300 hover:bg-gray-100 text-gray-700'
                }`}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
