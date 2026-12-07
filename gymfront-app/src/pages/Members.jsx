// src/pages/Members.jsx - Complete updated with Plan Filter + Membership Transfer (FIXED)

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Search, Filter, Edit, Trash2, UserPlus, Download,
  ChevronLeft, ChevronRight, X, CheckCircle, XCircle,
  Clock, FileText, RefreshCw, Wifi, Loader2, WifiOff,
  FileSpreadsheet, Link, AlertTriangle, Smartphone, User,
  ArrowLeft, ArrowRight, Dumbbell, Send, MoreVertical, Eye, Layers,
  ChevronDown, Calendar, TrendingUp
} from 'lucide-react';
import MemberModal from '../components/MemberModal';
import DeviceSyncModal from '../components/attendance/DeviceSyncModal';
import MembershipTransferModal from '../components/MembershipTransferModal';
import UpgradePlanModal from '../components/UpgradePlanModal';
import toast from 'react-hot-toast';
import api, { API_BASE_URL, fetchMembersOptimized, fetchMemberStatsOptimized, resendInvoiceWhatsApp } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../context/AttendanceContext';
import { useCache, CACHE_KEYS } from '../context/CacheContext';
import MemberProfileModal from '../components/MemberProfileModal';
import BulkImportModal from '../components/BulkImportModal';
import { generateInvoicePDF, generateBulkInvoices } from '../services/api';

// Debounce hook to prevent excessive API calls
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// ============================================================
// PLAN FILTER COMPONENT
// ============================================================
const PlanFilter = ({ 
  plans, 
  selectedPlanId, 
  onSelectPlan, 
  loading,
  totalActiveMembers 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedPlan = plans.find(p => p.id === selectedPlanId);

  const getPlanDisplayName = (plan) => {
    if (!plan) return 'All Plans';
    return plan.name;
  };

  const getPlanBadgeColor = (plan) => {
    if (!plan) return 'bg-blue-100 text-blue-800';
    const colors = [
      'bg-purple-100 text-purple-800',
      'bg-green-100 text-green-800',
      'bg-orange-100 text-orange-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800',
      'bg-teal-100 text-teal-800',
      'bg-red-100 text-red-800',
      'bg-yellow-100 text-yellow-800'
    ];
    const index = (plan.id || 0) % colors.length;
    return colors[index];
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-gray-50 transition-colors text-sm ${
          selectedPlanId ? 'border-blue-400 bg-blue-50' : 'border-gray-300'
        }`}
        disabled={loading}
      >
        <Layers className="h-4 w-4 text-gray-500" />
        <span className="font-medium text-gray-700 max-w-[120px] truncate">
          {loading ? 'Loading...' : getPlanDisplayName(selectedPlan)}
        </span>
        {selectedPlanId && selectedPlan && (
          <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-medium ${getPlanBadgeColor(selectedPlan)}`}>
            {selectedPlan.member_count || 0}
          </span>
        )}
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1 w-64 max-w-[calc(100vw-2rem)] bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
          <button
            onClick={() => {
              onSelectPlan(null);
              setIsOpen(false);
            }}
            className={`w-full flex items-center justify-between px-4 py-2 text-sm hover:bg-gray-50 transition-colors border-b border-gray-100 ${
              !selectedPlanId ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'
            }`}
          >
            <span>All Plans</span>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              {totalActiveMembers || 0}
            </span>
          </button>

          {(() => {
            const activePlans = plans.filter(p => p.is_active !== false);
            if (activePlans.length === 0) {
              return (
                <div className="px-4 py-3 text-sm text-gray-500 text-center">
                  No active plans available
                </div>
              );
            }
            return (
              <div 
                className={activePlans.length > 5 ? "max-h-[210px] overflow-y-auto" : ""}
                style={{ scrollbarWidth: 'thin' }}
              >
                {activePlans.map((plan) => (
                  <button
                    key={plan.id}
                    onClick={() => {
                      onSelectPlan(plan.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                      selectedPlanId === plan.id ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        selectedPlanId === plan.id ? 'bg-blue-500' : 'bg-gray-300'
                      }`} />
                      <span className="truncate">{plan.name}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getPlanBadgeColor(plan)}`}>
                        {plan.member_count || 0}
                      </span>
                      {plan.percentage !== undefined && plan.percentage > 0 && (
                        <span className="text-xs text-gray-400">
                          {plan.percentage}%
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

// ============================================================
// DELETE CONFIRMATION MODAL COMPONENT
// ============================================================
const DeleteConfirmationModal = ({ isOpen, onClose, onConfirm, member, loading }) => {
  if (!isOpen || !member) return null;

  const hasDeviceSync = member.syncedToDevice || member.deviceUserId;
  const deviceInfo = member.deviceUserId || 'Unknown Device ID';
  
  const hasFreeze = member.freezes?.some(f => f.status === 'active') || false;
  const freezeInfo = member.freezes?.filter(f => f.status === 'active') || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full mx-4 transform transition-all">
        <div className={`flex items-center gap-3 px-5 pt-5 pb-3 border-b ${
          hasFreeze ? 'border-amber-300' : ''
        }`}>
          <div className={`h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            hasFreeze ? 'bg-amber-100' : 'bg-red-100'
          }`}>
            {hasFreeze ? (
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div>
            <h3 className={`text-base font-bold ${hasFreeze ? 'text-amber-700' : 'text-gray-900'}`}>
              {hasFreeze ? 'Cannot Delete Member' : 'Delete Member'}
            </h3>
            <p className="text-xs text-gray-500">
              {hasFreeze ? 'This member has an active freeze' : 'This action cannot be undone'}
            </p>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center gap-3">
              <img 
                src={member.avatar} 
                alt={member.fullName}
                className="h-10 w-10 rounded-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.fullName)}&background=0D9488&color=fff&size=128`;
                }}
              />
              <div>
                <p className="font-semibold text-gray-900 text-sm">{member.fullName}</p>
                <p className="text-xs text-gray-500 truncate max-w-[180px]">{member.email || member.phone}</p>
              </div>
            </div>
          </div>

          {hasFreeze && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-amber-800">Active Freeze Detected</p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    This member has an active freeze. Please cancel the freeze before deleting.
                  </p>
                  {freezeInfo.map((freeze, idx) => (
                    <div key={idx} className="mt-1 text-xs text-amber-600">
                      {freeze.freeze_type === 'medical' ? '🏥 Medical' : '📅 Regular'} Freeze: 
                      {new Date(freeze.start_date).toLocaleDateString()} - {new Date(freeze.end_date).toLocaleDateString()}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {hasDeviceSync && !hasFreeze && (
            <p className="text-xs text-yellow-600 mt-1.5 flex items-center justify-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              Synced to device: {deviceInfo}
            </p>
          )}
          
          {!hasFreeze && (
            <p className="text-xs text-gray-400 mt-1 text-center">All data will be permanently removed.</p>
          )}
        </div>

        <div className={`flex items-center justify-end gap-2 px-5 py-4 border-t rounded-b-xl ${
          hasFreeze ? 'bg-amber-50 border-amber-200' : 'bg-gray-50'
        }`}>
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 font-medium"
          >
            {hasFreeze ? 'Close' : 'Cancel'}
          </button>
          {!hasFreeze && (
            <button
              onClick={onConfirm}
              disabled={loading}
              className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-1.5 text-sm font-medium"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// INVOICE ACTION MODAL COMPONENT
// ============================================================
const InvoiceActionModal = ({ isOpen, onClose, member, onAction }) => {
  const [loading, setLoading] = useState(false);
  const [selectedAction, setSelectedAction] = useState('regenerate');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [sendWhatsapp, setSendWhatsapp] = useState(false);
  const [paymentDate, setPaymentDate] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen || !member) return null;

  const membershipId = member.activeMembership?.id || member.membershipId;
  const hasMembership = membershipId || member.membership?.id;

  const handleSubmit = async () => {
    if (!hasMembership) {
      toast.error('No active membership found for this member');
      return;
    }

    setLoading(true);
    try {
      const data = {
        membership_id: membershipId,
        regenerate: true,
        send_whatsapp: sendWhatsapp
      };

      if (paymentAmount && paymentAmount !== '') {
        data.amount_paid = parseFloat(paymentAmount);
      }
      if (discountAmount && discountAmount !== '') {
        data.discount_applied = parseFloat(discountAmount);
      }
      if (paymentMethod) {
        data.payment_method = paymentMethod;
      }
      if (paymentDate) {
        data.payment_date = paymentDate;
      }
      if (notes) {
        data.notes = notes;
      }

      await onAction('regenerate', member, data);
      onClose();
    } catch (error) {
      console.error('Error regenerating invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!hasMembership) {
      toast.error('No active membership found for this member');
      return;
    }

    if (!window.confirm(
      `Are you sure you want to delete the invoice for ${member.fullName}?\n\n` +
      `This will also delete all associated payments and cannot be undone.`
    )) {
      return;
    }

    setLoading(true);
    try {
      await onAction('delete', member);
      onClose();
    } catch (error) {
      console.error('Error deleting invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!hasMembership) {
      toast.error('No active membership found for this member');
      return;
    }

    setLoading(true);
    try {
      await onAction('resend', member);
      onClose();
    } catch (error) {
      console.error('Error resending invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Invoice Actions</h3>
            <p className="text-sm text-gray-500 truncate max-w-[200px]">{member.fullName}</p>
            {hasMembership ? (
              <p className="text-xs text-green-600">Active Membership: #{membershipId}</p>
            ) : (
              <p className="text-xs text-amber-600">No active membership</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setSelectedAction('regenerate')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedAction === 'regenerate'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Regenerate
              </button>
              <button
                onClick={() => setSelectedAction('resend')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedAction === 'resend'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Resend
              </button>
              <button
                onClick={() => setSelectedAction('delete')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedAction === 'delete'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Delete
              </button>
            </div>
          </div>

          {selectedAction === 'regenerate' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    placeholder="Enter discount"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="online">Online</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes about this correction..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none h-16"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sendWhatsapp}
                  onChange={(e) => setSendWhatsapp(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label className="text-sm text-gray-700">
                  Send invoice via WhatsApp after regeneration
                </label>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-700">
                  💡 This will regenerate the invoice with the updated details.
                  The old invoice will be replaced.
                </p>
              </div>
            </>
          )}

          {selectedAction === 'resend' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800">
                📨 This will resend the existing invoice via WhatsApp to {member.fullName}.
                No changes will be made to the invoice data.
              </p>
            </div>
          )}

          {selectedAction === 'delete' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-800 font-medium">
                ⚠️ Delete Invoice
              </p>
              <p className="text-sm text-red-700 mt-1">
                This will permanently delete the invoice and all associated payments.
                The membership will be reset with zero balance.
              </p>
              <p className="text-xs text-red-600 mt-2">
                This action cannot be undone.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          {selectedAction === 'regenerate' && (
            <button
              onClick={handleSubmit}
              disabled={loading || !hasMembership}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Regenerating...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Regenerate Invoice
                </>
              )}
            </button>
          )}
          {selectedAction === 'resend' && (
            <button
              onClick={handleResend}
              disabled={loading || !hasMembership}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Resend Invoice
                </>
              )}
            </button>
          )}
          {selectedAction === 'delete' && (
            <button
              onClick={handleDelete}
              disabled={loading || !hasMembership}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete Invoice
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// ACTION DROPDOWN COMPONENT (with Transfer added)
// ============================================================
const ActionDropdown = ({ member, onAction }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const actions = [
    { id: 'view', label: 'View Profile', icon: Eye, color: 'text-blue-600' },
    { id: 'upgrade', label: 'Upgrade Plan', icon: TrendingUp, color: 'text-emerald-600' },
    { id: 'invoice', label: 'Download Invoice', icon: FileText, color: 'text-green-600' },
    { id: 'whatsapp', label: 'Resend Invoice', icon: Send, color: 'text-blue-500' },
    { id: 'invoice_action', label: 'Invoice Actions', icon: FileText, color: 'text-amber-600' },
    { id: 'transfer', label: 'Transfer Membership', icon: ArrowRight, color: 'text-indigo-600' }, // ✅ NEW
    { id: 'sync', label: 'Sync to Device', icon: Wifi, color: 'text-purple-600' },
    { id: 'edit', label: 'Edit Member', icon: Edit, color: 'text-blue-600' },
    { id: 'delete', label: 'Delete Member', icon: Trash2, color: 'text-red-600' },
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        title="Actions"
      >
        <MoreVertical className="h-5 w-5 text-gray-500" />
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-1 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
          {actions.map((action) => (
            <button
              key={action.id}
              onClick={() => {
                setIsOpen(false);
                onAction(action.id, member);
              }}
              className={`w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${action.color}`}
            >
              <action.icon className="h-4 w-4" />
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================
// MAIN MEMBERS COMPONENT
// ============================================================
const Members = ({ initialMemberId, onMemberSelect }) => {
  const { user } = useAuth(); 
  const { devices, syncMemberToDevice, removeMemberFromDevice, refreshAllData, attendanceApi } = useAttendance();
  const { getCache, setCache, clearCache, clearCachePattern, invalidateMembersCache, invalidateCache } = useCache();
  
  // ============================================================
  // STATE
  // ============================================================
  const [membershipPlans, setMembershipPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  
  // PLAN FILTER STATE
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [planStats, setPlanStats] = useState([]);
  const [totalActiveMembers, setTotalActiveMembers] = useState(0);
  const [loadingPlanStats, setLoadingPlanStats] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const [showFilters, setShowFilters] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, newThisMonth: 0 });
  const [filters, setFilters] = useState({ 
    status: 'all', 
    plan: 'all', 
    gender: 'all',
    expiry_from: '',
    expiry_to: ''
  });
  const [showNewThisMonthOnly, setShowNewThisMonthOnly] = useState(false);
  const [showExpiryBar, setShowExpiryBar] = useState(false);

  // Quick preset helper functions for Membership Expiry
  const setExpiryPreset = useCallback((days) => {
    const today = new Date();
    const fromStr = today.toISOString().split('T')[0];
    const toDate = new Date();
    toDate.setDate(today.getDate() + days);
    const toStr = toDate.toISOString().split('T')[0];
    setFilters(prev => ({ ...prev, expiry_from: fromStr, expiry_to: toStr }));
    setShowExpiryBar(true);
    setCurrentPage(1);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
  }, [clearCachePattern]);

  const setExpiryThisMonth = useCallback(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    setFilters(prev => ({ ...prev, expiry_from: firstDay, expiry_to: lastDay }));
    setShowExpiryBar(true);
    setCurrentPage(1);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
  }, [clearCachePattern]);

  const setExpiryAlreadyExpired = useCallback(() => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const toStr = yesterday.toISOString().split('T')[0];
    setFilters(prev => ({ ...prev, expiry_from: '', expiry_to: toStr }));
    setShowExpiryBar(true);
    setCurrentPage(1);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
  }, [clearCachePattern]);
  const [downloadingInvoice, setDownloadingInvoice] = useState(null);
  const [downloadingBulk, setDownloadingBulk] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [showDeviceSyncModal, setShowDeviceSyncModal] = useState(false);
  const [selectedMemberForSync, setSelectedMemberForSync] = useState(null);
  const [showBulkDeviceSelect, setShowBulkDeviceSelect] = useState(false);
  const [selectedBulkDevice, setSelectedBulkDevice] = useState(null);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [selectedMemberForProfile, setSelectedMemberForProfile] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [totalMembersCount, setTotalMembersCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [resendingInvoice, setResendingInvoice] = useState(null);
  
  const [ptData, setPtData] = useState({});
  const [loadingPt, setLoadingPt] = useState(false);
  
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [singleMemberData, setSingleMemberData] = useState(null);
  const [showSingleMember, setShowSingleMember] = useState(false);
  const [loadingSingleMember, setLoadingSingleMember] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [showBulkLinkModal, setShowBulkLinkModal] = useState(false);
  const [linkingMembers, setLinkingMembers] = useState(false);

  // ===== MEMBERSHIP TRANSFER STATE =====
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferMember, setTransferMember] = useState(null);

  // ===== UPGRADE PLAN STATE =====
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeMember, setUpgradeMember] = useState(null);

  const [exporting, setExporting] = useState(false);
  const itemsPerPage = 50;

  const [gymDetails, setGymDetails] = useState({
    name: 'GYM MANAGEMENT SYSTEM',
    address: '',
    phone: '',
    email: '',
    currency_symbol: '₹',
  });

  const [showInvoiceActionModal, setShowInvoiceActionModal] = useState(false);
  const [selectedInvoiceMember, setSelectedInvoiceMember] = useState(null);

  // ============================================================
  // CACHE INVALIDATION
  // ============================================================
  const invalidateMemberCache = useCallback(() => {
    invalidateMembersCache();
    clearCachePattern(CACHE_KEYS.DASHBOARD_STATS);
    clearCachePattern(CACHE_KEYS.DASHBOARD_BALANCE_OVERVIEW);
    clearCachePattern(CACHE_KEYS.MEMBER_STATS);
    clearCachePattern(CACHE_KEYS.MEMBER_BALANCES);
    clearCachePattern(CACHE_KEYS.MEMBER_PT_DATA);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    invalidateCache();
  }, [invalidateMembersCache, clearCachePattern, invalidateCache]);

  // ============================================================
  // FETCH PLAN STATS
  // ============================================================
  const fetchPlanStats = useCallback(async () => {
    setLoadingPlanStats(true);
    try {
      const cacheKey = 'member_plan_stats';
      const cached = getCache(cacheKey);
      if (cached) {
        setPlanStats(cached.plans || []);
        setTotalActiveMembers(cached.total_active_members || 0);
        setLoadingPlanStats(false);
        return;
      }

      const response = await api.get('/gym/members/plan-stats');
      const data = response.data;
      setPlanStats(data.plans || []);
      setTotalActiveMembers(data.total_active_members || 0);
      setCache(cacheKey, data, 3 * 60 * 1000);
    } catch (error) {
      console.error('Error fetching plan stats:', error);
      setPlanStats([]);
      setTotalActiveMembers(0);
    } finally {
      setLoadingPlanStats(false);
    }
  }, [getCache, setCache]);

  // ============================================================
  // FETCH MEMBERSHIP PLANS
  // ============================================================
  const fetchMembershipPlans = useCallback(async () => {
    setLoadingPlans(true);
    try {
      const response = await api.get('/gym/plans?active_only=true');
      setMembershipPlans(response.data || []);
    } catch (error) {
      console.error('Error fetching membership plans:', error);
      setMembershipPlans([]);
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  // ============================================================
  // FETCH PT DATA
  // ============================================================
  const ptDataInFlightRef = useRef(null);

  const fetchPTData = useCallback(async () => {
    const cached = getCache(CACHE_KEYS.MEMBER_PT_DATA);
    if (cached) {
      setPtData(cached);
      return cached;
    }

    if (ptDataInFlightRef.current) {
      return ptDataInFlightRef.current;
    }

    setLoadingPt(true);
    ptDataInFlightRef.current = (async () => {
      try {
        const response = await api.get('/gym/members/pt-data');
        const ptMap = {};
        (response.data || []).forEach(pt => {
          ptMap[pt.member_id] = pt;
        });
        setPtData(ptMap);
        setCache(CACHE_KEYS.MEMBER_PT_DATA, ptMap, 5 * 60 * 1000);
        return ptMap;
      } catch (error) {
        console.error('Error fetching PT data:', error);
        return {};
      } finally {
        setLoadingPt(false);
        ptDataInFlightRef.current = null;
      }
    })();

    return ptDataInFlightRef.current;
  }, [getCache, setCache]);

  // ============================================================
  // FETCH SINGLE MEMBER
  // ============================================================
  const fetchSingleMember = useCallback(async (memberId) => {
    setLoadingSingleMember(true);
    try {
      const response = await api.get(`/gym/members/${memberId}`);
      const member = response.data;
      
      let avatarUrl;
      if (member.profile_image) {
        if (member.profile_image.startsWith('http')) {
          avatarUrl = member.profile_image;
        } else {
          const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
          const imagePath = member.profile_image.startsWith('/') ? member.profile_image : `/${member.profile_image}`;
          avatarUrl = `${baseUrl}${imagePath}`;
        }
      } else {
        avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.full_name)}&background=0D9488&color=fff&size=128`;
      }
      
      const transformed = {
        id: member.id,
        fullName: member.full_name,
        email: member.email || '',
        phone: member.phone,
        gender: member.gender || 'male',
        joinDate: member.joined_date,
        membership: member.current_membership?.plan?.name || 'No Plan',
        membershipId: member.current_membership?.id || null,
        membershipEndDate: member.current_membership?.end_date || null,
        membershipStatus: member.current_membership?.status || null,
        status: (member.is_active || member.status === 'active') ? 'active' : 'inactive',
        lastVisit: null,
        payments: member.memberships?.length || 0,
        avatar: avatarUrl,
        profile_image: member.profile_image,
        raw: member,
        activeMembership: member.current_membership,
        memberPayments: [],
        syncedToDevice: member.device_user_id ? true : false,
        deviceUserId: member.device_user_id || null,
      };
      
      setSingleMemberData(transformed);
      setMembers([transformed]);
      setTotalMembersCount(1);
      setTotalPages(1);
      setCurrentPage(1);
      
    } catch (error) {
      console.error('Error fetching member:', error);
      toast.error('Failed to load member details');
      setShowSingleMember(false);
      setSelectedMemberId(null);
      setSingleMemberData(null);
      fetchMembers();
    } finally {
      setLoadingSingleMember(false);
    }
  }, []);

  // ============================================================
  // FETCH STATS OPTIMIZED
  // ============================================================
  const fetchStatsOptimizedFn = useCallback(async () => {
    try {
      const cached = getCache(CACHE_KEYS.MEMBER_STATS);
      if (cached) {
        setStats(cached);
        return;
      }
      
      const statsData = await fetchMemberStatsOptimized();
      const newStats = {
        total: statsData.total_members || 0,
        active: statsData.active_members || 0,
        newThisMonth: statsData.new_this_month || 0,
      };
      setStats(newStats);
      setCache(CACHE_KEYS.MEMBER_STATS, newStats, 3 * 60 * 1000);
    } catch (error) {
      console.error('Error fetching stats (optimized):', error);
      try {
        const response = await api.get('/gym/dashboard/stats');
        const newStats = {
          total: response.data.total_members,
          active: response.data.active_members,
          newThisMonth: response.data.new_members_this_month,
        };
        setStats(newStats);
        setCache(CACHE_KEYS.MEMBER_STATS, newStats, 3 * 60 * 1000);
      } catch (fallbackError) {
        console.error('Error fetching stats (fallback):', fallbackError);
      }
    }
  }, [getCache, setCache]);

  // ============================================================
  // FETCH MEMBERS OPTIMIZED
  // ============================================================
  const fetchMembersOptimizedFn = useCallback(async (force = false) => {
    if (showSingleMember) return;
    
    setLoading(true);
    try {
      const cacheKey = `${CACHE_KEYS.MEMBERS_LIST}_${debouncedSearchTerm}_${filters.status}_${filters.gender}_${filters.expiry_from || ''}_${filters.expiry_to || ''}_${currentPage}`;
      
      const cached = force ? null : getCache(cacheKey);
      if (cached) {
        console.log('📋 Using cached members data for key:', cacheKey);
        setMembers(cached.items || []);
        setTotalMembersCount(cached.total || 0);
        setTotalPages(cached.totalPages || 0);
        setLoading(false);
        fetchPTData().catch(err => console.error('Error fetching PT data in background:', err));
        return;
      }
      
      const queryParams = new URLSearchParams({
        skip: (currentPage - 1) * itemsPerPage,
        limit: Math.min(itemsPerPage, 100),
        ...(debouncedSearchTerm && debouncedSearchTerm.trim() && { search: debouncedSearchTerm.trim() }),
        ...(filters.status !== 'all' && { status: filters.status }),
        ...(filters.expiry_from && { expiry_from: filters.expiry_from }),
        ...(filters.expiry_to && { expiry_to: filters.expiry_to }),
      });
      
      console.log('Fetching members with optimized endpoint:', queryParams.toString());
      const response = await api.get(`/gym/members/optimized?${queryParams.toString()}`);
      const data = response.data;
      
      const transformed = data.items.map(item => {
        let avatarUrl;
        if (item.profile_image) {
          if (item.profile_image.startsWith('http')) {
            avatarUrl = item.profile_image;
          } else {
            const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
            const imagePath = item.profile_image.startsWith('/') ? item.profile_image : `/${item.profile_image}`;
            avatarUrl = `${baseUrl}${imagePath}`;
          }
        } else {
          avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.full_name)}&background=0D9488&color=fff&size=128`;
        }
        
        return {
          id: item.id,
          fullName: item.full_name,
          email: item.email || '',
          phone: item.phone,
          gender: item.gender || 'male',
          joinDate: item.join_date,
          membership: item.membership?.plan_name || 'No Plan',
          membershipId: item.membership?.id || null,
          membershipEndDate: item.membership?.end_date || null,
          membershipStatus: item.membership?.status || null,
          status: item.status || 'inactive',
          lastVisit: null,
          payments: 0,
          avatar: avatarUrl,
          profile_image: item.profile_image,
          membershipData: item.membership,
          current_membership: item.membership,
          raw: {
            id: item.id,
            full_name: item.full_name,
            email: item.email || '',
            phone: item.phone,
            gender: item.gender || 'male',
            joined_date: item.join_date,
            is_active: item.is_active,
            profile_image: item.profile_image,
            membership: item.membership,
            current_membership: item.membership,
          },
          activeMembership: item.membership ? {
            id: item.membership.id,
            plan: { name: item.membership.plan_name },
            end_date: item.membership.end_date,
            status: item.membership.status,
          } : null,
          memberPayments: [],
          syncedToDevice: item.synced_to_device || false,
          deviceUserId: item.device_user_id || null,
        };
      });
  
      const result = {
        items: transformed,
        total: data.total || 0,
        totalPages: data.total_pages || 0
      };
      
      setCache(cacheKey, result, 2 * 60 * 1000);
      
      setMembers(transformed);
      setTotalMembersCount(data.total || 0);
      setTotalPages(data.total_pages || 0);
      setLoading(false);
      
      // Fetch PT data asynchronously in the background so table rendering is instant
      fetchPTData().catch(err => console.error('Error fetching PT data in background:', err));
      
    } catch (error) {
      console.error('Error fetching members (optimized):', error);
      toast.error('Failed to fetch members');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchTerm, filters.status, filters.gender, filters.expiry_from, filters.expiry_to, currentPage, itemsPerPage, showSingleMember, fetchPTData, getCache, setCache]);

  // ============================================================
  // FETCH MEMBERS BY PLAN
  // ============================================================
  const fetchMembersByPlan = useCallback(async (planId) => {
    if (!planId) {
      fetchMembers(true);
      return;
    }

    setLoading(true);
    try {
      const cacheKey = `members_by_plan_${planId}`;
      const cached = getCache(cacheKey);
      if (cached) {
        setMembers(cached.members || []);
        setTotalMembersCount(cached.members?.length || 0);
        setTotalPages(Math.ceil((cached.members?.length || 0) / itemsPerPage));
        setLoading(false);
        return;
      }

      const response = await api.get(`/gym/members/by-plan?plan_id=${planId}`);
      const data = response.data;
      
      if (data.plan_stats) {
        setPlanStats(data.plan_stats);
        const total = data.plan_stats.reduce((sum, p) => sum + (p.member_count || 0), 0);
        setTotalActiveMembers(total);
      }

      const transformedMembers = (data.members || []).map(item => {
        let avatarUrl = item.avatar;
        if (!avatarUrl) {
          avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.full_name)}&background=0D9488&color=fff&size=128`;
        }
        
        return {
          id: item.id,
          fullName: item.full_name,
          email: item.email || '',
          phone: item.phone,
          gender: item.gender || 'male',
          joinDate: item.join_date,
          membership: item.membership?.plan_name || 'No Plan',
          membershipId: item.membership?.id || null,
          membershipEndDate: item.membership?.end_date || null,
          membershipStatus: item.membership?.status || null,
          status: item.status || (item.is_active ? 'active' : 'inactive'),
          lastVisit: null,
          payments: 0,
          avatar: avatarUrl,
          profile_image: item.profile_image,
          raw: {
            id: item.id,
            full_name: item.full_name,
            email: item.email || '',
            phone: item.phone,
            gender: item.gender || 'male',
            joined_date: item.join_date,
            is_active: item.is_active,
            profile_image: item.profile_image,
          },
          activeMembership: item.membership ? {
            id: item.membership.id,
            plan_id: item.membership.plan_id,
            plan: { name: item.membership.plan_name },
            end_date: item.membership.end_date,
            status: item.membership.status,
          } : null,
          memberPayments: [],
          syncedToDevice: item.synced_to_device || false,
          deviceUserId: item.device_user_id || null,
        };
      });

      setCache(cacheKey, { members: transformedMembers }, 2 * 60 * 1000);
      
      setMembers(transformedMembers);
      setTotalMembersCount(transformedMembers.length);
      setTotalPages(Math.ceil(transformedMembers.length / itemsPerPage));
      setCurrentPage(1);
      setLoading(false);
      
      fetchPTData().catch(err => console.error('Error fetching PT data in background:', err));
      
    } catch (error) {
      console.error('Error fetching members by plan:', error);
      toast.error('Failed to fetch members for this plan');
      setMembers([]);
      setTotalMembersCount(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [fetchPTData, getCache, setCache, itemsPerPage]);

  // ============================================================
  // FETCH MEMBERS LEGACY
  // ============================================================
  const fetchMembersLegacy = useCallback(async () => {
    if (showSingleMember) return;
    
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('limit', '10000');
      
      if (debouncedSearchTerm && !showNewThisMonthOnly) {
        params.append('search', debouncedSearchTerm);
      }
      
      if (filters.status !== 'all') {
        params.append('status', filters.status);
      }

      if (filters.expiry_from) {
        params.append('expiry_from', filters.expiry_from);
      }
      if (filters.expiry_to) {
        params.append('expiry_to', filters.expiry_to);
      }

      const [membersRes, deviceIdsRes] = await Promise.all([
        api.get(`/gym/members?${params.toString()}`),
        api.get('/attendance/members/device-ids').catch(() => ({ data: [] })),
      ]);

      const deviceIdMap = {};
      (deviceIdsRes.data || []).forEach(entry => {
        if (entry.device_user_id) {
          deviceIdMap[entry.member_id] = entry.device_user_id;
        }
      });

      const transformed = (membersRes.data || []).map(member => {
        const activeMembership = member.current_membership || (member.memberships && member.memberships[0]) || null;
        const memberPayments = member.payments || [];
        const paymentCount = memberPayments.length;
      
        let avatarUrl;
        if (member.profile_image) {
          if (member.profile_image.startsWith('http')) {
            avatarUrl = member.profile_image;
          } else {
            const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
            const imagePath = member.profile_image.startsWith('/') ? member.profile_image : `/${member.profile_image}`;
            avatarUrl = `${baseUrl}${imagePath}`;
          }
        } else {
          avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.full_name)}&background=0D9488&color=fff&size=128`;
        }
      
        const deviceUserId = member.device_user_id || deviceIdMap[member.id] || null;
      
        return {
          id: member.id,
          fullName: member.full_name,
          email: member.email || '',
          phone: member.phone,
          gender: member.gender || 'male',
          joinDate: member.joined_date,
          membership: activeMembership?.plan?.name || 'No Plan',
          membershipId: activeMembership?.id || null,
          membershipEndDate: activeMembership?.end_date || null,
          membershipStatus: activeMembership?.status || null,
          status: (member.is_active || member.status === 'active') ? 'active' : 'inactive',
          lastVisit: member.last_visit || null,
          payments: paymentCount,
          avatar: avatarUrl,
          profile_image: member.profile_image,
          raw: member,
          activeMembership: activeMembership,
          memberPayments: memberPayments,
          syncedToDevice: !!deviceUserId,
          deviceUserId: deviceUserId,
        };
      });

      setMembers(transformed);
      setTotalMembersCount(transformed.length);
      setTotalPages(Math.ceil(transformed.length / itemsPerPage));
      setLoading(false);
      
      fetchPTData().catch(err => console.error('Error fetching PT data in background:', err));
      
    } catch (error) {
      console.error('Error fetching members:', error.response?.data || error.message);
      toast.error('Failed to fetch members');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchTerm, filters.status, filters.expiry_from, filters.expiry_to, showNewThisMonthOnly, itemsPerPage, showSingleMember, fetchPTData]);

  // ============================================================
  // MAIN FETCH FUNCTION
  // ============================================================
  const fetchMembers = useCallback(async (force = false) => {
    if (showSingleMember && singleMemberData) {
      setMembers([singleMemberData]);
      setTotalMembersCount(1);
      setTotalPages(1);
      return;
    }
    
    if (selectedPlanId) {
      await fetchMembersByPlan(selectedPlanId);
      return;
    }
    
    try {
      await fetchMembersOptimizedFn(force);
    } catch (error) {
      console.log('Optimized fetch failed, falling back to legacy...');
      await fetchMembersLegacy();
    }
  }, [fetchMembersOptimizedFn, fetchMembersLegacy, showSingleMember, singleMemberData, selectedPlanId, fetchMembersByPlan]);

  // ============================================================
  // HANDLE PLAN SELECTION
  // ============================================================
  const handlePlanSelect = (planId) => {
    if (showSingleMember) {
      handleBackToAllMembers();
    }
    
    setSelectedPlanId(planId);
    setCurrentPage(1);
    
    if (planId === null) {
      clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
      clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
      fetchMembers(true);
    } else {
      clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
      fetchMembersByPlan(planId);
    }
  };

  // ============================================================
  // HANDLE BACK TO ALL MEMBERS
  // ============================================================
  const handleBackToAllMembers = () => {
    setShowSingleMember(false);
    setSelectedMemberId(null);
    setSingleMemberData(null);
    if (onMemberSelect) {
      onMemberSelect(null);
    }
    setCurrentPage(1);
    setSelectedPlanId(null);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    fetchMembers();
  };

  const fetchStats = useCallback(async () => {
    try {
      await fetchStatsOptimizedFn();
    } catch (error) {
      console.log('Optimized stats fetch failed, falling back to legacy...');
      try {
        const response = await api.get('/gym/dashboard/stats');
        setStats({
          total: response.data.total_members,
          active: response.data.active_members,
          newThisMonth: response.data.new_members_this_month,
        });
      } catch (fallbackError) {
        console.error('Error fetching stats (fallback):', fallbackError);
      }
    }
  }, [fetchStatsOptimizedFn]);

  const fetchGymDetails = async () => {
    try {
      const response = await api.get('/gym/my-gym');
      setGymDetails({
        name: response.data.name || 'GYM MANAGEMENT SYSTEM',
        address: response.data.address || '',
        phone: response.data.phone || '',
        email: response.data.email || '',
        currency_symbol: '₹',
      });
    } catch (error) {
      console.error('Error fetching gym details:', error);
    }
  };

  // ============================================================
  // EFFECTS
  // ============================================================
  useEffect(() => {
    fetchStats();
    fetchGymDetails();
    fetchPTData();
    fetchMembershipPlans();
    fetchPlanStats();
  }, []);

  useEffect(() => {
    if (!showSingleMember && !selectedPlanId) {
      fetchMembers();
    } else if (showSingleMember && singleMemberData) {
      setMembers([singleMemberData]);
      setTotalMembersCount(1);
      setTotalPages(1);
    }
  }, [debouncedSearchTerm, filters.status, filters.gender, filters.expiry_from, filters.expiry_to, currentPage, showSingleMember, singleMemberData, selectedPlanId]);

  // ============================================================
  // FILTER HANDLERS
  // ============================================================
  const handleFilterAll = () => {
    if (showSingleMember) handleBackToAllMembers();
    setFilters({ ...filters, status: 'all' });
    setShowNewThisMonthOnly(false);
    setSearchTerm('');
    setCurrentPage(1);
    setSelectedPlanId(null);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    fetchMembers(true);
  };

  const handleFilterActive = () => {
    if (showSingleMember) handleBackToAllMembers();
    setFilters({ ...filters, status: 'active' });
    setShowNewThisMonthOnly(false);
    setSearchTerm('');
    setCurrentPage(1);
    setSelectedPlanId(null);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    fetchMembers(true);
  };

  const handleFilterInactive = () => {
    if (showSingleMember) handleBackToAllMembers();
    setFilters({ ...filters, status: 'inactive' });
    setShowNewThisMonthOnly(false);
    setSearchTerm('');
    setCurrentPage(1);
    setSelectedPlanId(null);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    fetchMembers(true);
  };

  const handleFilterNewThisMonth = () => {
    if (showSingleMember) handleBackToAllMembers();
    setFilters({ ...filters, status: 'all' });
    setShowNewThisMonthOnly(true);
    setSearchTerm('');
    setCurrentPage(1);
    setSelectedPlanId(null);
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    fetchMembers(true);
  };

  // ============================================================
  // HANDLE INVOICE ACTIONS
  // ============================================================
  const handleInvoiceAction = async (action, member, data) => {
    const membershipId = member.activeMembership?.id || member.membershipId || member.membership?.id;
    const memberId = member.id;

    if (!membershipId) {
      toast.error('No active membership found for this member');
      return;
    }

    try {
      if (action === 'regenerate') {
        const response = await api.put(
          `/gym/members/${memberId}/memberships/${membershipId}/invoice`,
          data
        );
        
        if (response.data.success) {
          toast.success(response.data.message || 'Invoice regenerated successfully!');
          if (response.data.changes_made && response.data.changes_made.length > 0) {
            console.log('Changes made:', response.data.changes_made.join(', '));
          }
          await fetchMembers(true);
          await fetchStats();
          invalidateMemberCache();
        } else {
          toast.error(response.data.error || 'Failed to regenerate invoice');
        }
      } else if (action === 'delete') {
        const response = await api.delete(
          `/gym/members/${memberId}/memberships/${membershipId}/invoice`
        );
        
        if (response.data.success) {
          toast.success(response.data.message || 'Invoice deleted successfully!');
          await fetchMembers(true);
          await fetchStats();
          invalidateMemberCache();
        } else {
          toast.error(response.data.error || 'Failed to delete invoice');
        }
      } else if (action === 'resend') {
        const response = await api.post(
          `/gym/members/${memberId}/memberships/${membershipId}/invoice/resend`
        );
        
        if (response.data.success) {
          toast.success(response.data.message || 'Invoice resent successfully!');
        } else {
          toast.error(response.data.error || 'Failed to resend invoice');
        }
      }
    } catch (error) {
      console.error('Invoice action error:', error);
      toast.error(error.response?.data?.detail || 'Failed to perform invoice action');
    }
  };

  // ============================================================
  // HANDLE ACTION DROPDOWN
  // ============================================================
  const handleAction = (actionId, member) => {
    switch(actionId) {
      case 'view':
        openProfileModal(member);
        break;
      case 'upgrade':
        setUpgradeMember(member.raw || member);
        setShowUpgradeModal(true);
        break;
      case 'invoice':
        handleDownloadInvoice(member);
        break;
      case 'whatsapp':
        handleResendInvoiceWhatsApp(member);
        break;
      case 'invoice_action':
        setSelectedInvoiceMember(member);
        setShowInvoiceActionModal(true);
        break;
      case 'transfer':
        // Open the profile modal — the transfer button lives inside it,
        // and staff get full context before confirming.
        openProfileModal(member);
        break;
      case 'sync':
        const memberForSync = {
          id: member.id,
          full_name: member.fullName,
          fullName: member.fullName,
          phone: member.phone,
          email: member.email || '',
          device_user_id: member.deviceUserId || null,
          deviceUserId: member.deviceUserId || null,
          syncedToDevice: member.syncedToDevice || false,
          membership: member.membership,
          status: member.status,
          joinDate: member.joinDate,
          avatar: member.avatar,
          raw: member.raw || member
        };
        openDeviceSyncModal(memberForSync);
        break;
      case 'edit':
        openEditModal(member);
        break;
      case 'delete':
        handleDeleteClick(member);
        break;
      default:
        break;
    }
  };

  // ============================================================
  // HANDLE RESEND INVOICE VIA WHATSAPP
  // ============================================================
  const handleResendInvoiceWhatsApp = async (member) => {
    if (!member.phone && !member.email) {
      toast.error('Member has neither phone number nor email to send invoice');
      return;
    }

    setResendingInvoice(member.id);
    const targetChannel = member.phone && member.email ? 'WhatsApp & Email' : member.email ? 'Email' : 'WhatsApp';
    toast.loading(`Sending invoice to ${member.fullName} via ${targetChannel}...`, { id: 'resend-invoice' });

    try {
      const result = await resendInvoiceWhatsApp(member.id);
      toast.dismiss('resend-invoice');

      if (result.success) {
        const emailSent = Boolean(result.email_sent);
        const whatsappSent = Boolean(result.whatsapp_sent);
        let channelText = 'Email';
        if (whatsappSent && emailSent) {
          channelText = 'WhatsApp & Email';
        } else if (whatsappSent) {
          channelText = 'WhatsApp';
        }
        toast.success(`✅ Invoice sent to ${member.fullName} via ${channelText}!`);
      } else {
        toast.error(result.error || 'Failed to send invoice');
      }
    } catch (error) {
      toast.dismiss('resend-invoice');
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to send invoice';
      toast.error(`❌ ${errorMsg}`);
      console.error('Error resending invoice:', error);
    } finally {
      setResendingInvoice(null);
    }
  };

  // ============================================================
  // DELETE FUNCTIONS
  // ============================================================
  const handleDeleteClick = (member) => {
    setMemberToDelete(member);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    
    setDeleting(true);
    try {
      console.log('Deleting member with ID:', memberToDelete.id);
      
      const response = await api.delete(`/gym/members/${memberToDelete.id}`);
      
      console.log('Delete response:', response.data);
      
      if (response.data.removed_from_devices > 0) {
        toast.success(
          `✅ Member deleted successfully!\n\n` +
          `Removed from ${response.data.removed_from_devices} device(s).\n` +
          `The device will sync within 3 seconds.`,
          { duration: 5000 }
        );
      } else if (response.data.device_user_id) {
        toast(
          `⚠️ Member deleted but not removed from devices.\n\n` +
          `The member had a device ID (${response.data.device_user_id}) but no active devices were found.`,
          { duration: 5000 }
        );
      } else {
        toast.success('Member deleted successfully! (No device sync needed)');
      }
      
      invalidateMemberCache();
      clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
      clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
      
      if (showSingleMember) {
        handleBackToAllMembers();
      } else {
        setMembers(prev => prev.filter(m => m.id !== memberToDelete.id));
        setSelectedMembers(prev => prev.filter(id => id !== memberToDelete.id));
        fetchStats();
        fetchPlanStats();
      }
      
      refreshAllData();

      window.dispatchEvent(new CustomEvent('memberDeleted', { detail: { memberId: memberToDelete.id } }));
      
      setShowDeleteModal(false);
      setMemberToDelete(null);
      
    } catch (error) {
      console.error('Delete error:', error);
      
      if (error.response) {
        if (error.response.status === 400 && error.response.data?.detail?.message === "Cannot delete member with active freeze") {
          const freezeInfo = error.response.data.detail.freezes || [];
          let freezeDetails = freezeInfo.map(f => 
            `• ${f.freeze_type.charAt(0).toUpperCase() + f.freeze_type.slice(1)} Freeze: ${new Date(f.start_date).toLocaleDateString()} to ${new Date(f.end_date).toLocaleDateString()}`
          ).join('\n');
          
          toast.error(
            (t) => (
              <div className="max-w-sm">
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                  </div>
                  <div>
                    <p className="font-bold text-red-700">Cannot Delete Member</p>
                    <p className="text-sm text-gray-700 mt-1">{memberToDelete.fullName} has an active freeze.</p>
                    {freezeDetails && (
                      <div className="mt-2 text-xs text-gray-600 bg-gray-50 rounded-lg p-2">
                        <p className="font-medium">Active Freeze:</p>
                        <pre className="whitespace-pre-wrap">{freezeDetails}</pre>
                      </div>
                    )}
                    <button
                      onClick={() => toast.dismiss(t.id)}
                      className="mt-3 px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700"
                    >
                      Got it
                    </button>
                  </div>
                </div>
              </div>
            ),
            { duration: 8000, id: 'freeze-error' }
          );
          
          setShowDeleteModal(false);
          setMemberToDelete(null);
          return;
        }
        
        toast.error(error.response?.data?.detail || 'Failed to delete member');
      } else {
        toast.error('Network error. Please check your connection.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedMembers.length === 0) return;
    
    const hasDeviceSync = selectedMembers.some(id => {
      const member = members.find(m => m.id === id);
      return member?.syncedToDevice || member?.deviceUserId;
    });
    
    const message = hasDeviceSync
      ? `⚠️ You are about to delete ${selectedMembers.length} members. Some of them are synced to attendance devices and will be automatically removed.\n\nAre you sure you want to continue?`
      : `Are you sure you want to delete ${selectedMembers.length} members?`;
    
    if (!window.confirm(message)) return;
    
    try {
      const deletedIds = [...selectedMembers];
      await Promise.all(deletedIds.map(id => api.delete(`/gym/members/${id}`)));
      setMembers(members.filter(m => !deletedIds.includes(m.id)));
      setSelectedMembers([]);
      fetchStats();
      fetchPlanStats();
      invalidateMemberCache();
      clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
      clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);

      window.dispatchEvent(new CustomEvent('memberDeleted', { detail: { memberIds: deletedIds } }));

      toast.success(`${deletedIds.length} members deleted successfully!`);
    } catch (error) {
      toast.error('Failed to delete some members');
    }
  };

  // ============================================================
  // HANDLE ADD/UPDATE MEMBER
  // ============================================================
  const handleAddMember = async (memberData) => {
    console.log('📥 MemberModal sending data:', memberData);
    
    const { 
      plan_id, 
      membership_start_date, 
      payment_method, 
      amount_paid, 
      discount_applied, 
      custom_due_date,
      payment_date,
      pt_data,
      ...memberFields 
    } = memberData;
  
    let memberResponse;
    let createdMember = null;
    let hasError = false;
    let membershipCreated = false;
    
    try {
      memberResponse = await api.post('/gym/members', memberFields);
      createdMember = memberResponse.data;
      console.log('✅ Member created:', createdMember);
    } catch (error) {
      if (error.response?.status === 409) {
        toast.error(error.response.data.detail, { duration: 5000 });
      } else {
        toast.error(error.response?.data?.detail || 'Failed to add member');
      }
      throw error;
    }
  
    const memberId = createdMember.id;
  
    if (plan_id && membership_start_date && memberId) {
      try {
        const paidAmount = amount_paid ? parseFloat(amount_paid) : 0;
        const discount = discount_applied ? parseFloat(discount_applied) : 0;
        
        console.log('💰 New member payment amount:', paidAmount);
        console.log('💰 New member discount:', discount);
        
        let dueDate = null;
        if (custom_due_date && custom_due_date !== 'null' && custom_due_date !== 'None' && custom_due_date.trim() !== '') {
          dueDate = custom_due_date.trim();
        }
        
        const membershipPayload = {
          member_id: memberId,
          plan_id: parseInt(plan_id),
          start_date: membership_start_date,
          amount_paid: paidAmount,
          discount_applied: discount,
          payment_method: payment_method || 'cash',
          payment_date: payment_date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
        };
        
        if (dueDate) {
          membershipPayload.custom_due_date = dueDate;
        }
        
        console.log('📤 Membership payload:', membershipPayload);
        
        const membershipResponse = await api.post('/gym/memberships', membershipPayload);
        membershipCreated = true;
        console.log('✅ Membership created with payment:', membershipResponse.data);
        
        window.dispatchEvent(new CustomEvent('paymentAdded'));
        window.dispatchEvent(new CustomEvent('paymentUpdated'));
        
      } catch (membershipError) {
        console.error('Membership creation error:', membershipError);
        hasError = true;
        toast.error(`Member added but membership assignment failed. Please assign membership manually.`);
        return createdMember;
      }
    }
  
    if (pt_data && pt_data.trainer_id && !hasError) {
      try {
        const ptPayload = {
          member_id: memberId,
          trainer_id: parseInt(pt_data.trainer_id),
          start_date: pt_data.start_date,
          end_date: pt_data.end_date,
          session_time: pt_data.session_time,
          session_days: pt_data.session_days || '[]',
          total_amount: pt_data.total_amount ? parseFloat(pt_data.total_amount) : null,
          discount_applied: pt_data.discount_applied ? parseFloat(pt_data.discount_applied) : 0,
          amount_paid: pt_data.amount_paid ? parseFloat(pt_data.amount_paid) : 0,
          notes: pt_data.notes || null,
          payment_method: pt_data.payment_method || 'cash',
          payment_date: pt_data.payment_date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
        };
        
        console.log('📤 Creating personal training session:', ptPayload);
        await api.post('/gym/personal-training', ptPayload);
        console.log('✅ Personal training session created');
        toast.success('Personal training session added!');

        if (ptPayload.amount_paid > 0) {
          window.dispatchEvent(new CustomEvent('paymentAdded'));
          window.dispatchEvent(new CustomEvent('paymentUpdated'));
        }
      } catch (ptError) {
        console.error('Error creating PT session:', ptError);
        toast('Member added but personal training session could not be created.');
      }
    }
  
    setCurrentPage(1);
    invalidateMemberCache();
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    
    await fetchMembers(true);
    fetchStats();
    fetchPlanStats();
    setIsModalOpen(false);

    window.dispatchEvent(new CustomEvent('memberAdded', { detail: { member: createdMember } }));
    
    if (!hasError) {
      if (membershipCreated) {
        const paidAmount = amount_paid ? parseFloat(amount_paid) : 0;
        if (paidAmount > 0) {
          toast.success(`✅ ${createdMember.full_name} added successfully with ₹${paidAmount} payment!`);
        } else {
          toast.success(`✅ ${createdMember.full_name} added successfully!`);
        }
      } else {
        toast.success(`✅ ${createdMember.full_name} added successfully!`);
      }
    }
    
    return createdMember;
  };

  const handleUpdateMember = async (memberData) => {
    const {
      plan_id, 
      membership_start_date, 
      payment_method, 
      amount_paid,
      discount_applied,
      renew_membership,
      current_membership_id,
      payment_date,
      pt_data,
      ...memberFields
    } = memberData;

    console.log('📤 handleUpdateMember - Received data:', memberData);
    console.log('💰 amount_paid received:', amount_paid);
    console.log('🔄 renew_membership:', renew_membership);
    console.log('📅 payment_date received:', payment_date);

    let hasError = false;
    let memberId = selectedMember?.id;

    try {
      await api.put(`/gym/members/${memberId}`, memberFields);
      console.log('✅ Member details updated');
    } catch (error) {
      console.error('Member update error:', error);
      toast.error(error.response?.data?.detail || 'Failed to update member details');
      throw error;
    }

    if (renew_membership && plan_id && membership_start_date) {
      try {
        const paidAmount = amount_paid ? parseFloat(amount_paid) : 0;
        const discount = discount_applied ? parseFloat(discount_applied) : 0;
        
        console.log('💰 Final payment amount for renewal:', paidAmount);
        console.log('💰 Discount for renewal:', discount);
        
        const selectedPlan = membershipPlans.find(p => String(p.id) === String(plan_id));
        if (selectedPlan) {
          const planPrice = selectedPlan.discounted_price || selectedPlan.price;
          console.log('📊 Plan price:', planPrice);
          console.log('📊 Final amount after discount:', planPrice - discount);
          console.log('📊 Amount paid:', paidAmount);
          console.log('📊 Balance due:', Math.max(0, (planPrice - discount) - paidAmount));
        }
        
        const membershipPayload = {
          member_id: memberId,
          plan_id: parseInt(plan_id),
          start_date: membership_start_date,
          amount_paid: paidAmount,
          discount_applied: discount,
          payment_method: payment_method || 'cash',
          current_membership_id: current_membership_id || null,
          is_renewal: true,
          payment_date: payment_date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
        };
        
        console.log('📤 Membership renewal payload:', membershipPayload);
        
        const membershipResponse = await api.post('/gym/memberships', membershipPayload);
        console.log('✅ Membership renewed:', membershipResponse.data);
        
        window.dispatchEvent(new CustomEvent('paymentAdded'));
        window.dispatchEvent(new CustomEvent('paymentUpdated'));
        
        if (paidAmount > 0) {
          toast.success(`✅ Membership renewed successfully with ₹${paidAmount} payment!`);
        } else {
          toast.warning('⚠️ Membership renewed but no payment was recorded.');
        }
        
        const renewalSyncDevice = devices.find(d => d.is_active);
        if (memberId && renewalSyncDevice) {
          setTimeout(async () => {
            const result = await syncMemberToDevice(
              renewalSyncDevice.id,
              { id: memberId, ...memberFields, enroll_finger: false },
              { silent: true, enroll_finger: false }
            );
            if (!result?.success) {
              console.warn('Background device sync skipped/failed (no alert shown):', result?.error);
            }
          }, 1500);
        }
        
      } catch (err) {
        console.error('Membership renewal error:', err);
        hasError = true;
        toast.error(`Details saved but membership renewal failed. Please assign membership manually.`);
      }
    }

    if (pt_data && pt_data.trainer_id) {
      try {
        const existingPtResponse = await api.get(`/gym/members/${memberId}/personal-training`);
        const existingPtSessions = existingPtResponse.data || [];
        const activePt = existingPtSessions.find(s => s.status === 'active' || s.status === 'pending');
        
        const ptPayload = {
          member_id: memberId,
          trainer_id: parseInt(pt_data.trainer_id),
          start_date: pt_data.start_date,
          end_date: pt_data.end_date,
          session_time: pt_data.session_time,
          session_days: pt_data.session_days || '[]',
          total_amount: pt_data.total_amount ? parseFloat(pt_data.total_amount) : null,
          discount_applied: pt_data.discount_applied ? parseFloat(pt_data.discount_applied) : 0,
          amount_paid: pt_data.amount_paid ? parseFloat(pt_data.amount_paid) : 0,
          notes: pt_data.notes || null,
          payment_method: pt_data.payment_method || 'cash',
          payment_date: pt_data.payment_date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
        };
        
        console.log('📤 Creating/Updating PT session:', ptPayload);
        
        if (activePt) {
          await api.put(`/gym/personal-training/${activePt.id}`, ptPayload);
          console.log('✅ PT session updated:', activePt.id);
          toast.success('Personal training session updated!');
        } else {
          await api.post('/gym/personal-training', ptPayload);
          console.log('✅ New PT session created');
          toast.success('Personal training session added!');
        }

        if (ptPayload.amount_paid > 0) {
          window.dispatchEvent(new CustomEvent('paymentAdded'));
          window.dispatchEvent(new CustomEvent('paymentUpdated'));
        }
      } catch (ptError) {
        console.error('Error updating PT session:', ptError);
        toast.error('Failed to update personal training session');
        hasError = true;
      }
    }

    invalidateMemberCache();
    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
    
    await fetchMembers(true);
    fetchStats();
    fetchPlanStats();
    setIsModalOpen(false);

    window.dispatchEvent(new CustomEvent('memberUpdated', { detail: { memberId } }));
    
    if (!hasError) {
      toast.success('Member updated successfully!');
    }
    return { id: memberId };
  };

  // ============================================================
  // SYNC FUNCTIONS
  // ============================================================
  const syncMemberToBridge = async (memberId) => {
    try {
      const response = await api.post(`/gym/members/${memberId}/sync-to-bridge`);
      if (response.data.success) {
        console.log('✅ Member synced to bridge:', response.data);
        return true;
      } else {
        console.warn('⚠️ Bridge sync response:', response.data);
        return false;
      }
    } catch (error) {
      console.warn('⚠️ Failed to sync member to bridge:', error);
      return false;
    }
  };

  // ============================================================
  // EXPORT FUNCTION
  // ============================================================
  const handleExport = async () => {
    setExporting(true);
    const toastId = toast.loading('Fetching all members for export...');
    
    try {
      const allMembersResponse = await api.get('/gym/members?limit=10000');
      const allMembers = allMembersResponse.data || [];
      
      toast.loading(`Exporting ${allMembers.length} members...`, { id: toastId });
      
      const balancesResponse = await api.get('/gym/members/balances');
      const balancesMap = new Map();
      balancesResponse.data.forEach(balance => {
        balancesMap.set(balance.member_id, balance);
      });
      
      const ptDataResponse = await api.get('/gym/members/pt-data');
      const ptMap = {};
      ptDataResponse.data.forEach(pt => {
        ptMap[pt.member_id] = pt;
      });

      const csvRows = [
        [
          'Member ID', 'Name', 'Email', 'Phone', 'Gender',
          'Membership Plan', 'Status', 'Join Date', 'Membership Expiry Date', 'Payments Count',
          'Plan Amount (₹)', 'Amount Paid (₹)', 'Pending Balance (₹)',
          'Payment Status', 'Next Payment Date', 'Last Payment Date',
          'Device User ID', 'Synced to Device', 'Personal Training',
          'PT Total (₹)', 'PT Paid (₹)', 'PT Balance (₹)'
        ]
      ];

      for (const member of allMembers) {
        const balance = balancesMap.get(member.id);
        const ptInfo = ptMap[member.id];
        
        const fullName = member.full_name || member.fullName || 'Unknown';
        const email = member.email || '';
        const phone = member.phone || '';
        const gender = member.gender || 'Not specified';
        const membership = member.membership || member.current_membership?.plan?.name || 'No Plan';
        const status = member.status || member.is_active ? 'active' : 'inactive';
        const joinDate = member.join_date || member.joined_date || '';
        const membershipExpiryDate = member.current_membership?.end_date || member.membership_end_date || '';
        const payments = member.payments || member.payment_count || 0;
        const deviceUserId = member.device_user_id || member.deviceUserId || '';
        const syncedToDevice = member.synced_to_device || member.syncedToDevice || false;
        
        csvRows.push([
          member.id || '',
          fullName,
          email,
          phone,
          gender,
          membership,
          status,
          joinDate,
          membershipExpiryDate,
          payments,
          balance ? balance.total_amount : '0',
          balance ? balance.amount_paid : '0',
          balance ? balance.balance_due : '0',
          balance ? balance.payment_status : 'N/A',
          balance?.next_payment_date ? new Date(balance.next_payment_date).toLocaleDateString() : '',
          balance?.last_payment_date ? new Date(balance.last_payment_date).toLocaleDateString() : '',
          deviceUserId,
          syncedToDevice ? 'Yes' : 'No',
          ptInfo ? `Yes (Trainer: ${ptInfo.trainer_name || 'N/A'})` : 'No',
          ptInfo ? ptInfo.total_amount || 0 : '',
          ptInfo ? ptInfo.amount_paid || 0 : '',
          ptInfo ? ptInfo.balance_due || 0 : ''
        ]);
      }

      const csv = csvRows.map(row => {
        return row.map(cell => {
          const stringCell = String(cell || '');
          if (stringCell.includes(',') || stringCell.includes('"') || stringCell.includes('\n')) {
            return `"${stringCell.replace(/"/g, '""')}"`;
          }
          return stringCell;
        }).join(',');
      }).join('\n');

      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `members_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.dismiss(toastId);
      toast.success(`✅ Exported ${allMembers.length} members with balance information!`);
      
    } catch (error) {
      toast.dismiss(toastId);
      console.error('Export error:', error);
      toast.error(error.response?.data?.detail || 'Failed to export members with balance data');
    } finally {
      setExporting(false);
    }
  };

  // ============================================================
  // HELPER FUNCTIONS
  // ============================================================
  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
      inactive: { color: 'bg-gray-100 text-gray-800', icon: XCircle },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
      transferred: { color: 'bg-indigo-100 text-indigo-800', icon: ArrowRight },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="h-3 w-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const openDeviceSyncModal = (member) => {
    const memberData = {
      id: member.id,
      full_name: member.fullName || member.full_name || '',
      fullName: member.fullName || member.full_name || '',
      phone: member.phone || '',
      email: member.email || '',
      device_user_id: member.deviceUserId || member.device_user_id || null,
      deviceUserId: member.deviceUserId || member.device_user_id || null,
      syncedToDevice: member.syncedToDevice || false,
      membership: member.membership || '',
      status: member.status || 'inactive',
      joinDate: member.joinDate || '',
      avatar: member.avatar || '',
      raw: member.raw || member
    };
    
    console.log('📱 Opening sync modal for member:', memberData);
    setSelectedMemberForSync(memberData);
    setShowDeviceSyncModal(true);
  };

  const handleSyncComplete = (deviceUserId, memberId) => {
    console.log('Sync complete called with:', { deviceUserId, memberId });
    
    const targetId = memberId;
    
    if (targetId) {
      setMembers(prevMembers => {
        const updatedMembers = prevMembers.map(m =>
          m.id === targetId ? {
            ...m,
            deviceUserId: String(deviceUserId || targetId),
            syncedToDevice: true,
          } : m
        );
        console.log('Updated member:', updatedMembers.find(m => m.id === targetId));
        return updatedMembers;
      });
    }
    
    setTimeout(() => {
      fetchMembers(true);
    }, 1000);
  };

  const openBulkDeviceSelect = () => {
    if (selectedMembers.length === 0) {
      toast.error('Please select members to sync first');
      return;
    }
    setShowBulkDeviceSelect(true);
  };

  const handleBulkSyncToDevice = async () => {
    if (!selectedBulkDevice) {
      toast.error('Please select a device');
      return;
    }

    if (selectedMembers.length === 0) {
      toast.error('Please select members to sync');
      return;
    }

    setSyncingAll(true);
    try {
      const memberIds = selectedMembers;
      const result = await attendanceApi.bulkSyncMembersToDevice(selectedBulkDevice.id, memberIds);
      
      if (result.success) {
        toast.success(`Syncing ${memberIds.length} members to device ${selectedBulkDevice.device_name}`);
        
        setMembers(prevMembers => 
          prevMembers.map(m => 
            memberIds.includes(m.id) 
              ? { ...m, syncedToDevice: true, deviceUserId: String(m.id) }
              : m
          )
        );
        
        setSelectedMembers([]);
        setShowBulkDeviceSelect(false);
        setSelectedBulkDevice(null);
        refreshAllData();
        
        if (result.device_serial) {
          try {
            await api.post(`/attendance/devices/trigger-sync?device_serial=${result.device_serial}`);
            console.log('✅ Triggered immediate device sync');
          } catch (triggerError) {
            console.warn('Could not trigger immediate sync, will wait for normal poll:', triggerError);
          }
        }
        
        setTimeout(() => fetchMembers(), 2000);
      } else {
        toast.error(result.error || 'Bulk sync failed');
      }
    } catch (error) {
      console.error('Bulk sync error:', error);
      toast.error(error.response?.data?.detail || 'Bulk sync failed');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleDownloadInvoice = async (member) => {
    setDownloadingInvoice(member.id);
    try {
      await generateInvoicePDF(member.id);
    } catch (error) {
      console.error('Error generating invoice:', error);
      if (error.response?.data?.detail) {
        console.error('Server error detail:', error.response.data.detail);
      }
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const handleBulkInvoice = async () => {
    if (selectedMembers.length === 0) {
      toast.error('Please select members to generate invoices');
      return;
    }
    
    setDownloadingBulk(true);
    try {
      toast.loading(`Generating ${selectedMembers.length} invoices...`, { id: 'bulk-invoice' });
      await generateBulkInvoices(selectedMembers);
      toast.dismiss('bulk-invoice');
      toast.success(`${selectedMembers.length} invoices downloaded as ZIP!`);
      setSelectedMembers([]);
    } catch (error) {
      toast.dismiss('bulk-invoice');
      console.error('Error generating bulk invoices:', error);
      toast.error(error.response?.data?.detail || 'Failed to generate bulk invoices');
    } finally {
      setDownloadingBulk(false);
    }
  };

  const openProfileModal = (member) => {
    if (!member || !member.id) {
      toast.error('Invalid member data');
      return;
    }
    
    setSelectedMemberForProfile(member);
    setShowProfileModal(true);
  };

  const openEditModal = async (member) => {
    const initialMembership = member.membershipData || member.current_membership || member.raw?.membership || (member.membershipId ? {
      id: member.membershipId,
      plan_id: member.raw?.membership?.plan_id,
      start_date: member.raw?.membership?.start_date,
      end_date: member.membershipEndDate,
      amount_paid: member.raw?.membership?.amount_paid,
      discount_applied: member.raw?.membership?.discount_applied,
    } : null);

    const planNameStr = typeof member.membership === 'string'
      ? (member.membership !== 'No Plan' ? member.membership : '')
      : (member.membership?.plan_name || member.current_membership?.plan?.name || member.current_membership?.plan_name || '');

    const endDate = member.membershipEndDate || 
      (typeof member.membership === 'object' ? member.membership?.end_date : null) || 
      member.current_membership?.end_date || 
      null;

    setSelectedMember({
      ...member.raw,
      id: member.id,
      full_name: member.fullName || member.full_name,
      email: member.email,
      phone: member.phone,
      gender: member.gender,
      joined_date: member.joinDate || member.joined_date,
      membership: planNameStr || 'No Plan',
      membershipEndDate: endDate,
      current_membership: initialMembership,
      membershipData: initialMembership,
    });
    setIsModalOpen(true);

    try {
      const res = await api.get(`/gym/members/${member.id}`);
      if (res.data) {
        const freshMem = res.data.current_membership || res.data.active_membership || (res.data.memberships && res.data.memberships[0]);
        const freshPlanName = typeof res.data.membership === 'string'
          ? res.data.membership
          : (res.data.membership?.plan_name || freshMem?.plan?.name || freshMem?.plan_name || planNameStr || 'No Plan');
        const freshEndDate = res.data.membershipEndDate || 
          (typeof res.data.membership === 'object' ? res.data.membership?.end_date : null) || 
          freshMem?.end_date || 
          endDate;
        setSelectedMember(prev => ({
          ...prev,
          ...res.data,
          membership: freshPlanName,
          membershipEndDate: freshEndDate,
          current_membership: freshMem,
          membershipData: freshMem,
        }));
      }
    } catch (e) {
      console.warn('Could not fetch fresh member details for edit modal:', e);
    }
  };

  const copyDeviceIdToClipboard = (deviceUserId) => {
    if (deviceUserId) {
      navigator.clipboard.writeText(deviceUserId);
      toast.success('Device User ID copied to clipboard!');
    }
  };

  const activeDevices = devices.filter(d => d.is_active);
  const inactiveCount = stats.total - stats.active;

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const paginatedMembers = members;
  const displayTotalPages = totalPages;

  const toggleSelectAll = () => {
    if (selectedMembers.length === paginatedMembers.length && paginatedMembers.length > 0) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(paginatedMembers.map(m => m.id));
    }
  };

  const toggleSelectMember = (id) => {
    setSelectedMembers(prev =>
      prev.includes(id) ? prev.filter(mId => mId !== id) : [...prev, id]
    );
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="p-4 sm:p-6">
      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setMemberToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        member={memberToDelete}
        loading={deleting}
      />

      {/* Invoice Action Modal */}
      <InvoiceActionModal
        isOpen={showInvoiceActionModal}
        onClose={() => {
          setShowInvoiceActionModal(false);
          setSelectedInvoiceMember(null);
        }}
        member={selectedInvoiceMember}
        onAction={handleInvoiceAction}
      />

      {/* Header Stats - Clickable Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-4 sm:mb-6">
        <div 
          onClick={handleFilterAll}
          className={`bg-white rounded-xl shadow-sm p-4 sm:p-6 cursor-pointer transition-all duration-200 hover:shadow-md ${
            filters.status === 'all' && !showNewThisMonthOnly && !showSingleMember && !selectedPlanId ? 'ring-2 ring-blue-500 ring-offset-2' : ''
          }`}
        >
          <p className="text-xs sm:text-sm text-gray-600">Total Members</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900">{showSingleMember ? 1 : stats.total}</p>
          <p className="text-[10px] sm:text-xs text-gray-400 mt-1">Click to show all</p>
        </div>
        <div 
          onClick={handleFilterActive}
          className={`bg-white rounded-xl shadow-sm p-4 sm:p-6 cursor-pointer transition-all duration-200 hover:shadow-md ${
            filters.status === 'active' && !showNewThisMonthOnly && !showSingleMember && !selectedPlanId ? 'ring-2 ring-green-500 ring-offset-2' : ''
          }`}
        >
          <p className="text-xs sm:text-sm text-gray-600">Active Members</p>
          <p className="text-xl sm:text-2xl font-bold text-green-600">{showSingleMember ? (singleMemberData?.status === 'active' ? 1 : 0) : stats.active}</p>
          <p className="text-[10px] sm:text-xs text-gray-400 mt-1">Click to show active</p>
        </div>
        <div 
          onClick={handleFilterInactive}
          className={`bg-white rounded-xl shadow-sm p-4 sm:p-6 cursor-pointer transition-all duration-200 hover:shadow-md ${
            filters.status === 'inactive' && !showNewThisMonthOnly && !showSingleMember && !selectedPlanId ? 'ring-2 ring-red-500 ring-offset-2' : ''
          }`}
        >
          <p className="text-xs sm:text-sm text-gray-600">Inactive Members</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-600">{showSingleMember ? (singleMemberData?.status === 'inactive' ? 1 : 0) : inactiveCount}</p>
          <p className="text-[10px] sm:text-xs text-gray-400 mt-1">
            {filters.status === 'inactive' ? 'Sorted: Recently inactive first' : 'Click to show inactive'}
          </p>
        </div>
        <div 
          onClick={handleFilterNewThisMonth}
          className={`bg-white rounded-xl shadow-sm p-4 sm:p-6 cursor-pointer transition-all duration-200 hover:shadow-md ${
            showNewThisMonthOnly && !showSingleMember && !selectedPlanId ? 'ring-2 ring-blue-500 ring-offset-2' : ''
          }`}
        >
          <p className="text-xs sm:text-sm text-gray-600">New This Month</p>
          <p className="text-xl sm:text-2xl font-bold text-blue-600">{stats.newThisMonth}</p>
          <p className="text-[10px] sm:text-xs text-gray-400 mt-1">Click to show new</p>
        </div>
      </div>

      {/* Show "Back to All Members" button when viewing single member */}
      {showSingleMember && (
        <div className="mb-4">
          <button
            onClick={handleBackToAllMembers}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Members
          </button>
          <span className="ml-3 text-sm text-gray-500">
            Showing: <strong>{singleMemberData?.fullName}</strong>
          </span>
        </div>
      )}

      {/* Actions Bar */}
      <div className="bg-white rounded-xl shadow-sm p-3 sm:p-4 mb-4 sm:mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 min-w-0">
            <div className="relative w-full sm:flex-1 sm:min-w-[240px] lg:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder={showSingleMember ? "Search disabled - viewing single member" : "Search members by name, phone, ID..."}
                value={searchTerm}
                onChange={(e) => {
                  if (!showSingleMember) {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                  }
                }}
                disabled={showSingleMember}
                className={`pl-10 ${searchTerm && !showSingleMember ? 'pr-9' : 'pr-4'} py-2 w-full border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm ${
                  showSingleMember ? 'bg-gray-100 cursor-not-allowed' : ''
                }`}
              />
              {searchTerm && !showSingleMember && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setCurrentPage(1);
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              {/* Plan Filter Dropdown */}
              <PlanFilter
                plans={planStats}
                selectedPlanId={selectedPlanId}
                onSelectPlan={handlePlanSelect}
                loading={loadingPlanStats}
                totalActiveMembers={totalActiveMembers}
              />

              {/* Dedicated Expiring Members Filter Button */}
              <button
                onClick={() => setShowExpiryBar(prev => !prev)}
                disabled={showSingleMember}
                className={`px-2.5 sm:px-3 py-2 border rounded-lg flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors flex-shrink-0 ${
                  (filters.expiry_from || filters.expiry_to)
                    ? 'bg-amber-100 text-amber-900 border-amber-400 shadow-sm'
                    : showExpiryBar
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                } ${showSingleMember ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Show members whose membership is going to expire by date"
              >
                <Calendar className="h-4 w-4 text-amber-600 flex-shrink-0" />
                <span className="hidden sm:inline">Expiring Members</span>
                <span className="sm:hidden">Expiry</span>
                {(filters.expiry_from || filters.expiry_to) && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                )}
              </button>

              <button
                onClick={() => setShowFilters(!showFilters)}
                disabled={showSingleMember}
                className={`p-2 border rounded-lg flex-shrink-0 ${showFilters ? 'bg-blue-50 border-blue-300' : 'border-gray-300'} ${
                  showSingleMember ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Toggle filters"
              >
                <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
              </button>
              <button
                onClick={() => {
                  if (showSingleMember) {
                    handleBackToAllMembers();
                  } else {
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                    fetchMembers(true);
                    fetchPlanStats();
                  }
                }}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex-shrink-0"
                title={showSingleMember ? "Back to all members" : "Refresh Members"}
              >
                {showSingleMember ? <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" /> : <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />}
              </button>
              {(filters.status !== 'all' || filters.expiry_from || filters.expiry_to || showNewThisMonthOnly || searchTerm || selectedPlanId) && !showSingleMember && (
                <button
                  onClick={() => {
                    setFilters({ status: 'all', plan: 'all', gender: 'all', expiry_from: '', expiry_to: '' });
                    setShowNewThisMonthOnly(false);
                    setShowExpiryBar(false);
                    setSearchTerm('');
                    setCurrentPage(1);
                    setSelectedPlanId(null);
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                    fetchMembers(true);
                  }}
                  className="px-2.5 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-xs sm:text-sm flex items-center gap-1 flex-shrink-0"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 lg:justify-end flex-shrink-0">
            {selectedMembers.length > 0 && !showSingleMember && (
              <>
                <button 
                  onClick={handleBulkInvoice}
                  disabled={downloadingBulk}
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-1.5 text-xs sm:text-sm"
                >
                  {downloadingBulk ? (
                    <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  )}
                  <span className="hidden sm:inline">Invoices</span>
                  ({selectedMembers.length})
                </button>
                <button 
                  onClick={handleBulkDelete} 
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-1.5 text-xs sm:text-sm"
                >
                  <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Delete</span>
                  ({selectedMembers.length})
                </button>
                <button onClick={() => setSelectedMembers([])} className="p-1.5 sm:p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                  <X className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              </>
            )}
            <button 
              onClick={handleExport} 
              disabled={exporting}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1.5 text-xs sm:text-sm disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
              <span>{exporting ? 'Exporting...' : 'Export All'}</span>
            </button>
            <button
              onClick={() => setShowBulkImportModal(true)}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-1.5 text-xs sm:text-sm"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Import</span>
            </button>
            <button
              onClick={() => { setSelectedMember(null); setIsModalOpen(true); }}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1.5 text-xs sm:text-sm"
            >
              <UserPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Add Member</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* Dedicated Membership Expiry Date Range Selector Bar */}
        {(showExpiryBar || filters.expiry_from || filters.expiry_to) && !showSingleMember && (
          <div className="mt-3 pt-3 border-t bg-amber-50/70 rounded-xl p-3 sm:p-4 border border-amber-200 shadow-sm animate-in fade-in duration-200">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Left: Title + Date Inputs */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 flex-1">
                <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs sm:text-sm flex-shrink-0">
                  <Calendar className="h-4 w-4 text-amber-600" />
                  <span>Expiring Between Dates:</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs text-gray-700 font-semibold">From:</label>
                    <input
                      type="date"
                      value={filters.expiry_from || ''}
                      onChange={(e) => {
                        setFilters(prev => ({ ...prev, expiry_from: e.target.value }));
                        setCurrentPage(1);
                        clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                      }}
                      className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white text-gray-800 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs text-gray-700 font-semibold">To:</label>
                    <input
                      type="date"
                      value={filters.expiry_to || ''}
                      onChange={(e) => {
                        setFilters(prev => ({ ...prev, expiry_to: e.target.value }));
                        setCurrentPage(1);
                        clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                      }}
                      className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white text-gray-800 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Quick Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-gray-600 font-medium mr-1">Quick:</span>
                <button
                  type="button"
                  onClick={() => setExpiryPreset(7)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-semibold transition-colors shadow-2xs"
                >
                  Next 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryPreset(15)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-semibold transition-colors shadow-2xs"
                >
                  Next 15 Days
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryPreset(30)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-semibold transition-colors shadow-2xs"
                >
                  Next 30 Days
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryThisMonth()}
                  className="px-2.5 py-1 text-xs rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-semibold transition-colors shadow-2xs"
                >
                  This Month
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryAlreadyExpired()}
                  className="px-2.5 py-1 text-xs rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-700 font-semibold transition-colors shadow-2xs"
                >
                  Expired
                </button>
                {(filters.expiry_from || filters.expiry_to) && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilters(prev => ({ ...prev, expiry_from: '', expiry_to: '' }));
                      setShowExpiryBar(false);
                      setCurrentPage(1);
                      clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    }}
                    className="px-2.5 py-1 text-xs rounded-lg bg-red-100 text-red-700 hover:bg-red-200 font-bold transition-colors flex items-center gap-1 shadow-2xs"
                  >
                    <X className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Live active summary */}
            {(filters.expiry_from || filters.expiry_to) && (
              <div className="mt-2.5 pt-2 border-t border-amber-200/80 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Showing members going to expire from <strong>{filters.expiry_from ? new Date(filters.expiry_from).toLocaleDateString() : 'any previous date'}</strong> to <strong>{filters.expiry_to ? new Date(filters.expiry_to).toLocaleDateString() : 'ongoing'}</strong>. Found <strong>{paginatedMembers.length} member{paginatedMembers.length !== 1 ? 's' : ''}</strong> (sorted soonest to expire first).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilters(prev => ({ ...prev, expiry_from: '', expiry_to: '' }));
                    setShowExpiryBar(false);
                    setCurrentPage(1);
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                  }}
                  className="text-red-700 hover:text-red-900 font-semibold flex items-center gap-1 underline text-[11px]"
                >
                  Clear Expiry Filter
                </button>
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        {showFilters && !showSingleMember && (
          <div className="mt-3 pt-3 border-t space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Status</label>
                <select 
                  value={filters.status} 
                  onChange={(e) => {
                    setFilters({ ...filters, status: e.target.value });
                    setShowNewThisMonthOnly(false);
                    setCurrentPage(1);
                    setSelectedPlanId(null);
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                    fetchMembers(true);
                  }}
                  className="w-full border border-gray-300 rounded-lg p-1.5 sm:p-2 text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select 
                  value={filters.gender} 
                  onChange={(e) => {
                    setFilters({ ...filters, gender: e.target.value });
                    setCurrentPage(1);
                    setSelectedPlanId(null);
                    clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                    fetchMembers(true);
                  }}
                  className="w-full border border-gray-300 rounded-lg p-1.5 sm:p-2 text-sm"
                >
                  <option value="all">All Genders</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              {showNewThisMonthOnly && (
                <div className="flex items-center">
                  <span className="inline-flex items-center px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-blue-100 text-blue-800 text-xs sm:text-sm">
                    <span className="font-medium">Filter: New Members This Month</span>
                    <button
                      onClick={() => {
                        setShowNewThisMonthOnly(false);
                        setCurrentPage(1);
                        clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                        clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
                        fetchMembers(true);
                      }}
                      className="ml-1 sm:ml-2 text-blue-600 hover:text-blue-800"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                </div>
              )}
            </div>

            {/* Custom Expiry Date Range Filter */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 sm:p-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                <label className="text-xs sm:text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Filter by Membership Expiry Date
                </label>
                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-gray-500 font-medium">Presets:</span>
                  <button
                    type="button"
                    onClick={() => setExpiryPreset(7)}
                    className="px-2 py-0.5 text-xs rounded border border-gray-300 bg-white hover:bg-blue-50 hover:text-blue-600 hover:border-blue-400 transition-colors font-medium"
                  >
                    Next 7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryPreset(15)}
                    className="px-2 py-0.5 text-xs rounded border border-gray-300 bg-white hover:bg-blue-50 hover:text-blue-600 hover:border-blue-400 transition-colors font-medium"
                  >
                    Next 15 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryPreset(30)}
                    className="px-2 py-0.5 text-xs rounded border border-gray-300 bg-white hover:bg-blue-50 hover:text-blue-600 hover:border-blue-400 transition-colors font-medium"
                  >
                    Next 30 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryThisMonth()}
                    className="px-2 py-0.5 text-xs rounded border border-gray-300 bg-white hover:bg-blue-50 hover:text-blue-600 hover:border-blue-400 transition-colors font-medium"
                  >
                    This Month
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryAlreadyExpired()}
                    className="px-2 py-0.5 text-xs rounded border border-gray-300 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-400 transition-colors font-medium"
                  >
                    Already Expired
                  </button>
                  {(filters.expiry_from || filters.expiry_to) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilters(prev => ({ ...prev, expiry_from: '', expiry_to: '' }));
                        setCurrentPage(1);
                        clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                      }}
                      className="px-2 py-0.5 text-xs rounded border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors font-semibold"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 mb-1">
                    Expiry From (Start Date)
                  </label>
                  <input
                    type="date"
                    value={filters.expiry_from || ''}
                    onChange={(e) => {
                      setFilters(prev => ({ ...prev, expiry_from: e.target.value }));
                      setCurrentPage(1);
                      clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    }}
                    className="w-full border border-gray-300 rounded-lg p-1.5 sm:p-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 mb-1">
                    Expiry To (End Date)
                  </label>
                  <input
                    type="date"
                    value={filters.expiry_to || ''}
                    onChange={(e) => {
                      setFilters(prev => ({ ...prev, expiry_to: e.target.value }));
                      setCurrentPage(1);
                      clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                    }}
                    className="w-full border border-gray-300 rounded-lg p-1.5 sm:p-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Inactive Members Banner */}
        {filters.status === 'inactive' && !showSingleMember && !selectedPlanId && !(filters.expiry_from || filters.expiry_to) && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex items-center justify-between gap-3 bg-red-50/80 border border-red-200 rounded-lg p-2 sm:p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                <p className="text-xs sm:text-sm text-red-900 font-medium">
                  Showing <strong>Inactive Members</strong> (sorted with <strong>recently expired members on top</strong> for follow-up calls).
                </p>
              </div>
              <button
                onClick={() => {
                  setFilters(prev => ({ ...prev, status: 'all' }));
                  setCurrentPage(1);
                  clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                  fetchMembers(true);
                }}
                className="px-2.5 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-800 rounded-lg transition-colors flex items-center gap-1 font-medium flex-shrink-0"
              >
                <X className="h-3 w-3" />
                Show All
              </button>
            </div>
          </div>
        )}

        {/* Active Expiry Filter Info Banner */}
        {(filters.expiry_from || filters.expiry_to) && !showSingleMember && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg p-2 sm:p-3">
              <Calendar className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-amber-900 text-xs sm:text-sm">
                  Filtering Memberships Expiring: <span className="underline">{filters.expiry_from ? new Date(filters.expiry_from).toLocaleDateString() : 'Any time before'}</span> to <span className="underline">{filters.expiry_to ? new Date(filters.expiry_to).toLocaleDateString() : 'Ongoing'}</span>
                </p>
                <p className="text-[11px] sm:text-xs text-amber-700 mt-0.5">
                  Showing members expiring in this date range (sorted earliest to latest expiry)
                </p>
              </div>
              <button
                onClick={() => {
                  setFilters(prev => ({ ...prev, expiry_from: '', expiry_to: '' }));
                  setCurrentPage(1);
                  clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
                  fetchMembers(true);
                }}
                className="px-2.5 py-1 text-xs bg-amber-200 hover:bg-amber-300 text-amber-900 rounded-lg transition-colors flex items-center gap-1 font-medium flex-shrink-0"
              >
                <X className="h-3 w-3" />
                Clear Expiry
              </button>
            </div>
          </div>
        )}

        {/* Selected Plan Info Banner */}
        {selectedPlanId && !showSingleMember && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex items-center gap-3 bg-blue-50 rounded-lg p-2 sm:p-3">
              <Layers className="h-5 w-5 text-blue-600" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-blue-800 text-sm">
                  Filtered by: <span className="font-bold">{planStats.find(p => p.id === selectedPlanId)?.name || 'Selected Plan'}</span>
                </p>
                <p className="text-xs text-blue-600">
                  {members.length} member{members.length !== 1 ? 's' : ''} found in this plan
                </p>
              </div>
              <button
                onClick={() => handlePlanSelect(null)}
                className="px-3 py-1 text-xs bg-blue-200 text-blue-800 rounded-lg hover:bg-blue-300 transition-colors"
              >
                Clear Filter
              </button>
            </div>
          </div>
        )}

        {/* Single Member Info Banner */}
        {showSingleMember && singleMemberData && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex items-center gap-3 sm:gap-4 bg-blue-50 rounded-lg p-2 sm:p-3">
              <img 
                src={singleMemberData.avatar} 
                alt={singleMemberData.fullName}
                className="h-10 w-10 sm:h-12 sm:w-12 rounded-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(singleMemberData.fullName)}&background=0D9488&color=fff&size=128`;
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-gray-900 text-sm sm:text-base truncate">{singleMemberData.fullName}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-gray-600">
                  <span className="truncate">{singleMemberData.phone}</span>
                  <span className="hidden xs:inline">•</span>
                  <span className="hidden xs:inline truncate">{singleMemberData.email || 'No email'}</span>
                  <span className="hidden xs:inline">•</span>
                  <span>{getStatusBadge(singleMemberData.status)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Members Table - Responsive */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 sm:px-6 py-2 sm:py-3 text-left w-8 sm:w-12">
                  <input type="checkbox"
                    checked={!showSingleMember && selectedMembers.length === paginatedMembers.length && paginatedMembers.length > 0}
                    onChange={toggleSelectAll}
                    disabled={showSingleMember}
                    className={`rounded border-gray-300 text-blue-600 focus:ring-blue-500 ${showSingleMember ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                </th>
                <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                <th className="hidden sm:table-cell px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="hidden md:table-cell px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {filters.expiry_from || filters.expiry_to ? (
                    <span className="text-amber-800 font-bold flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-amber-600 inline" /> Membership / Expiry Date ↓
                    </span>
                  ) : (
                    'Membership'
                  )}
                </th>
                <th className="hidden lg:table-cell px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="hidden xl:table-cell px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PT</th>
                <th className="hidden 2xl:table-cell px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sync</th>
                <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-20 sm:w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading || loadingSingleMember ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) : paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    {filters.expiry_from || filters.expiry_to
                      ? `No members found whose membership is expiring between ${filters.expiry_from || 'start'} and ${filters.expiry_to || 'end'}`
                      : showNewThisMonthOnly 
                        ? 'No new members joined this month' 
                        : selectedPlanId
                          ? `No members found in this plan`
                          : showSingleMember 
                            ? 'Member not found' 
                            : 'No members found'}
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((member) => {
                  const ptInfo = ptData[member.id];
                  return (
                    <tr key={member.id} className={`hover:bg-gray-50 ${showSingleMember ? 'bg-blue-50/50' : ''}`}>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <input type="checkbox"
                          checked={selectedMembers.includes(member.id)}
                          onChange={() => toggleSelectMember(member.id)}
                          disabled={showSingleMember}
                          className={`rounded border-gray-300 text-blue-600 focus:ring-blue-500 ${showSingleMember ? 'opacity-50 cursor-not-allowed' : ''}`}
                        />
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div 
                          className="flex items-center cursor-pointer hover:bg-gray-50 rounded-lg p-1 -m-1 transition-colors"
                          onClick={() => openProfileModal(member)}
                        >
                          <img 
                            className="h-8 w-8 sm:h-10 sm:w-10 rounded-full object-cover flex-shrink-0" 
                            src={member.avatar} 
                            alt={member.fullName}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.fullName)}&background=0D9488&color=fff&size=128`;
                            }}
                          />
                          <div className="ml-2 sm:ml-4 min-w-0">
                            <div className="text-xs sm:text-sm font-medium text-gray-900 hover:text-blue-600 transition-colors truncate max-w-[80px] sm:max-w-[120px] lg:max-w-[180px]">
                              {member.fullName}
                              {showSingleMember && (
                                <span className="ml-1 sm:ml-2 text-[10px] sm:text-xs bg-blue-100 text-blue-700 px-1.5 sm:px-2 py-0.5 rounded-full">
                                  Selected
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] sm:text-xs text-gray-500 truncate">
                              Joined {new Date(member.joinDate).toLocaleDateString()}
                              {member.membershipEndDate && (
                                <span className="md:hidden ml-1 text-amber-700 font-medium">
                                  • Exp: {new Date(member.membershipEndDate).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                            <div className="sm:hidden text-[10px] text-gray-400 truncate">{member.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="hidden sm:table-cell px-3 sm:px-6 py-3 sm:py-4">
                        <div className="text-xs sm:text-sm text-gray-900 truncate max-w-[120px]">{member.email || '—'}</div>
                        <div className="text-xs text-gray-500">{member.phone}</div>
                      </td>
                      <td className="hidden md:table-cell px-3 sm:px-6 py-3 sm:py-4">
                        <div className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[120px]">
                          {typeof member.membership === 'string' ? member.membership : (member.membership?.plan_name || 'No Plan')}
                        </div>
                        <div className="text-[10px] sm:text-xs truncate mt-0.5">
                          {member.membershipEndDate ? (
                            (() => {
                              const expDate = new Date(member.membershipEndDate);
                              const today = new Date();
                              today.setHours(0, 0, 0, 0);
                              const isPast = expDate < today;
                              const daysLeft = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
                              const isExpiringSoon = !isPast && daysLeft <= 7;

                              return (
                                <span className={
                                  isPast 
                                    ? "text-red-600 font-medium" 
                                    : isExpiringSoon 
                                      ? "text-amber-600 font-semibold" 
                                      : "text-gray-500"
                                }>
                                  Exp: {expDate.toLocaleDateString()}
                                  {isPast && " (Expired)"}
                                  {isExpiringSoon && ` (${daysLeft}d left)`}
                                </span>
                              );
                            })()
                          ) : (
                            <span className="text-gray-400">No active</span>
                          )}
                        </div>
                      </td>
                      <td className="hidden lg:table-cell px-3 sm:px-6 py-3 sm:py-4">
                        {getStatusBadge(member.status)}
                      </td>
                      <td className="hidden xl:table-cell px-3 sm:px-6 py-3 sm:py-4">
                        {ptInfo ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                            <Dumbbell className="h-3 w-3 mr-1" />
                            Active
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="hidden 2xl:table-cell px-3 sm:px-6 py-3 sm:py-4">
                        {member.syncedToDevice ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Synced
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            <XCircle className="h-3 w-3 mr-1" />
                            No
                          </span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                          <button 
                            onClick={() => handleDownloadInvoice(member)} 
                            className="hidden sm:inline-flex p-1.5 text-green-600 hover:text-green-900 hover:bg-green-50 rounded-lg transition-colors"
                            title="Download Invoice PDF"
                            disabled={downloadingInvoice === member.id}
                          >
                            {downloadingInvoice === member.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                            ) : (
                              <FileText className="h-4 w-4" />
                            )}
                          </button>
                          
                          <button 
                            onClick={() => handleResendInvoiceWhatsApp(member)} 
                            className={`hidden sm:inline-flex p-1.5 rounded-lg transition-colors ${
                              member.phone 
                                ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50' 
                                : 'text-gray-300 cursor-not-allowed'
                            }`}
                            title={member.phone ? "Resend Invoice via WhatsApp" : "No phone number available"}
                            disabled={!member.phone || resendingInvoice === member.id}
                          >
                            {resendingInvoice === member.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                            ) : (
                              <Send className="h-4 w-4" />
                            )}
                          </button>
                          
                          <button 
                            onClick={() => {
                              setSelectedInvoiceMember(member);
                              setShowInvoiceActionModal(true);
                            }}
                            className="hidden sm:inline-flex p-1.5 text-amber-600 hover:text-amber-900 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Invoice Actions (Edit/Delete/Regenerate)"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          
                          <button 
                            onClick={() => {
                              const memberForSync = {
                                id: member.id,
                                full_name: member.fullName,
                                fullName: member.fullName,
                                phone: member.phone,
                                email: member.email || '',
                                device_user_id: member.deviceUserId || null,
                                deviceUserId: member.deviceUserId || null,
                                syncedToDevice: member.syncedToDevice || false,
                                membership: member.membership,
                                status: member.status,
                                joinDate: member.joinDate,
                                avatar: member.avatar,
                                raw: member.raw || member
                              };
                              openDeviceSyncModal(memberForSync);
                            }} 
                            className="hidden sm:inline-flex p-1.5 text-purple-600 hover:text-purple-900 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Sync to Attendance Device"
                          >
                            <Wifi className="h-4 w-4" />
                          </button>
                          
                          <button 
                            onClick={() => {
                              setUpgradeMember(member.raw || member);
                              setShowUpgradeModal(true);
                            }}
                            className="hidden sm:inline-flex p-1.5 text-emerald-600 hover:text-emerald-900 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Upgrade Plan"
                          >
                            <TrendingUp className="h-4 w-4" />
                          </button>

                          <button 
                            onClick={() => openEditModal(member)} 
                            className="hidden sm:inline-flex p-1.5 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Member"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          
                          <button 
                            onClick={() => handleDeleteClick(member)} 
                            className="hidden sm:inline-flex p-1.5 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          
                          <div className="sm:hidden">
                            <ActionDropdown member={member} onAction={handleAction} />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {displayTotalPages > 0 && !showSingleMember && (
          <div className="px-3 sm:px-6 py-3 sm:py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <div className="text-xs sm:text-sm text-gray-700 text-center sm:text-left">
              Showing <span className="font-medium">{members.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0}</span> to{' '}
              <span className="font-medium">{members.length > 0 ? ((currentPage - 1) * itemsPerPage) + members.length : 0}</span> of{' '}
              <span className="font-medium">{totalMembersCount}</span> members
              {selectedPlanId && (
                <span className="ml-2 text-blue-600">
                  (Filtered by plan)
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={handlePrevPage}
                disabled={currentPage === 1 || loading}
                className="p-1.5 sm:p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs sm:text-sm text-gray-700">
                Page <span className="font-medium">{currentPage}</span> of{' '}
                <span className="font-medium">{displayTotalPages}</span>
              </span>
              <button 
                onClick={handleNextPage}
                disabled={currentPage === displayTotalPages || loading}
                className="p-1.5 sm:p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <MemberModal
        isOpen={isModalOpen}
        onClose={() => { 
          setIsModalOpen(false); 
          setSelectedMember(null);
          if (!showSingleMember) {
            clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
            clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
            fetchMembers(true);
            fetchPlanStats();
          }
        }}
        onSave={selectedMember ? handleUpdateMember : handleAddMember}
        member={selectedMember}
        userRole={user?.role}
      />

      <DeviceSyncModal
        isOpen={showDeviceSyncModal}
        onClose={() => {
          setShowDeviceSyncModal(false);
          setSelectedMemberForSync(null);
        }}
        member={selectedMemberForSync}
        onSyncComplete={handleSyncComplete}
        refreshMemberList={() => {
          clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
          clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
          fetchMembers(true);
          fetchPlanStats();
        }}
      />

      {showProfileModal && selectedMemberForProfile && (
        <MemberProfileModal
          memberId={selectedMemberForProfile.id}
          initialMember={selectedMemberForProfile.raw || selectedMemberForProfile}
          initialPlans={membershipPlans}
          onClose={() => {
            setShowProfileModal(false);
            setSelectedMemberForProfile(null);
            clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
            clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
            clearCachePattern(CACHE_KEYS.MEMBER_STATS);
            fetchMembers(true);
            fetchStats();
            fetchPlanStats();
          }}
          onUpdate={() => {
            clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
            clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
            clearCachePattern(CACHE_KEYS.MEMBER_STATS);
            fetchMembers(true);
            fetchStats();
            fetchPlanStats();
            window.dispatchEvent(new CustomEvent('memberUpdated', { detail: { memberId: selectedMemberForProfile.id } }));
          }}
        />
      )}

      {showUpgradeModal && upgradeMember && (
        <UpgradePlanModal
          isOpen={showUpgradeModal}
          onClose={() => {
            setShowUpgradeModal(false);
            setUpgradeMember(null);
          }}
          member={upgradeMember}
          plans={membershipPlans}
          onSuccess={() => {
            clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
            clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
            clearCachePattern(CACHE_KEYS.MEMBER_STATS);
            fetchMembers(true);
            fetchStats();
            fetchPlanStats();
          }}
        />
      )}

      <BulkImportModal
        isOpen={showBulkImportModal}
        onClose={() => {
          setShowBulkImportModal(false);
          clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
          clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
          clearCachePattern(CACHE_KEYS.MEMBER_STATS);
          fetchMembers(true);
          fetchStats();
          fetchPlanStats();
        }}
        onImportComplete={() => {
          clearCachePattern(CACHE_KEYS.MEMBERS_LIST);
          clearCachePattern(CACHE_KEYS.MEMBERS_BY_PLAN);
          clearCachePattern(CACHE_KEYS.MEMBER_STATS);
          setCurrentPage(1);
          fetchMembers(true);
          fetchStats();
          fetchPlanStats();
          window.dispatchEvent(new CustomEvent('memberAdded'));
        }}
      />

      {showBulkDeviceSelect && !showSingleMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-4 border-b">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Sync to Attendance Device</h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  Selected {selectedMembers.length} member{selectedMembers.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button 
                onClick={() => {
                  setShowBulkDeviceSelect(false);
                  setSelectedBulkDevice(null);
                }} 
                className="p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <div className="p-4">
              {activeDevices.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <WifiOff className="h-12 w-12 mx-auto mb-3 text-orange-300" />
                  <p>No devices registered</p>
                  <p className="text-sm mt-1">Please register a device first</p>
                </div>
              ) : (
                <>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Device
                  </label>
                  <div className="space-y-2 mb-6 max-h-64 overflow-y-auto">
                    {activeDevices.map(device => (
                      <button
                        key={device.id}
                        onClick={() => setSelectedBulkDevice(device)}
                        className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                          selectedBulkDevice?.id === device.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{device.device_name}</p>
                            <p className="text-xs text-gray-500">{device.device_ip}:{device.device_port}</p>
                            {!device.is_online && (
                              <p className="text-xs text-orange-500 mt-1">⚠️ Bridge offline - commands will queue</p>
                            )}
                          </div>
                          {device.is_online ? (
                            <Wifi className="h-4 w-4 text-green-500" />
                          ) : (
                            <WifiOff className="h-4 w-4 text-orange-400" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setShowBulkDeviceSelect(false);
                        setSelectedBulkDevice(null);
                      }}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleBulkSyncToDevice}
                      disabled={!selectedBulkDevice || syncingAll}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                    >
                      {syncingAll ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Wifi className="h-4 w-4" />
                      )}
                      Sync {selectedMembers.length} Member{selectedMembers.length !== 1 ? 's' : ''}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Members;