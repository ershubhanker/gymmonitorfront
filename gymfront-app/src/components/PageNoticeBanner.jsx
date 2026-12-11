// src/components/PageNoticeBanner.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, AlertTriangle, Info, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const SEVERITY_STYLES = {
  critical: {
    container: 'bg-red-50 border-red-300 text-red-900',
    icon: ShieldAlert,
    iconColor: 'text-red-600',
    badge: 'bg-white border-red-200 text-red-900',
    spamBadge: 'bg-red-600 border-red-700 text-white',
    dismissBtn: 'text-red-500 hover:text-red-700 hover:bg-red-100',
  },
  warning: {
    container: 'bg-amber-50 border-amber-300 text-amber-950',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
    badge: 'bg-white border-amber-200 text-amber-950',
    spamBadge: 'bg-red-600 border-red-700 text-white',
    dismissBtn: 'text-amber-600 hover:text-amber-800 hover:bg-amber-100',
  },
  info: {
    container: 'bg-blue-50 border-blue-300 text-blue-950',
    icon: Info,
    iconColor: 'text-blue-600',
    badge: 'bg-white border-blue-200 text-blue-950',
    spamBadge: 'bg-red-600 border-red-700 text-white',
    dismissBtn: 'text-blue-500 hover:text-blue-700 hover:bg-blue-100',
  },
};

const PageNoticeBanner = ({ page }) => {
  const { user } = useAuth();
  const [notices, setNotices] = useState([]);
  const [dismissedKeys, setDismissedKeys] = useState({});

  const getDismissKey = useCallback(
    (notice) => `page_notice_dismissed_${user?.id || 'u'}_${notice.id}_${notice.updated_at || ''}`,
    [user?.id]
  );

  useEffect(() => {
    let active = true;
    if (!page || !user?.gym_id) {
      setNotices([]);
      return;
    }

    const fetchNotices = async () => {
      try {
        const res = await api.get(`/gym/page-notices?page=${encodeURIComponent(page)}`);
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setNotices(list);
      } catch (err) {
        if (active) setNotices([]);
      }
    };

    fetchNotices();
    return () => {
      active = false;
    };
  }, [page, user?.gym_id]);

  const isNoticeDismissed = (notice) => {
    if (!notice.is_dismissible) return false;
    const key = getDismissKey(notice);
    if (dismissedKeys[key]) return true;
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  };

  const handleDismiss = (notice) => {
    const key = getDismissKey(notice);
    setDismissedKeys((prev) => ({ ...prev, [key]: true }));
    try {
      localStorage.setItem(key, '1');
    } catch {
      // ignore storage quota errors
    }
  };

  const visibleNotices = notices.filter((n) => !isNoticeDismissed(n));
  if (visibleNotices.length === 0) return null;

  return (
    <div className="space-y-3 mb-5">
      {visibleNotices.map((notice) => {
        const theme = SEVERITY_STYLES[notice.severity] || SEVERITY_STYLES.warning;
        const Icon = theme.icon;
        const hasStats =
          (notice.sent_count !== null && notice.sent_count !== undefined) ||
          (notice.delivered_count !== null && notice.delivered_count !== undefined) ||
          (notice.spam_count !== null && notice.spam_count !== undefined);

        return (
          <div
            key={notice.id}
            className={`rounded-xl border-2 p-4 shadow-sm ${theme.container}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <Icon className={`h-5 w-5 flex-shrink-0 mt-0.5 ${theme.iconColor}`} />
                <div className="flex-1 min-w-0 space-y-2">
                  {notice.title && (
                    <h4 className="font-bold text-sm sm:text-base">{notice.title}</h4>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-line">
                    {notice.message}
                  </p>

                  {hasStats && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {notice.sent_count !== null && notice.sent_count !== undefined && (
                        <span className={`inline-flex items-center px-3 py-1 rounded-lg border text-xs font-semibold ${theme.badge}`}>
                          Sent Messages: {Number(notice.sent_count).toLocaleString('en-IN')}
                        </span>
                      )}
                      {notice.delivered_count !== null && notice.delivered_count !== undefined && (
                        <span className={`inline-flex items-center px-3 py-1 rounded-lg border text-xs font-semibold ${theme.badge}`}>
                          Delivered: {Number(notice.delivered_count).toLocaleString('en-IN')}
                        </span>
                      )}
                      {notice.spam_count !== null && notice.spam_count !== undefined && (
                        <span className={`inline-flex items-center px-3 py-1 rounded-lg border text-xs font-bold ${theme.spamBadge}`}>
                          Reported SPAM: {Number(notice.spam_count).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {notice.is_dismissible && (
                <button
                  type="button"
                  onClick={() => handleDismiss(notice)}
                  className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${theme.dismissBtn}`}
                  title="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PageNoticeBanner;
