// src/components/FollowUpCard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Calendar, 
  Clock, 
  Phone, 
  Mail, 
  ChevronRight, 
  CheckCircle, 
  AlertCircle,
  User,
  Users,
  Target,
  Star,
  Flame,
  Zap,
  UserCheck,
  Calendar as CalendarIcon,
  MessageCircle,
  X,
  Loader,
  RefreshCw
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useCache, CACHE_KEYS } from '../context/CacheContext';
import { parseUtcDate, toDatetimeLocal } from '../utils/dateUtils';

const FollowUpCard = ({ 
  onFollowUpClick, 
  onRefresh,
  onCountChange,
  autoRefreshInterval = 60000 // 1 minute
}) => {
  const { getCache, setCache, clearCache, clearCachePattern } = useCache();
  const initialCached = getCache(CACHE_KEYS.FOLLOWUPS_TODAY);
  const [followups, setFollowups] = useState(() => initialCached?.followups || []);
  const [loading, setLoading] = useState(() => !initialCached);
  const [count, setCount] = useState(() => initialCached?.count || 0);
  const [showAll, setShowAll] = useState(false);
  const [expandedLead, setExpandedLead] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    if (onCountChange && initialCached?.count !== undefined) {
      onCountChange(initialCached.count || 0);
    }
  }, []); // sync initial cached count once on mount

  const fetchFollowups = useCallback(async (silent = false) => {
    try {
      if (!silent && followups.length === 0) setLoading(true);
      const response = await api.get('/gym/followups/today');
      if (response.data) {
        const list = response.data.followups || [];
        const total = response.data.count || 0;
        setFollowups(list);
        setCount(total);
        setCache(CACHE_KEYS.FOLLOWUPS_TODAY, { followups: list, count: total }, 2 * 60 * 1000);
        if (onCountChange) onCountChange(total);
      }
    } catch (error) {
      console.error('Error fetching followups:', error);
      // Don't show toast for 403 errors
      if (error.response?.status !== 403) {
        toast.error('Failed to load follow-ups');
      }
    } finally {
      setLoading(false);
    }
  }, [getCache, setCache, onCountChange]);

  useEffect(() => {
    fetchFollowups(Boolean(initialCached));
    
    // Auto-refresh
    const interval = setInterval(() => {
      fetchFollowups(true);
    }, autoRefreshInterval);
    
    return () => clearInterval(interval);
  }, [autoRefreshInterval]);

  // Listen for lead updates
  useEffect(() => {
    const handleLeadUpdate = () => {
      fetchFollowups(true);
    };
    
    window.addEventListener('leadAdded', handleLeadUpdate);
    window.addEventListener('leadUpdated', handleLeadUpdate);
    
    return () => {
      window.removeEventListener('leadAdded', handleLeadUpdate);
      window.removeEventListener('leadUpdated', handleLeadUpdate);
    };
  }, [fetchFollowups]);

  const handleCompleteFollowUp = async (leadId) => {
    try {
      setProcessingId(leadId);
      await api.put(`/gym/followups/${leadId}/complete`);
      toast.success('Follow-up marked as completed!');
      clearCache(CACHE_KEYS.FOLLOWUPS_TODAY);
      clearCachePattern('followups_');
      fetchFollowups();
      window.dispatchEvent(new CustomEvent('followupCompleted', { detail: { leadId } }));
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error('Error completing follow-up:', error);
      toast.error('Failed to mark follow-up as completed');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReschedule = async (leadId, newDate) => {
    try {
      setProcessingId(leadId);
      await api.post(`/gym/followups/${leadId}/reschedule`, {
        next_follow_up: newDate.toISOString()
      });
      toast.success('Follow-up rescheduled!');
      clearCache(CACHE_KEYS.FOLLOWUPS_TODAY);
      clearCachePattern('followups_');
      fetchFollowups();
      window.dispatchEvent(new CustomEvent('followupCompleted', { detail: { leadId } }));
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error('Error rescheduling follow-up:', error);
      toast.error('Failed to reschedule follow-up');
    } finally {
      setProcessingId(null);
    }
  };

  const getQualityIcon = (quality) => {
    switch (quality) {
      case 'hot': return <Flame className="h-4 w-4 text-red-500" />;
      case 'warm': return <Zap className="h-4 w-4 text-orange-500" />;
      case 'cold': return <Snowflake className="h-4 w-4 text-blue-400" />;
      default: return <User className="h-4 w-4 text-gray-400" />;
    }
  };

  const getQualityLabel = (quality) => {
    switch (quality) {
      case 'hot': return 'Hot';
      case 'warm': return 'Warm';
      case 'cold': return 'Cold';
      default: return 'Lead';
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
      contacted: 'bg-warning-container text-on-warning-container',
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
    return labels[status] || status;
  };

  const formatFollowUpTime = (date) => {
    if (!date) return 'No time set';
    const d = parseUtcDate(date);
    if (!d || isNaN(d.getTime())) return 'No time set';
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    
    if (isToday) {
      return `Today at ${d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true })}`;
    }
    return d.toLocaleString('en-IN', { 
      timeZone: 'Asia/Kolkata',
      day: 'numeric', 
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const isFollowUpOverdue = (date) => {
    if (!date) return false;
    const d = parseUtcDate(date);
    if (!d || isNaN(d.getTime())) return false;
    return d < new Date();
  };

  const displayFollowups = showAll ? followups : followups.slice(0, 5);

  if (loading) {
    return (
      <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <h3 className="font-title text-title-md text-light-on-surface">Today's Follow-ups</h3>
          </div>
        </div>
        <div className="flex items-center justify-center py-8">
          <Loader className="h-6 w-6 text-light-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (followups.length === 0) {
    return (
      <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <h3 className="font-title text-title-md text-light-on-surface">Today's Follow-ups</h3>
          </div>
          <button 
            onClick={() => fetchFollowups(false)}
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
        
        <div className="text-center py-8 my-auto">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-success-container rounded-full mb-3 text-on-success-container">
            <CheckCircle className="h-6 w-6" />
          </div>
          <p className="font-title text-title-md text-light-on-surface">All caught up!</p>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">No follow-ups scheduled for today</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-title text-title-md text-light-on-surface truncate">Today's Follow-ups</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {count} lead{count !== 1 ? 's' : ''} need attention today
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {followups.length > 5 && (
              <button 
                onClick={() => setShowAll(!showAll)}
                className="font-label text-label-md text-light-primary hover:underline tabular-nums flex items-center gap-0.5"
              >
                {showAll ? 'Show Less' : `View All (${count})`}
                <ChevronRight className={`h-3.5 w-3.5 transition-transform ${showAll ? 'rotate-90' : ''}`} />
              </button>
            )}
            <button 
              onClick={() => fetchFollowups(false)}
              className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors"
              title="Refresh"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Follow-up List */}
        <div className="max-h-[460px] overflow-y-auto custom-scrollbar pr-1">
          <div className="flex flex-col gap-3">
            {displayFollowups.map((lead) => {
              const isOverdue = isFollowUpOverdue(lead.next_follow_up);
              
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
                          e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(lead.lead_name || 'L')}&background=1D4ED8&color=fff&size=64`;
                        }}
                      />
                      <div className="min-w-0">
                        <p className="font-label text-label-lg text-light-on-surface truncate group-hover:text-light-primary transition-colors">
                          {lead.lead_name}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
                          {[lead.lead_phone, lead.assigned_staff_name || getStatusLabel(lead.status)].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full font-label text-label-md ${getQualityColor(lead.lead_quality)}`}>
                        {getQualityLabel(lead.lead_quality)}
                      </span>
                      {isOverdue && (
                        <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                          Overdue
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Follow-up Time & Notes */}
                  <div className="flex flex-col gap-1">
                    <p className={`font-body text-body-sm tabular-nums ${isOverdue ? 'text-light-error' : 'text-light-primary'}`}>
                      {formatFollowUpTime(lead.next_follow_up)}
                      {isOverdue && lead.days_overdue > 0 && (
                        <span> (Overdue by {lead.days_overdue} day{lead.days_overdue !== 1 ? 's' : ''})</span>
                      )}
                    </p>
                    {lead.notes && (
                      <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                        {lead.notes}
                      </p>
                    )}
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCompleteFollowUp(lead.id);
                      }}
                      disabled={processingId === lead.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-light-secondary text-light-on-secondary hover:opacity-95 font-label text-label-md transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === lead.id ? (
                        <Loader className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle className="h-3.5 w-3.5" />
                      )}
                      Mark Done
                    </button>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedLead(expandedLead === lead.id ? null : lead.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors"
                    >
                      Reschedule
                    </button>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onFollowUpClick) {
                          onFollowUpClick(lead);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-light-primary hover:bg-light-surface-container-low font-label text-label-md transition-colors"
                    >
                      Contact
                    </button>
                  </div>
                  
                  {/* Reschedule Section */}
                  {expandedLead === lead.id && (
                    <div className="p-3 bg-light-surface-container-lowest rounded border border-light-outline-variant" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          key={`${lead.id}-${lead.next_follow_up || ''}`}
                          type="datetime-local"
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 border border-light-outline-variant rounded text-xs bg-light-surface-container-low text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary focus:border-light-primary"
                          defaultValue={toDatetimeLocal(lead.next_follow_up)}
                          min={toDatetimeLocal(new Date())}
                          id={`reschedule-${lead.id}`}
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const input = document.getElementById(`reschedule-${lead.id}`);
                            if (input && input.value) {
                              const newDate = new Date(input.value);
                              if (newDate > new Date()) {
                                handleReschedule(lead.id, newDate);
                                setExpandedLead(null);
                              } else {
                                toast.error('Please select a future date and time');
                              }
                            }
                          }}
                          disabled={processingId === lead.id}
                          className="px-3 py-1.5 bg-light-primary hover:bg-light-primary-container text-light-on-primary rounded font-label text-label-md transition-colors disabled:opacity-50"
                        >
                          {processingId === lead.id ? (
                            <Loader className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            'Update'
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedLead(null);
                          }}
                          className="p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low rounded transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      
      {/* Footer */}
      {followups.length > 0 && (
        <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
          <span className="font-body text-body-sm text-light-on-surface-variant flex items-center gap-1.5 tabular-nums">
            <Target className="h-3.5 w-3.5 text-light-primary" />
            {count} follow-up{count !== 1 ? 's' : ''} today
          </span>
          <button 
            onClick={() => {
              if (onFollowUpClick) {
                onFollowUpClick({ viewAll: true });
              }
            }}
            className="font-label text-label-md text-light-primary hover:underline flex items-center gap-0.5"
          >
            View All Leads →
          </button>
        </div>
      )}
    </div>
  );
};

// Snowflake icon for cold leads
const Snowflake = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2v20M12 2l-4 4M12 2l4 4M12 22l-4-4M12 22l4-4M4 6l16 12M4 6l4-2M4 6l-2-4M20 18l-4 2M20 18l2 4M4 18l16-12M4 18l-4-2M4 18l2 4M20 6l-4-2M20 6l2-4" />
  </svg>
);

export default FollowUpCard;