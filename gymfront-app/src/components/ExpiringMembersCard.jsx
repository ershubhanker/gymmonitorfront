// src/components/ExpiringMembersCard.jsx - Membership Expiry with Custom Future Date & Range Selection
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Clock, 
  Calendar, 
  CalendarDays, 
  Search, 
  ChevronRight, 
  RefreshCw, 
  Download, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2, 
  Sparkles,
  ArrowRight,
  Filter,
  X
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useCache } from '../context/CacheContext';

const ExpiringMembersCard = ({ 
  onMemberClick, 
  onViewAllClick, 
  gymName = '',
  initialMembers = []
}) => {
  const { getCache, setCache } = useCache();
  // Mode: '7d' | '15d' | '30d' | 'this_month' | 'next_month' | 'specific_date' | 'custom_range'
  const [filterMode, setFilterMode] = useState('7d');
  
  // Specific single date (default: 7 days from now)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const defaultFutureDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  }, []);

  const [specificDate, setSpecificDate] = useState(defaultFutureDate);
  const [rangeStart, setRangeStart] = useState(todayStr);
  const [rangeEnd, setRangeEnd] = useState(defaultFutureDate);

  const [members, setMembers] = useState(() => getCache('expiring_members_7d') || initialMembers || []);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  // ─── Fetch Expiring Members based on current filter ──────────────────────────
  const fetchExpiringMembers = useCallback(async (forceSpinner = false) => {
    const cacheKey = (filterMode !== 'specific_date' && filterMode !== 'custom_range')
      ? `expiring_members_${filterMode}`
      : null;
    const cachedList = cacheKey ? getCache(cacheKey) : null;

    if (cachedList) {
      setMembers(cachedList);
      if (!forceSpinner) setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      let url = '/gym/memberships/expiring-soon';
      const params = new URLSearchParams();

      if (filterMode === '7d') {
        params.append('days', '7');
      } else if (filterMode === '15d') {
        params.append('days', '15');
      } else if (filterMode === '30d') {
        params.append('days', '30');
      } else if (filterMode === 'this_month') {
        const now = new Date();
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
        params.append('start_date', todayStr);
        params.append('end_date', lastDay);
      } else if (filterMode === 'next_month') {
        const now = new Date();
        const firstDayNext = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0];
        const lastDayNext = new Date(now.getFullYear(), now.getMonth() + 2, 0).toISOString().split('T')[0];
        params.append('start_date', firstDayNext);
        params.append('end_date', lastDayNext);
      } else if (filterMode === 'specific_date') {
        if (specificDate) {
          params.append('date', specificDate);
        }
      } else if (filterMode === 'custom_range') {
        if (rangeStart) params.append('start_date', rangeStart);
        if (rangeEnd) params.append('end_date', rangeEnd);
      }

      const queryString = params.toString();
      const fullUrl = queryString ? `${url}?${queryString}` : url;

      const res = await api.get(fullUrl);
      if (Array.isArray(res.data)) {
        setMembers(res.data);
        if (cacheKey) {
          setCache(cacheKey, res.data, 2 * 60 * 1000);
        }
      }
    } catch (err) {
      console.error('Error fetching expiring memberships:', err);
      if (!cachedList) {
        toast.error('Failed to load expiring memberships');
      }
    } finally {
      setLoading(false);
    }
  }, [filterMode, specificDate, rangeStart, rangeEnd, todayStr, getCache, setCache]);

  useEffect(() => {
    fetchExpiringMembers();
  }, [fetchExpiringMembers]);

  // Filter members by local search term
  const filteredMembers = useMemo(() => {
    if (!searchTerm.trim()) return members;
    const term = searchTerm.toLowerCase().trim();
    return members.filter(m => 
      (m.member_name && m.member_name.toLowerCase().includes(term)) ||
      (m.member_phone && m.member_phone.includes(term)) ||
      (m.plan_name && m.plan_name.toLowerCase().includes(term))
    );
  }, [members, searchTerm]);

  // ─── Format Subtitle Description ───────────────────────────────────────────
  const filterDescription = useMemo(() => {
    const formatDateFriendly = (dStr) => {
      if (!dStr) return '';
      const d = new Date(dStr + 'T00:00:00');
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    if (filterMode === '7d') return 'Expiring in next 7 days';
    if (filterMode === '15d') return 'Expiring in next 15 days';
    if (filterMode === '30d') return 'Expiring in next 30 days';
    if (filterMode === 'this_month') return 'Expiring by end of this month';
    if (filterMode === 'next_month') return 'Expiring during next month';
    if (filterMode === 'specific_date') {
      if (!specificDate) return 'Select a date';
      const d = new Date(specificDate + 'T00:00:00');
      const dayName = d.toLocaleDateString('en-IN', { weekday: 'long' });
      return `Expiring on ${formatDateFriendly(specificDate)} (${dayName})`;
    }
    if (filterMode === 'custom_range') {
      return `Expiring between ${formatDateFriendly(rangeStart)} and ${formatDateFriendly(rangeEnd)}`;
    }
    return '';
  }, [filterMode, specificDate, rangeStart, rangeEnd]);

  // ─── Export to CSV ─────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    if (filteredMembers.length === 0) {
      toast.info('No records to export');
      return;
    }

    const headers = ['Member Name', 'Phone', 'Email', 'Plan Name', 'Start Date', 'Expiry Date', 'Days Left'];
    const rows = filteredMembers.map(m => [
      `"${m.member_name || ''}"`,
      `"${m.member_phone || ''}"`,
      `"${m.member_email || ''}"`,
      `"${m.plan_name || ''}"`,
      m.start_date || '',
      m.end_date || '',
      m.days_left ?? ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Expiring_Members_${filterMode}_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Expiring members exported!');
  };


  return (
    <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-4 transition-colors">
      {/* ─── Top Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded bg-warning-container text-on-warning-container shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-title text-title-md text-light-on-surface">Membership Expiry</h3>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-label text-label-md tabular-nums ${
                  filteredMembers.length > 0 
                    ? 'bg-warning-container text-on-warning-container' 
                    : 'bg-light-surface-container-low text-light-on-surface-variant'
                }`}>
                  {filteredMembers.length} {filteredMembers.length === 1 ? 'member' : 'members'}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5 flex items-center gap-1">
                <CalendarDays className="h-3 w-3 text-warning" />
                {filterDescription}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className={`inline-flex items-center justify-center w-8 h-8 rounded border text-xs font-medium transition-colors ${
                showSearch || searchTerm 
                  ? 'bg-light-surface-container-low text-light-primary border-light-primary' 
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
              }`}
              title="Search in expiring list"
            >
              <Search className="h-3.5 w-3.5" />
            </button>

            {filteredMembers.length > 0 && (
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
                title="Export list as CSV"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              onClick={fetchExpiringMembers}
              disabled={loading}
              className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-light-primary' : ''}`} />
            </button>
          </div>
        </div>

        {/* ─── Filter Pills & Mode Selector ─────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
          {[
            { id: '7d', label: '7 Days' },
            { id: '15d', label: '15 Days' },
            { id: '30d', label: '30 Days' },
            { id: 'this_month', label: 'This Month' },
            { id: 'next_month', label: 'Next Month' },
            { id: 'specific_date', label: 'Specific Date' },
            { id: 'custom_range', label: 'Custom Range' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setFilterMode(tab.id);
                setSearchTerm('');
              }}
              className={`px-3 py-1 rounded font-label text-label-md transition-colors ${
                filterMode === tab.id
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ─── Custom Date Pickers when Specific Date or Custom Range active ─── */}
        {filterMode === 'specific_date' && (
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-label text-label-md text-light-on-surface">Select Expiry Date:</span>
              <input
                type="date"
                value={specificDate}
                onChange={(e) => setSpecificDate(e.target.value)}
                className="px-2.5 py-1 border border-light-outline-variant rounded text-xs bg-light-surface-container-lowest font-medium text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary focus:border-light-primary"
              />
            </div>
            
            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-light-on-surface-variant mr-1">Quick pick:</span>
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 1);
                  setSpecificDate(d.toISOString().split('T')[0]);
                }}
                className="px-2 py-0.5 bg-light-surface-container-lowest border border-light-outline-variant rounded text-light-primary hover:bg-light-surface-container"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 7);
                  setSpecificDate(d.toISOString().split('T')[0]);
                }}
                className="px-2 py-0.5 bg-light-surface-container-lowest border border-light-outline-variant rounded text-light-primary hover:bg-light-surface-container"
              >
                +1 Week
              </button>
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  d.setMonth(d.getMonth() + 1);
                  setSpecificDate(d.toISOString().split('T')[0]);
                }}
                className="px-2 py-0.5 bg-light-surface-container-lowest border border-light-outline-variant rounded text-light-primary hover:bg-light-surface-container"
              >
                +1 Month
              </button>
            </div>
          </div>
        )}

        {filterMode === 'custom_range' && (
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-2.5 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">From:</span>
              <input
                type="date"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                className="px-2.5 py-1 border border-light-outline-variant rounded text-xs bg-light-surface-container-lowest font-medium text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary focus:border-light-primary"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">To:</span>
              <input
                type="date"
                value={rangeEnd}
                min={rangeStart}
                onChange={(e) => setRangeEnd(e.target.value)}
                className="px-2.5 py-1 border border-light-outline-variant rounded text-xs bg-light-surface-container-lowest font-medium text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary focus:border-light-primary"
              />
            </div>
          </div>
        )}

        {/* ─── Search Bar (Togglable) ───────────────────────────────────── */}
        {showSearch && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-light-on-surface-variant" />
            <input
              type="text"
              placeholder="Search by name, phone or plan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs border border-light-outline-variant rounded focus:outline-none focus:ring-1 focus:ring-light-primary focus:border-light-primary bg-light-surface-container-low focus:bg-light-surface-container-lowest text-light-on-surface"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* ─── Members List ─────────────────────────────────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 text-light-primary animate-spin" />
            <span className="ml-2 font-body text-body-sm text-light-on-surface-variant">Checking expiry dates...</span>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="text-center py-8 my-auto">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-success-container rounded-full mb-2 text-on-success-container">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="font-title text-title-md text-light-on-surface">No Memberships Expiring</p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
              {filterMode === 'specific_date' 
                ? `No active memberships are scheduled to expire on ${specificDate}.`
                : `No active memberships expire during this selected period.`}
            </p>
            {filterMode !== '7d' && (
              <button
                onClick={() => setFilterMode('7d')}
                className="mt-2.5 font-label text-label-md text-light-primary hover:underline inline-flex items-center gap-1"
              >
                Reset to Next 7 Days →
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
            {filteredMembers.map((member) => {
              const daysLeft = member.days_left;
              const isUrgent = daysLeft !== undefined && daysLeft <= 3;
              const isToday = daysLeft === 0;
              const isPast = daysLeft !== undefined && daysLeft < 0;

              return (
                <div
                  key={member.membership_id || member.member_id}
                  className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded border transition-colors cursor-pointer ${
                    isToday
                      ? 'border-light-error-container bg-light-error-container/30 hover:bg-light-error-container/40'
                      : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                  }`}
                  onClick={() => {
                    if (onMemberClick) {
                      onMemberClick(member.member_id);
                    }
                  }}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <img
                      src={member.avatar || member.profile_image}
                      alt={member.member_name}
                      className="w-9 h-9 rounded-full border border-light-outline-variant object-cover shrink-0"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.member_name || 'M')}&background=1D4ED8&color=fff`;
                      }}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-label text-label-lg text-light-on-surface truncate group-hover:text-light-primary transition-colors">
                          {member.member_name}
                        </p>
                        {isToday ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                            Expires Today
                          </span>
                        ) : isUrgent ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                            Urgent
                          </span>
                        ) : null}
                      </div>

                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums mt-0.5 truncate">
                        {member.plan_name} · Expires: {member.end_date ? new Date(member.end_date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown'}
                        {daysLeft !== undefined && ` · ${isToday ? 'Today' : isPast ? `${Math.abs(daysLeft)}d ago` : `${daysLeft}d left`}`}
                      </p>
                    </div>
                  </div>

                  {/* Actions (Renew) */}
                  <div className="flex items-center gap-1.5 sm:ml-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => {
                        if (onMemberClick) {
                          onMemberClick(member.member_id);
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-1 px-3 py-1 rounded font-label text-label-md transition-colors ${
                        isToday
                          ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                          : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low'
                      }`}
                    >
                      Renew
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── Bottom Footer ──────────────────────────────────────────────── */}
      {onViewAllClick && (
        <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {filteredMembers.length} {filteredMembers.length === 1 ? 'record' : 'records'} matching selection
          </span>
          <button
            onClick={onViewAllClick}
            className="font-label text-label-md text-light-primary hover:underline inline-flex items-center gap-1"
          >
            Manage in Members
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ExpiringMembersCard;
