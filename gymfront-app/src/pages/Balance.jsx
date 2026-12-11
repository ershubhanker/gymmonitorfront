// Balance.jsx - Updated with Date Range Filter and Excel Export
import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Users,
  IndianRupee,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Eye,
  Plus,
  X,
  RefreshCw,
  CalendarDays,
  History,
  Trash2,
  Dumbbell,
  FileSpreadsheet,
  Download,
  MessageCircle,
  Send,
  Pencil
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { parseUtcDate } from '../utils/dateUtils';
import * as XLSX from 'xlsx';

const Balance = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPaidOnly, setShowPaidOnly] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [errorDetails, setErrorDetails] = useState(null);
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // ===== DATE RANGE FILTER STATE =====
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showDateFilter, setShowDateFilter] = useState(false);
  
  // ===== EXPORT STATE =====
  const [exporting, setExporting] = useState(false);
  
  // ===== Clear Balance State =====
  const [showClearBalanceModal, setShowClearBalanceModal] = useState(false);
  const [memberToClear, setMemberToClear] = useState(null);
  const [clearingBalance, setClearingBalance] = useState(false);
  const [clearBalanceNotes, setClearBalanceNotes] = useState('');
  const [clearBalanceType, setClearBalanceType] = useState('all');

  // ===== Balance Notification State =====
  const [notifyingMemberId, setNotifyingMemberId] = useState(null);
  const [notifyingAll, setNotifyingAll] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);

  // ===== Edit Next Payment Date State =====
  const [showEditScheduleModal, setShowEditScheduleModal] = useState(false);
  const [memberToEditSchedule, setMemberToEditSchedule] = useState(null);
  const [editNextPaymentDate, setEditNextPaymentDate] = useState('');
  const [editScheduleNotes, setEditScheduleNotes] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);
  
  // ===== Payment allocation state =====
  const [paymentAllocation, setPaymentAllocation] = useState({
    membership: 0,
    pt: 0
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [overview, setOverview] = useState({
    total_balance_due: 0,
    members_with_balance: 0,
    overdue_count: 0,
    upcoming_payments: 0,
    total_pt_balance: 0,
    members_with_pt_balance: 0
  });

  const currencySymbol = user?.currency_symbol || '₹';

  // Set default date range (current month)
  useEffect(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setStartDate(firstDay.toISOString().split('T')[0]);
    setEndDate(lastDay.toISOString().split('T')[0]);
  }, []);

  const formatCurrency = (amount) => {
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
    return `${currencySymbol} ${formatted}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = parseUtcDate(dateString);
      if (!date || isNaN(date.getTime())) return '';
      return date.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return '';
    }
  };
  
  const toIstDateInput = (value) => {
    if (!value) return '';
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      return value.trim();
    }
    try {
      const parsed = parseUtcDate(value);
      if (!parsed || isNaN(parsed.getTime())) return '';
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(parsed);
    } catch (error) {
      console.error('Error formatting IST date input:', error);
      return '';
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    try {
      const date = parseUtcDate(dateString);
      if (!date || isNaN(date.getTime())) return '';
      
      // Format in IST
      return date.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      console.error('Error formatting date time:', error);
      return '';
    }
  };

  const fetchBalanceData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (!showPaidOnly) params.append('has_balance', 'true');
      
      const [membersRes, overviewRes] = await Promise.all([
        api.get(`/gym/members/balances?${params.toString()}`),
        api.get('/gym/balance/overview')
      ]);
      
      const membersData = membersRes.data || [];
      const totalPtBalance = membersData.reduce((sum, m) => sum + (m.pt_balance || 0), 0);
      const membersWithPtBalance = membersData.filter(m => (m.pt_balance || 0) > 0).length;
      
      const sortedMembers = membersData.sort((a, b) => {
        const totalA = (a.balance_due || 0) + (a.pt_balance || 0);
        const totalB = (b.balance_due || 0) + (b.pt_balance || 0);
        if (totalA > 0 && totalB > 0) {
          return totalB - totalA;
        }
        if (totalA > 0 && totalB === 0) return -1;
        if (totalA === 0 && totalB > 0) return 1;
        return b.member_id - a.member_id;
      });
      
      setMembers(sortedMembers);
      setOverview({
        ...overviewRes.data,
        total_pt_balance: totalPtBalance,
        members_with_pt_balance: membersWithPtBalance
      });
      setCurrentPage(1);
    } catch (error) {
      console.error('Error fetching balance data:', error);
      toast.error('Failed to load balance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBalanceData();
  }, [searchTerm, showPaidOnly]);

  // ===== Fetch payment history for a member =====
  const fetchPaymentHistory = async (memberId) => {
    setLoadingHistory(true);
    setPaymentHistory([]);
    try {
      const response = await api.get(`/gym/members/${memberId}/balance`);
      console.log('Balance API response:', response.data);
      
      let historyData = [];
      
      if (response.data) {
        if (response.data.payment_history && Array.isArray(response.data.payment_history)) {
          historyData = response.data.payment_history;
        } else if (response.data.payments && Array.isArray(response.data.payments)) {
          historyData = response.data.payments;
        } else if (response.data.history && Array.isArray(response.data.history)) {
          historyData = response.data.history;
        } else if (Array.isArray(response.data)) {
          historyData = response.data;
        }
      }
      
      if (historyData.length === 0) {
        try {
          const paymentsResponse = await api.get(`/gym/payments?member_id=${memberId}&limit=50`);
          console.log('Payments API response:', paymentsResponse.data);
          
          if (paymentsResponse.data) {
            if (Array.isArray(paymentsResponse.data)) {
              historyData = paymentsResponse.data;
            } else if (paymentsResponse.data.items && Array.isArray(paymentsResponse.data.items)) {
              historyData = paymentsResponse.data.items;
            }
          }
        } catch (paymentsError) {
          console.log('Payments endpoint failed, trying membership endpoint...');
          
          try {
            const membershipResponse = await api.get(`/gym/members/${memberId}`);
            console.log('Member details response:', membershipResponse.data);
            
            if (membershipResponse.data && membershipResponse.data.current_membership) {
              const membershipId = membershipResponse.data.current_membership.id;
              
              const memberPaymentsResponse = await api.get(`/gym/payments?membership_id=${membershipId}&limit=50`);
              console.log('Membership payments response:', memberPaymentsResponse.data);
              
              if (memberPaymentsResponse.data) {
                if (Array.isArray(memberPaymentsResponse.data)) {
                  historyData = memberPaymentsResponse.data;
                } else if (memberPaymentsResponse.data.items && Array.isArray(memberPaymentsResponse.data.items)) {
                  historyData = memberPaymentsResponse.data.items;
                }
              }
            }
          } catch (memberError) {
            console.log('All endpoints failed, using empty array');
          }
        }
      }
      
      if (!Array.isArray(historyData)) {
        historyData = [];
      }
      
      const formattedHistory = historyData.map(item => {
        const rawDate = item.payment_date || item.created_at || item.transaction_date || new Date().toISOString();
        const isPt = item.payment_type === 'pt' || String(item.transaction_id || '').startsWith('PT-') || String(item.notes || '').includes('PT Payment for session #');
        
        return {
          id: item.id,
          amount: item.amount || item.paid_amount || item.payment_amount || 0,
          payment_method: item.payment_method || item.method || 'N/A',
          payment_date: rawDate,
          transaction_id: item.transaction_id || '',
          payment_type: isPt ? 'pt' : 'membership',
          notes: item.notes || item.remarks || item.description || '',
          status: item.status || 'completed'
        };
      });
      
      formattedHistory.sort((a, b) => {
        const dateA = new Date(a.payment_date);
        const dateB = new Date(b.payment_date);
        return dateB - dateA;
      });
      
      setPaymentHistory(formattedHistory);
      
      if (formattedHistory.length === 0) {
        toast.info('No payment history found for this member');
      }
      
    } catch (error) {
      console.error('Error fetching payment history:', error);
      setPaymentHistory([]);
      toast.error('Could not load payment history');
    } finally {
      setLoadingHistory(false);
    }
  };

  // ===== Calculate remaining after payment =====
  const getTotalBalance = (member) => {
    return (member.balance_due || 0) + (member.pt_balance || 0);
  };

  // ===== Calculate allocation based on payment amount =====
  const calculateAllocation = (amount, member) => {
    if (!member || !amount || parseFloat(amount) <= 0) {
      return { membership: 0, pt: 0 };
    }
    
    const amountNum = parseFloat(amount);
    const membershipBalance = member.balance_due || 0;
    const ptBalance = member.pt_balance || 0;
    
    if (membershipBalance === 0 && ptBalance > 0) {
      const ptPayment = Math.min(amountNum, ptBalance);
      return { membership: 0, pt: ptPayment };
    }
    
    if (membershipBalance > 0 && ptBalance === 0) {
      const membershipPayment = Math.min(amountNum, membershipBalance);
      return { membership: membershipPayment, pt: 0 };
    }
    
    let membershipPayment = Math.min(amountNum, membershipBalance);
    let remainingAfterMembership = amountNum - membershipPayment;
    let ptPayment = Math.min(remainingAfterMembership, ptBalance);
    
    return { membership: membershipPayment, pt: ptPayment };
  };

  // ===== Update allocation when amount changes =====
  useEffect(() => {
    if (selectedMember && paymentAmount) {
      const amount = parseFloat(paymentAmount);
      if (amount > 0) {
        const allocation = calculateAllocation(amount, selectedMember);
        setPaymentAllocation(allocation);
      } else {
        setPaymentAllocation({ membership: 0, pt: 0 });
      }
    } else {
      setPaymentAllocation({ membership: 0, pt: 0 });
    }
  }, [paymentAmount, selectedMember]);

  const isFullPayment = selectedMember &&
    parseFloat(paymentAmount) > 0 &&
    parseFloat(paymentAmount) >= getTotalBalance(selectedMember);

  const handlePartialPayment = async (member) => {
    setErrorDetails(null);
    
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount greater than 0');
      return;
    }
    
    const totalBalance = getTotalBalance(member);
    if (amount > totalBalance) {
      toast.error(`Payment amount cannot exceed total balance of ${formatCurrency(totalBalance)}`);
      return;
    }
    
    setProcessingPayment(true);
    
    try {
      let paymentDateTime;
      if (paymentDate) {
        const dateParts = paymentDate.split('-').map(Number);
        const now = new Date();
        paymentDateTime = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], now.getHours(), now.getMinutes(), now.getSeconds());
      } else {
        paymentDateTime = new Date();
      }
      
      console.log('Payment date time (local):', paymentDateTime.toString());
      console.log('Payment date time (ISO):', paymentDateTime.toISOString());
      
      const allocation = calculateAllocation(amount, member);
      let membershipPaymentAmount = allocation.membership;
      let ptPaymentAmount = allocation.pt;
      
      console.log('Payment allocation:', { membershipPaymentAmount, ptPaymentAmount });
      console.log('Member balances:', { 
        membershipBalance: member.balance_due, 
        ptBalance: member.pt_balance 
      });
      
      let membershipPaymentSuccess = false;
      let ptPaymentSuccess = false;
      let errorMessages = [];
      
      if (membershipPaymentAmount > 0 && member.membership_id) {
        try {
          const response = await api.post(`/gym/memberships/${member.membership_id}/partial-payment`, {
            membership_id: member.membership_id,
            amount: membershipPaymentAmount,
            payment_method: paymentMethod,
            notes: paymentNotes || 'Membership payment',
            payment_date: paymentDateTime.toISOString()
          });
          console.log('Membership payment response:', response.data);
          membershipPaymentSuccess = true;
        } catch (membershipError) {
          console.error('Membership payment failed:', membershipError);
          errorMessages.push('Failed to record membership payment');
        }
      } else if (member.balance_due === 0 && member.membership_id) {
        membershipPaymentSuccess = true;
        console.log('Membership balance is already 0, skipping membership payment');
      }
      
      if (ptPaymentAmount > 0 && member.pt_session_id) {
        try {
          const response = await api.post(`/gym/personal-training/${member.pt_session_id}/payment`, {
            amount: ptPaymentAmount,
            payment_method: paymentMethod,
            notes: paymentNotes || 'PT payment',
            payment_date: paymentDateTime.toISOString()
          });
          console.log('PT payment response:', response.data);
          ptPaymentSuccess = true;
        } catch (ptError) {
          console.error('PT payment failed:', ptError);
          errorMessages.push('Failed to record PT payment');
        }
      } else if (member.pt_balance === 0 && member.pt_session_id) {
        ptPaymentSuccess = true;
        console.log('PT balance is already 0, skipping PT payment');
      }
      
      if (!membershipPaymentSuccess && !ptPaymentSuccess) {
        const errorMsg = errorMessages.join('; ') || 'No payment was processed';
        toast.error(errorMsg);
        setProcessingPayment(false);
        return;
      }
      
      const remainingBalance = totalBalance - amount;
      const isFull = amount >= totalBalance;

      if (!isFull && nextPaymentDate && member.membership_id) {
        try {
          await api.put(`/gym/memberships/${member.membership_id}/payment-schedule`, {
            next_payment_date: nextPaymentDate,
            notes: paymentNotes || undefined
          });
        } catch (scheduleError) {
          console.error('Failed to update next payment date:', scheduleError);
          toast.error('Payment saved, but failed to update next payment date');
        }
      }
      
      const displayDateTime = paymentDateTime.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      
      let successMessage = (
        <div>
          <p className="font-bold">✓ Payment Recorded Successfully!</p>
          <p className="text-sm mt-1">Amount: {formatCurrency(amount)}</p>
          <p className="text-sm text-gray-600">Date: {displayDateTime}</p>
        </div>
      );
      console.log("date time for payment collection:", displayDateTime)
      if (membershipPaymentAmount > 0) {
        successMessage = (
          <>
            {successMessage}
            <p className="text-sm text-blue-600">Membership: {formatCurrency(membershipPaymentAmount)}</p>
          </>
        );
      }
      
      if (ptPaymentAmount > 0) {
        successMessage = (
          <>
            {successMessage}
            <p className="text-sm text-purple-600">PT: {formatCurrency(ptPaymentAmount)}</p>
          </>
        );
      }
      
      successMessage = (
        <>
          {successMessage}
          {isFull && <p className="text-sm text-green-600">All balances cleared!</p>}
          {!isFull && (
            <p className="text-sm text-amber-600">Remaining balance: {formatCurrency(remainingBalance)}</p>
          )}
          {!isFull && nextPaymentDate && (
            <p className="text-sm text-blue-600">Next payment date: {formatDate(nextPaymentDate)}</p>
          )}
        </>
      );
      
      toast.success(successMessage, { duration: 5000 });
      
      closeModal();
      await fetchBalanceData();
      
    } catch (error) {
      console.error('Payment error details:', error);
      
      let errorMessage = 'Failed to record payment';
      let statusCode = error.response?.status;
      let serverDetail = error.response?.data?.detail;
      
      if (statusCode === 401) {
        errorMessage = 'Your session has expired. Please login again.';
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else if (statusCode === 403) {
        errorMessage = 'You do not have permission to record payments';
      } else if (statusCode === 404) {
        errorMessage = 'Membership or PT session not found. Please refresh the page and try again.';
      } else if (statusCode === 422) {
        errorMessage = 'Validation error: ' + (serverDetail || 'Please check the payment details');
      } else if (statusCode === 500) {
        errorMessage = 'Server error. Please try again later.';
      }
      
      if (serverDetail && typeof serverDetail === 'string') {
        errorMessage = serverDetail;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      toast.error(errorMessage);
      
      setErrorDetails({
        status: statusCode,
        message: serverDetail,
        requestData: {
          membership_id: member.membership_id,
          pt_session_id: member.pt_session_id,
          amount: amount,
          payment_method: paymentMethod,
          payment_date: paymentDate
        }
      });
      
    } finally {
      setProcessingPayment(false);
    }
  };

  const closeModal = () => {
    setShowPaymentModal(false);
    setSelectedMember(null);
    setPaymentAmount('');
    setPaymentNotes('');
    setPaymentMethod('cash');
    setPaymentDate('');
    setNextPaymentDate('');
    setErrorDetails(null);
    setPaymentHistory([]);
    setShowPaymentHistory(false);
    setShowClearBalanceModal(false);
    setMemberToClear(null);
    setClearBalanceType('all');
    setPaymentAllocation({ membership: 0, pt: 0 });
  };

  const openPaymentModal = (member) => {
    setSelectedMember(member);
    setPaymentAmount('');
    setPaymentNotes('');
    setPaymentMethod('cash');
    const today = new Date();
    setPaymentDate(today.toISOString().split('T')[0]);
    setNextPaymentDate('');
    setErrorDetails(null);
    setPaymentHistory([]);
    setShowPaymentHistory(false);
    setPaymentAllocation({ membership: 0, pt: 0 });
    setShowPaymentModal(true);
  };

  const openEditScheduleModal = (member) => {
    if (!member?.membership_id) {
      toast.error('No membership record found to schedule a payment date');
      return;
    }
    setMemberToEditSchedule(member);
    setEditNextPaymentDate(toIstDateInput(member.next_payment_date) || getMinDate());
    setEditScheduleNotes('');
    setShowEditScheduleModal(true);
  };

  const closeEditScheduleModal = () => {
    setShowEditScheduleModal(false);
    setMemberToEditSchedule(null);
    setEditNextPaymentDate('');
    setEditScheduleNotes('');
  };

  const handleUpdateNextPaymentDate = async () => {
    if (!memberToEditSchedule?.membership_id) return;
    if (!editNextPaymentDate) {
      toast.error('Please select a next payment date');
      return;
    }

    setSavingSchedule(true);
    try {
      await api.put(`/gym/memberships/${memberToEditSchedule.membership_id}/payment-schedule`, {
        next_payment_date: editNextPaymentDate,
        notes: editScheduleNotes.trim() || undefined
      });

      toast.success(
        `Next payment date updated to ${formatDate(editNextPaymentDate)} for ${memberToEditSchedule.member_name}`
      );
      closeEditScheduleModal();
      await fetchBalanceData();
    } catch (error) {
      console.error('Error updating next payment date:', error);
      toast.error(error.response?.data?.detail || 'Failed to update next payment date');
    } finally {
      setSavingSchedule(false);
    }
  };

  const openClearBalanceModal = (member) => {
    setMemberToClear(member);
    setClearBalanceNotes('');
    setClearBalanceType('all');
    setShowClearBalanceModal(true);
  };

  const handleClearBalance = async () => {
    if (!memberToClear) return;
    
    setClearingBalance(true);
    try {
      const removeMembership = clearBalanceType === 'all' || clearBalanceType === 'membership';
      const removePt = clearBalanceType === 'all' || clearBalanceType === 'pt';
      const membershipDue = removeMembership ? (memberToClear.balance_due || 0) : 0;
      const ptDue = removePt ? (memberToClear.pt_balance || 0) : 0;
      const amountToRemove = membershipDue + ptDue;
      
      if (amountToRemove <= 0) {
        toast.info('No selected balance to remove');
        setShowClearBalanceModal(false);
        setMemberToClear(null);
        setClearingBalance(false);
        return;
      }

      const response = await api.post('/gym/balance/remove-entry', {
        member_id: memberToClear.member_id,
        membership_id: memberToClear.membership_id || null,
        pt_session_id: memberToClear.pt_session_id || null,
        remove_membership_balance: removeMembership,
        remove_pt_balance: removePt,
        notes: clearBalanceNotes || 'Wrong balance entry removed'
      });

      toast.success(
        <div>
          <p className="font-bold">✓ Balance Entry Removed!</p>
          <p className="text-sm mt-1">Removed: {formatCurrency(response.data?.total_removed ?? amountToRemove)}</p>
          <p className="text-xs text-green-700">Revenue unchanged & biometric access updated</p>
          {clearBalanceNotes && (
            <p className="text-sm text-gray-600 mt-1">Note: {clearBalanceNotes}</p>
          )}
        </div>,
        { duration: 5000 }
      );
      
      setShowClearBalanceModal(false);
      setMemberToClear(null);
      setClearBalanceNotes('');
      await fetchBalanceData();
      
    } catch (error) {
      console.error('Remove balance error:', error);
      toast.error(error.response?.data?.detail || 'Failed to remove balance entry');
    } finally {
      setClearingBalance(false);
    }
  };

  const handleDeletePaymentEntry = async (payment) => {
    if (!payment?.id || typeof payment.id !== 'number') {
      toast.error('Cannot delete this payment entry (missing valid ID)');
      return;
    }
    const amtText = formatCurrency(payment.amount || 0);
    if (!window.confirm(
      `Remove this wrong payment entry of ${amtText}?\n\n` +
      `This will reverse the payment from the member's balance, update revenue, and re-sync biometric door access.`
    )) {
      return;
    }

    setDeletingPaymentId(payment.id);
    try {
      await api.delete(`/gym/payments/${payment.id}`);
      toast.success(`Removed payment of ${amtText}. Balance & biometric access updated.`);

      if (selectedMember?.member_id) {
        await fetchPaymentHistory(selectedMember.member_id);
        try {
          const balRes = await api.get(`/gym/members/${selectedMember.member_id}/balance`);
          if (balRes.data) {
            setSelectedMember(prev => prev ? {
              ...prev,
              balance_due: balRes.data.balance_due ?? prev.balance_due,
              pt_balance: balRes.data.pt_balance ?? prev.pt_balance,
              amount_paid: balRes.data.amount_paid ?? prev.amount_paid,
              has_pt_balance: (balRes.data.pt_balance ?? prev.pt_balance ?? 0) > 0,
            } : prev);
          }
        } catch (_) { /* ignore */ }
      }
      await fetchBalanceData();
      window.dispatchEvent(new CustomEvent('paymentDeleted', { detail: { paymentId: payment.id } }));
    } catch (error) {
      console.error('Error deleting balance payment entry:', error);
      toast.error(error.response?.data?.detail || 'Failed to remove payment entry');
    } finally {
      setDeletingPaymentId(null);
    }
  };

  const togglePaymentHistory = async (member) => {
    if (showPaymentHistory && selectedMember?.member_id === member.member_id && showPaymentModal) {
      setShowPaymentHistory(false);
      return;
    }
    
    if (!showPaymentModal) {
      setSelectedMember(member);
      setShowPaymentModal(true);
      setTimeout(async () => {
        setShowPaymentHistory(true);
        await fetchPaymentHistory(member.member_id);
      }, 100);
      return;
    }
    
    setSelectedMember(member);
    setShowPaymentHistory(true);
    await fetchPaymentHistory(member.member_id);
  };

  // ============================================================
  // HANDLE SEND BALANCE NOTIFICATION (WHATSAPP + EMAIL)
  // ============================================================
  const handleSendBalanceNotification = async (member) => {
    const totalDue = getTotalBalance(member);
    if (totalDue <= 0) {
      toast.error('This member has no outstanding balance.');
      return;
    }

    setNotifyingMemberId(member.member_id);
    const toastId = toast.loading(`Sending balance notice to ${member.member_name}...`);

    try {
      const response = await api.post('/whatsapp/send-balance-notification', {
        member_id: member.member_id,
        balance_amount: totalDue
      });

      toast.dismiss(toastId);
      if (response.data?.success) {
        const channels = response.data?.channels?.length > 0 ? response.data.channels.join(' & ') : 'WhatsApp';
        toast.success(`✅ Balance notice of ${formatCurrency(totalDue)} sent to ${member.member_name} via ${channels}!`);
      } else {
        toast.error(response.data?.message || 'Failed to send balance notice. Check WhatsApp logs.');
      }
    } catch (error) {
      toast.dismiss(toastId);
      console.error('Error sending balance notice:', error);
      toast.error(error.response?.data?.detail || error.message || 'Failed to send balance notice.');
    } finally {
      setNotifyingMemberId(null);
    }
  };

  const handleNotifyAllWithBalance = async () => {
    const count = overview.members_with_balance || 0;
    if (count <= 0) {
      toast.error('No members currently have an outstanding balance.');
      return;
    }

    if (!window.confirm(`Send WhatsApp & Email balance notice to all ${count} members with pending dues?`)) {
      return;
    }

    setNotifyingAll(true);
    const toastId = toast.loading(`Queueing balance notifications for ${count} members...`);

    try {
      const response = await api.post('/whatsapp/send-bulk-balance-notifications', {});
      toast.dismiss(toastId);
      if (response.data?.success) {
        toast.success(`✅ Queued balance notices for ${response.data.total_queued || count} members!`);
      } else {
        toast.error(response.data?.message || 'Failed to queue balance notifications.');
      }
    } catch (error) {
      toast.dismiss(toastId);
      console.error('Error sending bulk balance notifications:', error);
      toast.error(error.response?.data?.detail || error.message || 'Failed to queue balance notifications.');
    } finally {
      setNotifyingAll(false);
    }
  };

  const getStatusBadge = (member) => {
    const totalBalance = getTotalBalance(member);
    if (totalBalance <= 0) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="h-3 w-3 mr-1" />
          Paid
        </span>
      );
    } else if (member.payment_status === 'overdue' || (member.next_payment_date && toIstDateInput(member.next_payment_date) < toIstDateInput(new Date()))) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <AlertCircle className="h-3 w-3 mr-1" />
          Overdue
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Clock className="h-3 w-3 mr-1" />
          Pending
        </span>
      );
    }
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getSuggestedDates = () => {
    const suggestions = [];
    const today = new Date();
    
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    suggestions.push(nextWeek);
    
    const nextTwoWeeks = new Date(today);
    nextTwoWeeks.setDate(today.getDate() + 14);
    suggestions.push(nextTwoWeeks);
    
    const nextMonth = new Date(today);
    nextMonth.setMonth(today.getMonth() + 1);
    suggestions.push(nextMonth);
    
    return suggestions;
  };

  // ===== EXPORT TO EXCEL =====
  const handleExportToExcel = async () => {
    setExporting(true);
    try {
      toast.loading('Preparing balance report...', { id: 'export' });
      
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (!showPaidOnly) params.append('has_balance', 'true');
      params.append('limit', '10000');
      
      const response = await api.get(`/gym/members/balances?${params.toString()}`);
      let allMembers = response.data || [];
      
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        allMembers = allMembers.filter(m => {
          const joinDate = m.start_date ? new Date(m.start_date) : null;
          if (!joinDate) return true;
          return joinDate >= start && joinDate <= end;
        });
      }
      
      if (allMembers.length === 0) {
        toast.dismiss('export');
        toast.info('No data to export for the selected date range');
        setExporting(false);
        return;
      }
      
      const excelData = allMembers.map((member, index) => ({
        'S.No': index + 1,
        'Member ID': member.member_id || '',
        'Member Name': member.member_name || '',
        'Phone': member.member_phone || '',
        'Email': member.member_email || '',
        'Plan': member.plan_name || '',
        'Start Date': member.start_date ? formatDate(member.start_date) : '',
        'End Date': member.end_date ? formatDate(member.end_date) : '',
        'Membership Balance (₹)': member.balance_due || 0,
        'PT Balance (₹)': member.pt_balance || 0,
        'Total Balance (₹)': (member.balance_due || 0) + (member.pt_balance || 0),
        'Payment Status': member.payment_status || '',
        'Next Payment Date': member.next_payment_date ? formatDate(member.next_payment_date) : '',
        'Last Payment Date': member.last_payment_date ? formatDate(member.last_payment_date) : '',
        'Has PT Balance': member.has_pt_balance ? 'Yes' : 'No',
      }));
      
      const totalMembershipBalance = allMembers.reduce((sum, m) => sum + (m.balance_due || 0), 0);
      const totalPtBalance = allMembers.reduce((sum, m) => sum + (m.pt_balance || 0), 0);
      const totalBalance = totalMembershipBalance + totalPtBalance;
      
      excelData.push({
        'S.No': '',
        'Member ID': '',
        'Member Name': '',
        'Phone': '',
        'Email': '',
        'Plan': '',
        'Start Date': '',
        'End Date': '',
        'Membership Balance (₹)': '',
        'PT Balance (₹)': '',
        'Total Balance (₹)': '',
        'Payment Status': '',
        'Next Payment Date': '',
        'Last Payment Date': '',
        'Has PT Balance': ''
      });
      
      excelData.push({
        'S.No': 'TOTAL',
        'Member ID': '',
        'Member Name': '',
        'Phone': '',
        'Email': '',
        'Plan': '',
        'Start Date': '',
        'End Date': '',
        'Membership Balance (₹)': totalMembershipBalance,
        'PT Balance (₹)': totalPtBalance,
        'Total Balance (₹)': totalBalance,
        'Payment Status': '',
        'Next Payment Date': '',
        'Last Payment Date': '',
        'Has PT Balance': ''
      });
      
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);
      
      const colWidths = [
        { wch: 8 },   // S.No
        { wch: 12 },  // Member ID
        { wch: 25 },  // Member Name
        { wch: 15 },  // Phone
        { wch: 25 },  // Email
        { wch: 20 },  // Plan
        { wch: 15 },  // Start Date
        { wch: 15 },  // End Date
        { wch: 20 },  // Membership Balance
        { wch: 15 },  // PT Balance
        { wch: 18 },  // Total Balance
        { wch: 15 },  // Payment Status
        { wch: 18 },  // Next Payment Date
        { wch: 18 },  // Last Payment Date
        { wch: 15 },  // Has PT Balance
      ];
      ws['!cols'] = colWidths;
      
      XLSX.utils.book_append_sheet(wb, ws, 'Balance Report');
      
      const summaryData = [
        ['Balance Report Summary'],
        [''],
        ['Generated On', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })],
        ['Date Range', startDate && endDate ? `${formatDate(startDate)} to ${formatDate(endDate)}` : 'All Time'],
        [''],
        ['Total Members', allMembers.length],
        ['Total Membership Balance', totalMembershipBalance],
        ['Total PT Balance', totalPtBalance],
        ['Total Balance Due', totalBalance],
        ['Members with Balance', allMembers.filter(m => (m.balance_due || 0) + (m.pt_balance || 0) > 0).length],
        ['Members with PT Balance', allMembers.filter(m => (m.pt_balance || 0) > 0).length],
        [''],
        ['Currency', currencySymbol],
        ['Exported By', user?.full_name || user?.username || 'System'],
      ];
      
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      wsSummary['!cols'] = [{ wch: 25 }, { wch: 30 }];
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
      
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      link.download = `Balance_Report_${dateStr}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.dismiss('export');
      toast.success(`Exported ${allMembers.length} members to Excel!`);
      
    } catch (error) {
      console.error('Export error:', error);
      toast.dismiss('export');
      toast.error('Failed to export balance report');
    } finally {
      setExporting(false);
    }
  };

  // Pagination calculations
  const totalPages = Math.ceil(members.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, members.length);
  const currentMembers = members.slice(startIndex, endIndex);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Payment Balance Tracker</h1>
        <p className="text-gray-500 mt-1">Track and manage member payment dues including PT balances</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Balance Due</p>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(overview.total_balance_due || 0)}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <Wallet className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">{overview.members_with_balance} members have dues</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Members with Balance</p>
              <p className="text-2xl font-bold text-orange-600">{overview.members_with_balance}</p>
            </div>
            <div className="bg-orange-100 p-3 rounded-full">
              <Users className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Need to collect payment</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Overdue Payments</p>
              <p className="text-2xl font-bold text-red-600">{overview.overdue_count}</p>
            </div>
            <div className="bg-red-100 p-3 rounded-full">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Past due date</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Upcoming Payments</p>
              <p className="text-2xl font-bold text-green-600">{overview.upcoming_payments}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Due in next 7 days</p>
        </div>

        {/* PT Balance Card */}
        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">PT Balance</p>
              <p className="text-2xl font-bold text-purple-600">{formatCurrency(overview.total_pt_balance || 0)}</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <Dumbbell className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">{overview.members_with_pt_balance || 0} members have PT dues</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by member name or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <button
              onClick={() => setShowDateFilter(!showDateFilter)}
              className={`flex items-center gap-2 px-3 py-2 border rounded-lg transition-colors ${
                showDateFilter ? 'bg-blue-50 border-blue-300 text-blue-600' : 'border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Calendar className="h-4 w-4" />
              <span className="text-sm">Date Range</span>
              {(startDate || endDate) && (
                <span className="ml-1 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">
                  Active
                </span>
              )}
            </button>
          </div>
          
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={showPaidOnly}
                onChange={(e) => setShowPaidOnly(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              Show paid members only
            </label>
            
            {overview.members_with_balance > 0 && (
              <button
                onClick={handleNotifyAllWithBalance}
                disabled={notifyingAll}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm"
                title="Send WhatsApp & Email balance notice to all members with dues"
              >
                {notifyingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {notifyingAll ? 'Queueing...' : `Notify All (${overview.members_with_balance})`}
              </button>
            )}

            <button
              onClick={handleExportToExcel}
              disabled={exporting || members.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              {exporting ? 'Exporting...' : 'Export Excel'}
            </button>
            
            <button
              onClick={fetchBalanceData}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>
        
        {/* Date Range Filter Panel */}
        {showDateFilter && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const now = new Date();
                    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                    setStartDate(firstDay.toISOString().split('T')[0]);
                    setEndDate(lastDay.toISOString().split('T')[0]);
                  }}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  This Month
                </button>
                <button
                  onClick={() => {
                    const now = new Date();
                    const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                    const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
                    setStartDate(firstDay.toISOString().split('T')[0]);
                    setEndDate(lastDay.toISOString().split('T')[0]);
                  }}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Last Month
                </button>
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Clear
                </button>
              </div>
              <div className="text-xs text-gray-400 ml-2">
                {startDate && endDate ? (
                  <span>Showing data from {formatDate(startDate)} to {formatDate(endDate)}</span>
                ) : (
                  <span>Showing all data</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Balance Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Membership Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PT Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Next Payment</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
                  </td>
                </tr>
              ) : currentMembers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    {searchTerm ? 'No members found matching your search' : 'No members with balance due'}
                  </td>
                </tr>
              ) : (
                currentMembers.map((member) => {
                  const totalBalance = getTotalBalance(member);
                  return (
                    <tr key={member.member_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">{member.member_name}</p>
                          <p className="text-sm text-gray-500">{member.member_phone}</p>
                          {member.member_email && (
                            <p className="text-xs text-gray-400">{member.member_email}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm text-gray-900">{member.plan_name}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(member.start_date).toLocaleDateString()} - {new Date(member.end_date).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className={`text-sm font-medium ${member.balance_due > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                          {formatCurrency(member.balance_due || 0)}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          {member.has_pt_balance ? (
                            <p className={`text-sm font-medium ${member.pt_balance > 0 ? 'text-purple-600' : 'text-green-600'}`}>
                              {formatCurrency(member.pt_balance || 0)}
                            </p>
                          ) : (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                          {member.has_pt_balance && (
                            <Dumbbell className="h-3.5 w-3.5 text-purple-400" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className={`text-sm font-bold ${totalBalance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {formatCurrency(totalBalance)}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(member)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {member.next_payment_date ? (
                            <div>
                              <p className="text-sm text-gray-900">
                                {formatDate(member.next_payment_date)}
                              </p>
                              {toIstDateInput(member.next_payment_date) < toIstDateInput(new Date()) && totalBalance > 0 && (
                                <p className="text-xs text-red-500">Overdue!</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">Not set</span>
                          )}
                          {member.membership_id && totalBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => openEditScheduleModal(member)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                              title={member.next_payment_date ? 'Edit Next Payment Date' : 'Set Next Payment Date'}
                            >
                              <Pencil className="h-3 w-3" />
                              {member.next_payment_date ? 'Edit' : 'Set'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          {totalBalance > 0 && (
                            <button
                              onClick={() => handleSendBalanceNotification(member)}
                              disabled={notifyingMemberId === member.member_id}
                              className="inline-flex items-center px-3 py-1.5 bg-emerald-50 text-emerald-700 text-sm rounded-lg hover:bg-emerald-100 transition-colors border border-emerald-200"
                              title="Send WhatsApp & Email Balance Notice"
                            >
                              {notifyingMemberId === member.member_id ? (
                                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                              ) : (
                                <MessageCircle className="h-4 w-4 mr-1 text-emerald-600" />
                              )}
                              Notify
                            </button>
                          )}
                          {totalBalance > 0 && (
                            <button
                              onClick={() => openPaymentModal(member)}
                              className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                            >
                              <CreditCard className="h-4 w-4 mr-1" />
                              Collect
                            </button>
                          )}
                          <button
                            onClick={() => togglePaymentHistory(member)}
                            className="inline-flex items-center px-3 py-1.5 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200 transition-colors"
                            title="View Payment History"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          {totalBalance > 0 && (
                            <button
                              onClick={() => openClearBalanceModal(member)}
                              className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 text-sm rounded-lg hover:bg-red-100 transition-colors"
                              title="Remove Wrong Balance Entry"
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Remove
                            </button>
                          )}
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
        {!loading && members.length > 0 && (
          <div className="px-6 py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-700">
              Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
              <span className="font-medium">{endIndex}</span> of{' '}
              <span className="font-medium">{members.length}</span> members
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm text-gray-700">
                Page <span className="font-medium">{currentPage}</span> of{' '}
                <span className="font-medium">{totalPages}</span>
              </span>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal with PT Support */}
      {showPaymentModal && selectedMember && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-gray-900">Record Payment</h2>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Member Info */}
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Member Details</p>
                <p className="font-semibold text-gray-900">{selectedMember.member_name}</p>
                <p className="text-sm text-gray-500">{selectedMember.member_phone}</p>
                <div className="mt-3 pt-3 border-t border-gray-200 space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Plan:</span>
                    <span className="font-medium text-gray-800">{selectedMember.plan_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Membership Balance:</span>
                    <span className="font-medium text-orange-600">{formatCurrency(selectedMember.balance_due || 0)}</span>
                  </div>
                  {selectedMember.has_pt_balance && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 flex items-center gap-1">
                        <Dumbbell className="h-3.5 w-3.5 text-purple-400" />
                        PT Balance:
                      </span>
                      <span className="font-medium text-purple-600">{formatCurrency(selectedMember.pt_balance || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-semibold border-t border-gray-200 pt-1.5 mt-1.5">
                    <span className="text-gray-700">Total Balance Due:</span>
                    <span className="text-red-600">{formatCurrency(getTotalBalance(selectedMember))}</span>
                  </div>
                </div>
              </div>

              {/* Payment Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Date <span className="text-gray-400 text-xs">(Select date)</span>
                </label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                  />
                </div>
              </div>

              {/* Payment Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Amount <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-sm">{currencySymbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                    placeholder="0.00"
                    min="0.01"
                    max={getTotalBalance(selectedMember)}
                  />
                </div>

                {/* Quick amount buttons */}
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentAmount(String(getTotalBalance(selectedMember)))}
                    className="flex-1 py-1.5 text-xs font-medium bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    Pay Full ({formatCurrency(getTotalBalance(selectedMember))})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentAmount(String(Math.floor(getTotalBalance(selectedMember) / 2)))}
                    className="flex-1 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    Pay Half ({formatCurrency(Math.floor(getTotalBalance(selectedMember) / 2))})
                  </button>
                </div>

                {/* Payment Allocation Breakdown */}
                {paymentAmount && parseFloat(paymentAmount) > 0 && selectedMember && (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1.5">Payment Allocation</p>
                    <div className="space-y-1 text-sm">
                      {paymentAllocation.membership > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Membership:</span>
                          <span className="font-medium text-blue-600">{formatCurrency(paymentAllocation.membership)}</span>
                        </div>
                      )}
                      {paymentAllocation.pt > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 flex items-center gap-1">
                            <Dumbbell className="h-3 w-3 text-purple-400" />
                            PT:
                          </span>
                          <span className="font-medium text-purple-600">{formatCurrency(paymentAllocation.pt)}</span>
                        </div>
                      )}
                      {paymentAllocation.membership === 0 && paymentAllocation.pt === 0 && (
                        <p className="text-xs text-gray-400">No allocation (amount exceeds total balance)</p>
                      )}
                      <div className="flex justify-between pt-1 border-t border-gray-200 font-medium">
                        <span className="text-gray-700">Total:</span>
                        <span className="text-gray-900">{formatCurrency(parseFloat(paymentAmount) || 0)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Payment feedback */}
                {paymentAmount && parseFloat(paymentAmount) > 0 && (
                  <div className={`mt-2 p-3 rounded-lg text-sm ${isFullPayment ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
                    {isFullPayment ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-green-700">
                          <CheckCircle className="h-4 w-4 flex-shrink-0" />
                          <span className="font-medium">Full payment — all balances will be cleared ✓</span>
                        </div>
                        {selectedMember.has_pt_balance && (
                          <p className="text-xs text-purple-600 pl-6">✓ PT balance will be cleared</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1 text-amber-700">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <span className="font-medium">Partial payment</span>
                        </div>
                        <div className="flex justify-between text-xs pl-6">
                          <span>Remaining balance after this payment:</span>
                          <span className="font-bold text-red-600">{formatCurrency(getTotalBalance(selectedMember) - parseFloat(paymentAmount))}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                >
                  <option value="cash">💵 Cash</option>
                  <option value="card">💳 Card</option>
                  <option value="upi">📱 UPI</option>
                  <option value="bank_transfer">🏦 Bank Transfer</option>
                </select>
              </div>

              {/* Next Payment Date - Only show for partial payments */}
              {!isFullPayment && parseFloat(paymentAmount) > 0 && getTotalBalance(selectedMember) - parseFloat(paymentAmount) > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Next Payment Date
                    <span className="text-gray-400 text-xs ml-1">(optional)</span>
                  </label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="date"
                      value={nextPaymentDate}
                      onChange={(e) => setNextPaymentDate(e.target.value)}
                      min={getMinDate()}
                      className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                    />
                  </div>
                  
                  {/* Suggested dates */}
                  <div className="mt-2">
                    <p className="text-xs text-gray-500 mb-1.5">Suggested dates:</p>
                    <div className="flex gap-2 flex-wrap">
                      {getSuggestedDates().map((date, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setNextPaymentDate(date.toISOString().split('T')[0])}
                          className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-md hover:bg-blue-100 hover:text-blue-700 transition-colors"
                        >
                          {formatDate(date.toISOString().split('T')[0])}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  rows="2"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm resize-none"
                  placeholder="e.g. Partial payment, rest to be paid next week..."
                />
              </div>

              {/* Payment History Section */}
              <div className="border rounded-lg overflow-hidden">
                <div 
                  className="bg-gray-50 px-4 py-2 border-b flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => {
                    if (showPaymentHistory) {
                      setShowPaymentHistory(false);
                    } else {
                      setShowPaymentHistory(true);
                      fetchPaymentHistory(selectedMember.member_id);
                    }
                  }}
                >
                  <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide flex items-center gap-2">
                    <History className="h-3.5 w-3.5" />
                    Payment History
                    <span className="text-xs text-gray-400 font-normal">({paymentHistory.length} payments)</span>
                  </span>
                  <span className="text-xs text-blue-600">
                    {showPaymentHistory ? 'Hide ▲' : 'Show ▼'}
                  </span>
                </div>
                
                {showPaymentHistory && (
                  <div>
                    {loadingHistory ? (
                      <div className="p-6 text-center">
                        <Loader2 className="h-6 w-6 animate-spin text-blue-500 mx-auto" />
                        <p className="text-xs text-gray-400 mt-2">Loading payment history...</p>
                      </div>
                    ) : paymentHistory.length === 0 ? (
                      <div className="p-6 text-center">
                        <div className="text-gray-300 mb-2">
                          <History className="h-10 w-10 mx-auto" />
                        </div>
                        <p className="text-sm text-gray-400">No payment records found</p>
                        <p className="text-xs text-gray-300 mt-1">Payments will appear here once recorded</p>
                      </div>
                    ) : (
                      <div className="max-h-60 overflow-y-auto divide-y divide-gray-100">
                        {paymentHistory.map((payment, index) => (
                          <div key={payment.id || index} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${
                                  payment.amount > 0 ? 'bg-green-100' : 'bg-red-100'
                                }`}>
                                  <CreditCard className={`h-4 w-4 ${
                                    payment.amount > 0 ? 'text-green-600' : 'text-red-600'
                                  }`} />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">
                                    {formatCurrency(payment.amount)}
                                  </p>
                                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                    <span className="text-xs text-gray-500 capitalize">
                                      {payment.payment_method}
                                    </span>
                                    {payment.payment_type === 'pt' && (
                                      <span className="text-xs px-1.5 py-0.5 rounded bg-purple-100 text-purple-700">
                                        PT
                                      </span>
                                    )}
                                    {payment.status && (
                                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                                        payment.status === 'completed' || payment.status === 'paid' ? 'bg-green-100 text-green-700' :
                                        payment.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                        'bg-gray-100 text-gray-600'
                                      }`}>
                                        {payment.status}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <p className="text-xs text-gray-500">
                                    {formatDateTime(payment.payment_date)}
                                  </p>
                                  {payment.notes && (
                                    <p className="text-xs text-gray-400 max-w-[160px] truncate mt-0.5">
                                      {payment.notes}
                                    </p>
                                  )}
                                </div>
                                {typeof payment.id === 'number' && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePaymentEntry(payment)}
                                    disabled={deletingPaymentId === payment.id}
                                    className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                    title="Remove wrong payment entry"
                                  >
                                    {deletingPaymentId === payment.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Error Display */}
              {errorDetails && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-red-700 mb-1">Debug Info:</p>
                  <p className="text-xs text-red-600">Status: {errorDetails.status}</p>
                  <p className="text-xs text-red-600 break-all">Message: {errorDetails.message || 'No details'}</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl sticky bottom-0">
              <button
                onClick={closeModal}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handlePartialPayment(selectedMember)}
                disabled={processingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0}
                className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                {processingPayment ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {processingPayment ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Balance Confirmation Modal */}
      {showClearBalanceModal && memberToClear && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Remove Wrong Balance</h3>
                  <p className="text-xs text-gray-500">Removes pending balance without adding fake revenue</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowClearBalanceModal(false);
                  setMemberToClear(null);
                  setClearBalanceNotes('');
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-700 font-medium">Member:</span>
                  <span className="font-semibold text-gray-900">{memberToClear.member_name}</span>
                </div>
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-gray-700 font-medium">Membership Balance:</span>
                  <span className="font-medium text-orange-600">{formatCurrency(memberToClear.balance_due || 0)}</span>
                </div>
                {memberToClear.has_pt_balance && (
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-gray-700 font-medium flex items-center gap-1">
                      <Dumbbell className="h-3.5 w-3.5 text-purple-400" />
                      PT Balance:
                    </span>
                    <span className="font-medium text-purple-600">{formatCurrency(memberToClear.pt_balance || 0)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm font-semibold border-t border-red-200 pt-2 mt-2">
                  <span className="text-gray-700">Total Balance to Remove:</span>
                  <span className="font-bold text-red-600">
                    {formatCurrency(
                      (clearBalanceType === 'all' || clearBalanceType === 'membership' ? (memberToClear.balance_due || 0) : 0) +
                      (clearBalanceType === 'all' || clearBalanceType === 'pt' ? (memberToClear.pt_balance || 0) : 0)
                    )}
                  </span>
                </div>
              </div>

              {(memberToClear.balance_due || 0) > 0 && memberToClear.has_pt_balance && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Which balance entry is wrong?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'all', label: 'Both' },
                      { id: 'membership', label: 'Membership' },
                      { id: 'pt', label: 'PT Only' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setClearBalanceType(opt.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${
                          clearBalanceType === opt.id
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
                <p className="text-sm text-yellow-800 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>This will remove the selected balance entry and set it to ₹0 without creating a fake payment or inflating revenue, and will automatically re-sync biometric door access.</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  rows="2"
                  value={clearBalanceNotes}
                  onChange={(e) => setClearBalanceNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm resize-none"
                  placeholder="e.g. Balance cleared due to adjustment, discount applied, etc."
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => {
                  setShowClearBalanceModal(false);
                  setMemberToClear(null);
                  setClearBalanceNotes('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearBalance}
                disabled={clearingBalance}
                className="flex items-center gap-2 px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                {clearingBalance ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {clearingBalance ? 'Removing...' : 'Remove Balance Entry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Next Payment Date Modal */}
      {showEditScheduleModal && memberToEditSchedule && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-blue-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <CalendarDays className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {memberToEditSchedule.next_payment_date ? 'Edit Next Payment Date' : 'Set Next Payment Date'}
                  </h3>
                  <p className="text-xs text-gray-500">{memberToEditSchedule.member_name}</p>
                </div>
              </div>
              <button
                onClick={closeEditScheduleModal}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-white/70 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Plan</span>
                  <span className="font-medium text-gray-900">{memberToEditSchedule.plan_name || 'Membership'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Remaining Balance</span>
                  <span className="font-bold text-red-600">{formatCurrency(getTotalBalance(memberToEditSchedule))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Due Date</span>
                  <span className="font-medium text-gray-900">
                    {memberToEditSchedule.next_payment_date ? formatDate(memberToEditSchedule.next_payment_date) : 'Not set'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Next Payment Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={editNextPaymentDate}
                  min={toIstDateInput(new Date())}
                  onChange={(e) => setEditNextPaymentDate(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {getSuggestedDates().map((date, idx) => {
                    const dateStr = toIstDateInput(date);
                    const labels = ['+7 Days', '+14 Days', '+1 Month'];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEditNextPaymentDate(dateStr)}
                        className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                          editNextPaymentDate === dateStr
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        {labels[idx]} ({formatDate(dateStr)})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Notes <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  rows="2"
                  value={editScheduleNotes}
                  onChange={(e) => setEditScheduleNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm resize-none"
                  placeholder="e.g. Member promised remaining balance next week"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50">
              <button
                type="button"
                onClick={closeEditScheduleModal}
                disabled={savingSchedule}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateNextPaymentDate}
                disabled={savingSchedule || !editNextPaymentDate}
                className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                {savingSchedule ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Calendar className="h-4 w-4" />
                )}
                {savingSchedule ? 'Saving...' : 'Save Date'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Balance;