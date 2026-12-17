// src/components/DoneFollowUpCard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { 
  CheckCircle2, 
  CheckCircle,
  Clock, 
  Phone, 
  Mail, 
  ChevronRight, 
  User, 
  UserCheck,
  Flame, 
  Zap, 
  Snowflake,
  MessageCircle, 
  RefreshCw,
  Loader,
  Calendar,
  FileText
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useCache } from '../context/CacheContext';

const DONE_FOLLOWUPS_CACHE_KEY = 'followups_done_today';

const DoneFollowUpCard = ({ 
  onFollowUpClick, 
  onRefresh,
  autoRefreshInterval = 60000 // 1 minute
}) => {
  const { getCache, setCache } = useCache();
  const initialCached = getCache(DONE_FOLLOWUPS_CACHE_KEY);
  const [doneFollowups, setDoneFollowups] = useState(() => initialCached?.done_followups || []);
  const [loading, setLoading] = useState(() => !initialCached);
  const [count, setCount] = useState(() => initialCached?.count || 0);
  const [showAll, setShowAll] = useState(false);

  const fetchDoneFollowups = useCallback(async (silent = false) => {
    try {
      if (!silent && doneFollowups.length === 0) setLoading(true);
      const response = await api.get('/gym/followups/done-today');
      if (response.data) {
        const list = response.data.done_followups || [];
        const total = response.data.count || 0;
        setDoneFollowups(list);
        setCount(total);
        setCache(DONE_FOLLOWUPS_CACHE_KEY, { done_followups: list, count: total }, 2 * 60 * 1000);
      }
    } catch (error) {
      console.error('Error fetching done followups:', error);
      if (error.response?.status !== 403) {
        toast.error('Failed to load completed follow-ups');
      }
    } finally {
      setLoading(false);
    }
  }, [setCache]);

  useEffect(() => {
    fetchDoneFollowups(Boolean(initialCached));
    
    // Auto-refresh interval
    const interval = setInterval(() => {
      fetchDoneFollowups(true);
    }, autoRefreshInterval);
    
    return () => clearInterval(interval);
  }, [autoRefreshInterval]);

  // Listen for real-time lead updates & follow-up completion events
  useEffect(() => {
    const handleUpdate = () => {
      fetchDoneFollowups(true);
    };
    
    window.addEventListener('followupCompleted', handleUpdate);
    window.addEventListener('leadUpdated', handleUpdate);
    window.addEventListener('leadAdded', handleUpdate);
    
    return () => {
      window.removeEventListener('followupCompleted', handleUpdate);
      window.removeEventListener('leadUpdated', handleUpdate);
      window.removeEventListener('leadAdded', handleUpdate);
    };
  }, [fetchDoneFollowups]);

  const getQualityIcon = (quality) => {
    switch (quality) {
      case 'hot': return <Flame className="h-4 w-4 text-red-500" />;
      case 'warm': return <Zap className="h-4 w-4 text-orange-500" />;
      case 'cold': return <Snowflake className="h-4 w-4 text-blue-400" />;
      default: return <User className="h-4 w-4 text-gray-400" />;
    }
  };

  const getQualityColor = (quality) => {
    switch (quality) {
      case 'hot': return 'bg-light-error-container text-light-on-error-container';
      case 'warm': return 'bg-warning-container text-on-warning-container';
      case 'cold': return 'bg-light-surface-container text-light-primary';
      default: return 'bg-light-surface-container-low text-light-on-surface-variant';
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      new: 'bg-light-surface-container-low text-light-primary',
      contacted: 'bg-success-container text-on-success-container',
      interested: 'bg-success-container text-on-success-container',
      not_interested: 'bg-light-error-container text-light-on-error-container',
      converted: 'bg-success-container text-on-success-container',
      lost: 'bg-light-surface-container-low text-light-on-surface-variant'
    };
    return colors[status] || 'bg-light-surface-container-low text-light-on-surface-variant';
  };

  const getStatusLabel = (status) => {
    const labels = {
      new: 'New',
      contacted: 'Contacted',
      interested: 'Interested',
      not_interested: 'Not Interested',
      converted: 'Converted',
      lost: 'Lost'
    };
    return labels[status] || (typeof status === 'string' ? status.toUpperCase() : status);
  };

  const formatDoneTime = (dateStr) => {
    if (!dateStr) return 'Today';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Today';
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const displayList = showAll ? doneFollowups : doneFollowups.slice(0, 5);

  if (loading) {
    return (
      <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-container text-on-success-container shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="font-title text-title-md text-light-on-surface">Done Follow-ups</h3>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader className="h-6 w-6 text-light-secondary animate-spin" />
        </div>
      </div>
    );
  }

  if (doneFollowups.length === 0) {
    return (
      <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-container text-on-success-container shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="font-title text-title-md text-light-on-surface">Done Follow-ups</h3>
          </div>
          <button 
            onClick={() => fetchDoneFollowups(false)}
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
        
        <div className="text-center py-8 my-auto">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-success-container rounded-full mb-3 text-on-success-container">
            <UserCheck className="h-6 w-6" />
          </div>
          <p className="font-title text-title-md text-light-on-surface">No follow-ups done yet today</p>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1 max-w-xs mx-auto">
            Leads you follow up with or mark as completed today will be listed here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-container text-on-success-container shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-title text-title-md text-light-on-surface truncate">Done Follow-ups</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {count} person{count !== 1 ? 's' : ''} followed up today
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {doneFollowups.length > 5 && (
            <button 
              onClick={() => setShowAll(!showAll)}
              className="font-label text-label-md text-light-secondary hover:underline tabular-nums flex items-center gap-0.5"
            >
              {showAll ? 'Show Less' : `View All (${count})`}
              <ChevronRight className={`h-3.5 w-3.5 transition-transform ${showAll ? 'rotate-90' : ''}`} />
            </button>
          )}
          <button 
            onClick={() => fetchDoneFollowups(false)}
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Done Follow-ups List */}
      <div className="max-h-[460px] overflow-y-auto custom-scrollbar flex-1 pr-1">
        <div className="flex flex-col gap-3">
          {displayList.map((lead) => {
            const cleanPhone = (lead.lead_phone || '').replace(/[^0-9]/g, '');
            const whatsappUrl = cleanPhone 
              ? `https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}`
              : null;

            return (
              <div 
                key={lead.id} 
                className="group flex flex-col gap-3 p-4 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low/50 transition-colors cursor-pointer"
                onClick={() => {
                  if (onFollowUpClick) {
                    onFollowUpClick(lead);
                  }
                }}
              >
                {/* Main Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <img 
                      src={lead.lead_avatar} 
                      alt={lead.lead_name} 
                      className="w-9 h-9 rounded-full border border-light-outline-variant object-cover shrink-0"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(lead.lead_name || 'U')}&background=15803D&color=fff&size=64`;
                      }}
                    />
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface truncate group-hover:text-light-secondary transition-colors">
                        {lead.lead_name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
                        {[lead.lead_phone, getStatusLabel(lead.status)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>

                  {/* Done Time */}
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums shrink-0">
                    {formatDoneTime(lead.done_at)}
                  </span>
                </div>

                {/* Details */}
                <div className="flex flex-col gap-1">
                  {lead.done_by_name && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Done by {lead.done_by_name}
                    </p>
                  )}
                  {lead.comment && (
                    <p className="font-body text-body-sm text-light-on-surface bg-light-surface-container-lowest p-2 rounded border border-light-outline-variant line-clamp-2">
                      {lead.comment}
                    </p>
                  )}
                  {lead.next_follow_up && (
                    <p className="font-body text-body-sm text-success tabular-nums">
                      Next follow-up: {new Date(lead.next_follow_up).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                    </p>
                  )}
                </div>

                {/* Quick Contact & View Details Footer */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
                  <div className="flex items-center gap-1.5">
                    {lead.lead_phone && (
                      <a
                        href={`tel:${lead.lead_phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors"
                        title="Call lead"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    )}
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors"
                        title="Chat on WhatsApp"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>

                  <span className="font-label text-label-md text-light-primary group-hover:underline flex items-center gap-0.5 transition-colors">
                    View Lead →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DoneFollowUpCard;
