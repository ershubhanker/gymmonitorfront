import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Hash,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  CheckCircle,
  Clock,
  AlertCircle,
  Dumbbell,
  Receipt,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { parseUtcDate } from '../utils/dateUtils';

interface MemberSeed {
  member_id: number;
  member_name?: string;
  member_phone?: string;
  member_email?: string;
  member_plan?: string;
}

interface MemberPaymentHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  memberSeed: MemberSeed | null;
  currencySymbol?: string;
}

const formatIstDate = (dateVal: any): string => {
  if (!dateVal) return '—';
  const str = String(dateVal).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return dt.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const d = parseUtcDate(dateVal);
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatIstTime = (dateVal: any): string => {
  if (!dateVal) return '';
  const str = String(dateVal).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return '';
  if (str.includes('T00:00:00') || str.endsWith(' 00:00:00')) return '';
  const d = parseUtcDate(dateVal);
  if (!d || isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const classifyPayment = (payment: any) => {
  const amount = Number(payment.amount) || 0;
  const txn = String(payment.transaction_id || '').toUpperCase();
  const notes = String(payment.notes || '');
  const isRefund =
    amount < 0 ||
    /refund/i.test(notes) ||
    txn.startsWith('REF-') ||
    txn.includes('REFUND');

  if (isRefund) return { label: 'Refund', badge: 'bg-rose-100 text-rose-700', isRefund: true };
  if (txn.startsWith('ADDON-')) return { label: 'Add-On', badge: 'bg-purple-100 text-purple-700', isRefund: false };
  if (txn.startsWith('PT-') || txn.startsWith('PT_') || /pt[\s\-_]payment|personal[\s\-_]training|\bpt\b/i.test(notes)) {
    return { label: 'PT', badge: 'bg-amber-100 text-amber-800', isRefund: false };
  }
  if (/renew/i.test(notes)) return { label: 'Renewal', badge: 'bg-cyan-100 text-cyan-800', isRefund: false };
  if (txn.startsWith('PAY-') || /balance\s*(payment|collected|collection|clearance)/i.test(notes)) {
    return { label: 'Balance', badge: 'bg-indigo-100 text-indigo-700', isRefund: false };
  }
  return { label: 'Membership', badge: 'bg-blue-100 text-blue-700', isRefund: false };
};

export default function MemberPaymentHistoryModal({
  isOpen,
  onClose,
  memberSeed,
  currencySymbol = '₹',
}: MemberPaymentHistoryModalProps) {
  const [loading, setLoading] = useState(false);
  const [memberDetail, setMemberDetail] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [ptSessions, setPtSessions] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen || !memberSeed?.member_id) return;
    let cancelled = false;

    const loadMemberLedger = async () => {
      setLoading(true);
      try {
        const [memberRes, paymentsRes, ptRes] = await Promise.allSettled([
          api.get(`/gym/members/${memberSeed.member_id}`),
          api.get(`/gym/payments?member_id=${memberSeed.member_id}&limit=500`),
          api.get(`/gym/members/${memberSeed.member_id}/personal-training`),
        ]);

        if (cancelled) return;

        if (memberRes.status === 'fulfilled' && memberRes.value?.data) {
          setMemberDetail(memberRes.value.data);
        } else {
          setMemberDetail(null);
        }

        if (paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value?.data)) {
          const sorted = [...paymentsRes.value.data].sort((a, b) => {
            const ta = a.payment_date ? parseUtcDate(a.payment_date)?.getTime() || 0 : 0;
            const tb = b.payment_date ? parseUtcDate(b.payment_date)?.getTime() || 0 : 0;
            return tb - ta || (Number(b.id) || 0) - (Number(a.id) || 0);
          });
          setPaymentHistory(sorted);
        } else {
          setPaymentHistory([]);
        }

        if (ptRes.status === 'fulfilled' && Array.isArray(ptRes.value?.data)) {
          setPtSessions(ptRes.value.data);
        } else {
          setPtSessions([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadMemberLedger();
    return () => {
      cancelled = true;
    };
  }, [isOpen, memberSeed?.member_id]);

  if (!isOpen || !memberSeed) return null;

  const formatMoney = (val: any) => {
    const num = Math.abs(Number(val) || 0);
    return `${currencySymbol} ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(num)}`;
  };

  const displayName = memberDetail?.full_name || memberSeed.member_name || 'Member';
  const displayPhone = memberDetail?.phone || memberSeed.member_phone || '';
  const displayEmail = memberDetail?.email || memberSeed.member_email || '';
  const displayStatus = (memberDetail?.status || (memberDetail?.is_active ? 'active' : 'inactive') || '').toLowerCase();

  const memberships: any[] = Array.isArray(memberDetail?.memberships) && memberDetail.memberships.length > 0
    ? memberDetail.memberships
    : memberDetail?.current_membership
    ? [memberDetail.current_membership]
    : [];

  const totalInflow = paymentHistory.reduce((sum, p) => {
    const info = classifyPayment(p);
    return info.isRefund ? sum : sum + Math.max(0, Number(p.amount) || 0);
  }, 0);

  const totalRefunds = paymentHistory.reduce((sum, p) => {
    const info = classifyPayment(p);
    return info.isRefund ? sum + Math.abs(Number(p.amount) || 0) : sum;
  }, 0);

  const currentPlanBalance =
    (Number(memberDetail?.current_membership?.balance_due) || 0) +
    ptSessions.reduce((sum, pt) => sum + (Number(pt.balance_due) || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 py-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0 text-lg font-bold">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold truncate">{displayName}</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-white/15 text-blue-100 border border-white/20">
                  <Hash className="h-3 w-3" />
                  Member ID: {memberSeed.member_id}
                </span>
                {memberDetail?.member_app_id && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono bg-teal-500/20 text-teal-200 border border-teal-400/30">
                    App: {memberDetail.member_app_id}
                  </span>
                )}
                {displayStatus && (
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                      displayStatus === 'active'
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                        : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                    }`}
                  >
                    {displayStatus}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-1.5">
                {displayPhone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {displayPhone}
                  </span>
                )}
                {displayEmail && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {displayEmail}
                  </span>
                )}
                {memberDetail?.joined_date && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Joined: {formatIstDate(memberDetail.joined_date)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-gray-500">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-3" />
              <p className="text-sm font-medium">Loading member plans & payment history...</p>
            </div>
          ) : (
            <>
              {/* Quick Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-gray-200 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Total Paid</p>
                  <p className="text-lg font-bold text-emerald-600 mt-0.5">{formatMoney(totalInflow)}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Refunds</p>
                  <p className="text-lg font-bold text-rose-600 mt-0.5">{formatMoney(totalRefunds)}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Balance Due</p>
                  <p className={`text-lg font-bold mt-0.5 ${currentPlanBalance > 0 ? 'text-amber-600' : 'text-gray-800'}`}>
                    {formatMoney(currentPlanBalance)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Transactions</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{paymentHistory.length}</p>
                </div>
              </div>

              {/* Plans Taken */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-gray-900">Plans Taken</h3>
                  </div>
                  <span className="text-xs text-gray-500 font-medium">
                    {memberships.length} membership{memberships.length === 1 ? '' : 's'}
                    {ptSessions.length > 0 ? ` • ${ptSessions.length} PT` : ''}
                  </span>
                </div>

                <div className="divide-y divide-gray-100">
                  {memberships.length === 0 && ptSessions.length === 0 ? (
                    <div className="p-4 text-sm text-gray-500 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-gray-400" />
                      <span>
                        {memberSeed.member_plan && memberSeed.member_plan !== 'N/A'
                          ? `Plan: ${memberSeed.member_plan}`
                          : 'No membership plan details available.'}
                      </span>
                    </div>
                  ) : (
                    <>
                      {memberships.map((m, idx) => {
                        const planName = m.plan?.name || memberSeed.member_plan || 'Membership Plan';
                        const planPrice = m.plan?.discounted_price ?? m.plan?.price;
                        const statusStr = String(m.status || '').toLowerCase();
                        const isActivePlan = statusStr === 'active';

                        return (
                          <div key={m.id || `ms-${idx}`} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-gray-900">{planName}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                    isActivePlan
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-gray-100 text-gray-600'
                                  }`}
                                >
                                  {statusStr || 'record'}
                                </span>
                                {m.plan?.duration_days ? (
                                  <span className="text-xs text-gray-500">({m.plan.duration_days} days)</span>
                                ) : null}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-gray-600 mt-1">
                                <Calendar className="h-3.5 w-3.5 text-blue-500" />
                                <span className="font-medium">
                                  {formatIstDate(m.start_date)} → {formatIstDate(m.end_date)}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-right">
                              {planPrice !== undefined && planPrice !== null && (
                                <div>
                                  <span className="text-gray-400 block">Plan Fee</span>
                                  <span className="font-semibold text-gray-800">{formatMoney(planPrice)}</span>
                                </div>
                              )}
                              <div>
                                <span className="text-gray-400 block">Paid</span>
                                <span className="font-semibold text-emerald-600">{formatMoney(m.amount_paid || 0)}</span>
                              </div>
                              {Number(m.balance_due || 0) > 0 && (
                                <div>
                                  <span className="text-gray-400 block">Due</span>
                                  <span className="font-semibold text-amber-600">{formatMoney(m.balance_due)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {ptSessions.map((pt, idx) => (
                        <div key={pt.id || `pt-${idx}`} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-amber-50/30">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Dumbbell className="h-3.5 w-3.5 text-amber-600" />
                              <span className="font-bold text-sm text-gray-900">
                                Personal Training {pt.trainer_name ? `(${pt.trainer_name})` : ''}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 capitalize">
                                {String(pt.status || 'active').toLowerCase()}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-gray-600 mt-1">
                              <Calendar className="h-3.5 w-3.5 text-amber-500" />
                              <span className="font-medium">
                                {formatIstDate(pt.start_date)} → {formatIstDate(pt.end_date)}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-right">
                            <div>
                              <span className="text-gray-400 block">PT Fee</span>
                              <span className="font-semibold text-gray-800">{formatMoney(pt.total_amount || 0)}</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block">Paid</span>
                              <span className="font-semibold text-emerald-600">{formatMoney(pt.amount_paid || 0)}</span>
                            </div>
                            {Number(pt.balance_due || 0) > 0 && (
                              <div>
                                <span className="text-gray-400 block">Due</span>
                                <span className="font-semibold text-amber-600">{formatMoney(pt.balance_due)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>

              {/* Complete Payment History */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-gray-900">Payment History (IST)</h3>
                  </div>
                  <span className="text-xs text-gray-500 font-medium">{paymentHistory.length} entries</span>
                </div>

                {paymentHistory.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-500">
                    No payment transactions found for this member.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider border-b border-gray-100">
                        <tr>
                          <th className="px-4 py-2.5">Date & Time (IST)</th>
                          <th className="px-4 py-2.5">Amount</th>
                          <th className="px-4 py-2.5">Method</th>
                          <th className="px-4 py-2.5">Type</th>
                          <th className="px-4 py-2.5">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {paymentHistory.map((p) => {
                          const cat = classifyPayment(p);
                          const timeStr = formatIstTime(p.payment_date);
                          const txnId = p.transaction_id || `PAY-${p.id}`;

                          return (
                            <tr key={p.id || txnId} className={cat.isRefund ? 'bg-rose-50/40' : 'hover:bg-gray-50'}>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="font-semibold text-gray-900">{formatIstDate(p.payment_date)}</div>
                                {timeStr && (
                                  <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                                    <Clock className="h-3 w-3" />
                                    {timeStr}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-0.5 font-bold text-sm font-mono ${
                                    cat.isRefund ? 'text-rose-600' : 'text-emerald-600'
                                  }`}
                                >
                                  {cat.isRefund ? (
                                    <ArrowDownLeft className="h-3.5 w-3.5" />
                                  ) : (
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  )}
                                  {cat.isRefund ? '-' : '+'}
                                  {formatMoney(p.amount)}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap capitalize font-medium text-gray-700">
                                <span className="inline-flex items-center gap-1">
                                  <CreditCard className="h-3.5 w-3.5 text-gray-400" />
                                  {p.payment_method || 'N/A'}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${cat.badge}`}>
                                  {cat.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 min-w-[180px]">
                                <div className="font-mono text-[11px] text-gray-600">{txnId}</div>
                                {p.membership_plan_name && (
                                  <div className="text-[11px] text-blue-700 font-medium mt-0.5">
                                    Plan: {p.membership_plan_name}
                                  </div>
                                )}
                                {p.notes && (
                                  <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-2" title={p.notes}>
                                    {p.notes}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-white border-t border-gray-200 flex items-center justify-between">
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
            All dates & times shown in IST (Asia/Kolkata)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
