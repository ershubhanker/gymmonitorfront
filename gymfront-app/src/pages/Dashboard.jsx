// src/pages/Dashboard.jsx - COMPLETE UPDATED WITH BILLING INTEGRATION
// Modified: Total Members and New Members are always visible (not hidden)
// Modified: Billing & Plan tab added under Account section

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LogOut, User, Bell, Settings, Activity, Users, DollarSign, TrendingUp,
  Dumbbell, CreditCard, Award, BarChart3, Clock as ClockIcon, AlertCircle,
  Menu, X, Home, UserPlus, Users as UsersIcon, Calendar as CalendarIcon,
  CreditCard as CreditCardIcon, BarChart, Target, ChevronDown, Loader,
  TrendingDown, UserCheck, UserMinus, Calendar, IndianRupee, Gift, Star,
  Flame, Zap, TrendingUp as TrendUp, MessageCircle, Mail, CheckCircle,
  Briefcase, Wallet, ChevronLeft, ChevronRight, Wifi, Phone,
  Mail as MailIcon, Clock, AlertTriangle, Eye, Shield, RefreshCw,
  MessageSquare, Send, Download, Filter, FileText, Utensils,
  Tag, CalendarRange, Clock as ClockIcon2, EyeOff,
  Crown, // ✅ NEW — icon for Billing & Plan sidebar item
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCache, CACHE_KEYS } from '../context/CacheContext';
import api, { API_BASE_URL } from '../services/api';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';

// Import your page components
import Members from './Members';
import Staff from './Staff';
import Profile from './Profile';
import Leads from './Leads';
import Expenses from './Expenses';
import Balance from './Balance';
import Payments from './Payments';
import DeviceManager from '../components/attendance/DeviceManager';
import LiveMonitoring from '../components/attendance/LiveMonitoring';
import AttendanceHistory from '../components/attendance/AttendanceHistory';
import StaffHours from '../components/attendance/StaffHours';
import MembershipPlans from './MembershipPlans';
import HistoricalInvoices from './HistoricalInvoices';
import SearchBar from '../components/SearchBar';
import ExpiringMembersCard from '../components/ExpiringMembersCard';
import FollowUpCard from '../components/FollowUpCard';
import DoneFollowUpCard from '../components/DoneFollowUpCard';
import BirthdayCard from '../components/BirthdayCard';
import WhatsAppLogs from './WhatsAppLogs';
import TrainerSchedule from '../components/TrainerSchedule';
import IrregularMembers from '../components/attendance/IrregularMembers';
import DietPlans from './DietPlans';
import WorkoutPlans from './WorkoutPlans';
import FollowUpPage from '../components/FollowUpPage';
import AddOns from './AddOns';
import PTPage from './PTPage';
import WhatsAppNotifications from './WhatsAppNotifications';
import WhatsAppContactNotice from '../components/WhatsAppContactNotice';
import WhatsAppChatScreen from '../components/admin/WhatsAppChatScreen';
import BillingSettings from './BillingSettings'; // ✅ NEW — SaaS billing tab
import MembershipUpgradesReport from '../components/MembershipUpgradesReport';
import PageNoticeBanner from '../components/PageNoticeBanner';

const AUTO_REFRESH_INTERVAL = 60000;

const CURRENCIES = [
  { symbol: '₹', label: 'Indian Rupee (INR)', flag: '🇮🇳' },
  { symbol: '$', label: 'US Dollar (USD)', flag: '🇺🇸' },
  { symbol: '€', label: 'Euro (EUR)', flag: '🇪🇺' },
  { symbol: '£', label: 'British Pound (GBP)', flag: '🇬🇧' },
  { symbol: '¥', label: 'Japanese Yen (JPY)', flag: '🇯🇵' },
  { symbol: '₩', label: 'South Korean Won (KRW)', flag: '🇰🇷' },
  { symbol: 'A$', label: 'Australian Dollar (AUD)', flag: '🇦🇺' },
  { symbol: 'C$', label: 'Canadian Dollar (CAD)', flag: '🇨🇦' },
  { symbol: 'CHF', label: 'Swiss Franc (CHF)', flag: '🇨🇭' },
  { symbol: 'AED', label: 'UAE Dirham (AED)', flag: '🇦🇪' },
  { symbol: 'SGD', label: 'Singapore Dollar (SGD)', flag: '🇸🇬' },
  { symbol: 'R', label: 'South African Rand (ZAR)', flag: '🇿🇦' },
];

const CurrencyPickerModal = ({ onSelect }) => {
  const [selected, setSelected] = React.useState('₹');
  const [saving, setSaving] = React.useState(false);

  const handleConfirm = async () => {
    setSaving(true);
    await onSelect(selected);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 animate-fade-in">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 text-white text-3xl mb-4 shadow-lg">
            💰
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Choose Your Currency</h2>
          <p className="text-gray-500 mt-2 text-sm">
            Select the currency to display across your dashboard.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6 max-h-64 overflow-y-auto pr-1">
          {CURRENCIES.map((c) => (
            <button
              key={c.symbol}
              onClick={() => setSelected(c.symbol)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                selected === c.symbol
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                  : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <span className="text-xl">{c.flag}</span>
              <div>
                <div className="font-bold text-base leading-none">{c.symbol}</div>
                <div className="text-xs text-gray-500 mt-0.5 leading-tight">{c.label.split(' (')[0]}</div>
              </div>
            </button>
          ))}
        </div>

        <button
          onClick={handleConfirm}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold py-3 rounded-xl hover:shadow-lg hover:scale-[1.02] transition-all disabled:opacity-60"
        >
          {saving ? (
            <><Loader className="h-4 w-4 animate-spin" /> Saving...</>
          ) : (
            <><CheckCircle className="h-5 w-5" /> Confirm — Use {selected}</>
          )}
        </button>
        <p className="text-center text-xs text-gray-400 mt-3">
          This will be remembered for all future logins.
        </p>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const { user, logout, updateCurrencySymbol } = useAuth();
  const { permissions, hasPermission, loading: permissionsLoading } = usePermissions();
  const { getCache, setCache, clearCache, clearCachePattern, invalidateCache } = useCache();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profileInitialTab, setProfileInitialTab] = useState('profile');

  const navigateToProfile = (subTab = 'profile') => {
    setProfileInitialTab(subTab);
    setActiveTab('profile');
  };
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [hideValues, setHideValues] = useState(() => {
    const saved = localStorage.getItem('gymmonitor_hide_values');
    return saved ? JSON.parse(saved) : false;
  });
  const [userRole, setUserRole] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState(null);
  const [followupsCount, setFollowupsCount] = useState(0);
  
  const [whatsappLogs, setWhatsappLogs] = useState([]);
  const [whatsappStats, setWhatsappStats] = useState(null);
  const [logFilter, setLogFilter] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    status: 'all'
  });
  
  const userMenuRef = useRef(null);
  const userButtonRef = useRef(null);

  // SaaS plan expiry & admin notification states
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsData, setNotificationsData] = useState({
    plan_alert: null,
    recent_alerts: [],
    unread_count: 0
  });
  const notifMenuRef = useRef(null);
  const notifButtonRef = useRef(null);

  // ─── PERMISSION CHECKS ──────────────────────────────
  const canViewDashboard = hasPermission('view_dashboard');
  const effectiveRole = user?.role || userRole;
  const isAdmin = effectiveRole === 'gym_owner' || effectiveRole === 'super_admin';
  
  // Base section permissions (declared first)
  const canViewMembers = isAdmin || hasPermission('view_members');
  const canViewPayments = isAdmin || hasPermission('view_payments');
  const canViewMemberships = isAdmin || hasPermission('view_memberships');
  const canViewBalances = isAdmin || hasPermission('view_balances');
  const canViewStaff = isAdmin || hasPermission('view_staff');
  const canViewExpenses = isAdmin || hasPermission('view_expenses');
  const canViewAttendance = isAdmin || hasPermission('view_attendance');
  const canViewDevices = isAdmin || hasPermission('view_devices');
  const canViewLeads = isAdmin || hasPermission('view_leads');
  const canViewWhatsApp = isAdmin || hasPermission('view_whatsapp') || hasPermission('manage_whatsapp');

  // Dashboard card stats permissions
  const canViewMemberStats = isAdmin || hasPermission('dashboard_view_member_stats') || canViewMembers;
  const canViewRevenueStats = isAdmin || hasPermission('dashboard_view_revenue_stats') || canViewPayments;
  const canViewExpenseStats = isAdmin || hasPermission('dashboard_view_expense_stats') || canViewExpenses;
  const canViewBalanceStats = isAdmin || hasPermission('dashboard_view_balance_stats') || canViewBalances;
  const canViewLeadStats = isAdmin || hasPermission('dashboard_view_lead_stats') || canViewLeads;
  const canViewStaffStats = isAdmin || hasPermission('dashboard_view_staff_stats') || canViewStaff;
  const canViewClasses = isAdmin || hasPermission('dashboard_view_classes');
  const canViewBirthdays = isAdmin || hasPermission('dashboard_view_birthdays') || canViewMemberStats || canViewMembers;
  const canViewActivity = isAdmin || hasPermission('dashboard_view_activity');
  const canViewAlerts = isAdmin || hasPermission('dashboard_view_alerts');

  // Tab & navigation permissions
  const canSeeDashboard = isAdmin || canViewDashboard || canViewMembers || canViewPayments || canViewAttendance;
  const canSeeMembers = isAdmin || canViewMembers;
  const canSeePayments = isAdmin || canViewPayments;
  const canSeeMemberships = isAdmin || canViewMemberships;
  const canSeeBalances = isAdmin || canViewBalances;
  const canSeeStaff = isAdmin || canViewStaff;
  const canSeeExpenses = isAdmin || canViewExpenses;
  const canSeeAttendance = isAdmin || canViewAttendance;
  const canSeeDevices = isAdmin || canViewDevices;
  const canSeeLeads = isAdmin || canViewLeads;
  const canSeeWhatsApp = isAdmin || canViewWhatsApp;

  // ✅ NEW — Only gym owners / super admins can manage SaaS billing
  const canSeeBilling = isAdmin;

  useEffect(() => {
    if (user?.role) {
      setUserRole(user.role);
      localStorage.setItem('userRole', user.role);
    } else {
      const storedRole = localStorage.getItem('userRole');
      if (storedRole) {
        setUserRole(storedRole);
      }
    }
  }, [user]);

  // Fetch admin notifications (SaaS plan expiry + security alerts)
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/gym/billing/notifications');
      if (res.data) {
        setNotificationsData(res.data);
      }
    } catch (err) {
      console.debug('Failed to fetch admin notifications:', err?.message);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, AUTO_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Close notifications dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notifMenuRef.current &&
        !notifMenuRef.current.contains(event.target) &&
        notifButtonRef.current &&
        !notifButtonRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const planAlert = notificationsData.plan_alert;
  const isExpiringSoon = Boolean(planAlert?.is_expiring_soon);
  const isExpired = Boolean(planAlert?.is_expired);
  const daysRemaining = planAlert?.days_remaining ?? 0;

  const [stats, setStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    inactiveMembers: 0,
    newMembersThisMonth: 0,
    monthlyRevenue: 0,
    todayCheckins: 0,
    pendingPayments: 0,
    expiringThisMonth: 0,
    expiringSoon: 0,
    totalRevenue: 0,
    revenueGrowth: 0,
    totalExpenses: 0,
    monthlyExpenses: 0,
    expenseGrowth: 0,
    netProfit: 0,
    profitMargin: 0,
    expenseByCategory: {},
    totalBalanceDue: 0,
    membersWithBalance: 0,
    overdueCount: 0,
    upcomingPayments: 0,
    averageAttendance: 0,
    peakHour: "N/A",
    popularClass: "N/A",
    memberRetention: 0,
    trainerCount: 0,
    membersByGender: {
      male: 0,
      female: 0,
      other: 0
    },
    recentMembers: [],
    recentPayments: [],
    membershipDistribution: {},
    expiringMembers: [],
    upcomingBirthdays: {
      members: [],
      staff: [],
      all: [],
      todayCount: 0,
      totalCount: 0
    },
    totalRefunds: 0,
    refundCount: 0,
    netRevenue: 0,
  });

  const [recentActivities, setRecentActivities] = useState([]);
  const [upcomingClasses, setUpcomingClasses] = useState([]);
  const [membersWithBalanceList, setMembersWithBalanceList] = useState([]);
  const [recentLeads, setRecentLeads] = useState([]);

  const hasAnyPermission = isAdmin || 
    hasPermission('view_members') || 
    hasPermission('view_payments') || 
    hasPermission('view_attendance') ||
    hasPermission('view_staff') ||
    hasPermission('view_expenses') ||
    hasPermission('view_leads') ||
    hasPermission('view_dashboard') ||
    hasPermission('view_whatsapp') ||
    hasPermission('manage_whatsapp');

  // ─── FETCH FOLLOWUPS COUNT ──────────────────────────────────────────────
  const fetchFollowupsCount = useCallback(async () => {
    if (!canSeeLeads) return;
    
    try {
      const response = await api.get('/gym/followups/today');
      if (response.data) {
        setFollowupsCount(response.data.count || 0);
      }
    } catch (error) {
      if (error.response?.status !== 403) {
        console.error('Error fetching followups count:', error);
      }
    }
  }, [canSeeLeads]);

  const fetchWhatsAppLogs = useCallback(async (date) => {
    try {
      const response = await api.get(`/whatsapp/logs?limit=100&start_date=${date}T00:00:00&end_date=${date}T23:59:59`);
      if (response.data) {
        setWhatsappLogs(response.data.logs || []);
      }
    } catch (error) {
      if (error.response?.status !== 403) {
        console.error('Error fetching WhatsApp logs:', error);
      }
    }
  }, []);

  const fetchWhatsAppStats = useCallback(async () => {
    try {
      const response = await api.get('/whatsapp/logs/stats');
      if (response.data) {
        setWhatsappStats(response.data);
      }
    } catch (error) {
      if (error.response?.status !== 403) {
        console.error('Error fetching WhatsApp stats:', error);
      }
    }
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const goToDashboard = () => {
    setActiveTab('dashboard');
    setSelectedLeadId(null);
    setSelectedMemberId(null);
    setSelectedStaffId(null);
  };

  const handleSearchSelect = (result) => {
    switch (result.type) {
      case 'member':
        setActiveTab('members');
        setSelectedMemberId(result.id);
        break;
      case 'lead':
        setActiveTab('leads');
        setSelectedLeadId(result.id);
        break;
      case 'staff':
        setActiveTab('staff');
        setSelectedStaffId(result.id);
        break;
      default:
        break;
    }
  };

  const exportLogs = async () => {
    try {
      const response = await api.get(`/whatsapp/logs/export?start_date=${logFilter.startDate}T00:00:00&end_date=${logFilter.endDate}T23:59:59`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `whatsapp_logs_${logFilter.startDate}_to_${logFilter.endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Logs exported successfully!');
    } catch (error) {
      console.error('Error exporting logs:', error);
      toast.error('Failed to export logs');
    }
  };

  useEffect(() => {
    if (user && !user.currency_symbol && !loading) {
      setShowCurrencyModal(true);
    }
  }, [user, loading]);

  const fetchSilently = async (url, options = {}) => {
    try {
      const response = await api.get(url, { ...options, silent: true });
      return { data: response.data, success: true };
    } catch (error) {
      if (error.response?.status === 403) {
        return { data: null, success: false, forbidden: true };
      }
      return { data: null, success: false };
    }
  };

  // ─── TOGGLE HIDE/SHOW VALUES ─────────────────────────────────────────────
  const toggleHideValues = useCallback(() => {
    setHideValues(prev => {
      const newValue = !prev;
      localStorage.setItem('gymmonitor_hide_values', JSON.stringify(newValue));
      return newValue;
    });
  }, []);

  // ─── HELPER: Check if value should be hidden ────────────────────────────
  // ALWAYS SHOW: totalMembers, newMembersThisMonth, activeMembers, inactiveMembers
  const shouldHideValue = (value, key) => {
    // List of keys that should ALWAYS be visible (never hidden)
    const alwaysVisibleKeys = [
      'totalMembers', 
      'newMembersThisMonth', 
      'activeMembers', 
      'inactiveMembers',
      'membersWithBalance',
      'membersByGender'
    ];
    
    // If the key is in the always-visible list, return false (don't hide)
    if (alwaysVisibleKeys.some(k => key && key.includes(k))) {
      return false;
    }
    
    // Otherwise, respect the hideValues setting
    return hideValues && value > 0;
  };

  // ─── CURRENCY FORMATTING ──────────────────────────────────────────────
  const currencySymbol = user?.currency_symbol || '₹';

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return `${currencySymbol} 0`;
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.abs(amount));
    
    if (amount < 0) {
      return `(${currencySymbol} ${formatted})`;
    }
    return `${currencySymbol} ${formatted}`;
  };

  // ─── FORMAT WITH HIDE/SHOW ──────────────────────────────────────────────
  const formatCurrencyMasked = (amount, key = '') => {
    if (shouldHideValue(amount, key)) {
      return '****';
    }
    return formatCurrency(amount);
  };

  const formatNumberMasked = (number, key = '') => {
    if (shouldHideValue(number, key)) {
      return '****';
    }
    return number?.toLocaleString() || 0;
  };

  // ─── FETCH DASHBOARD DATA ───────────────────────────────────────────────
  const fetchDashboardData = useCallback(async (silent = false) => {
    const cachedSnapshot = !silent ? getCache(CACHE_KEYS.DASHBOARD_STATS) : null;
    const hasHydratedSnapshot = Boolean(cachedSnapshot && cachedSnapshot.stats);

    if (hasHydratedSnapshot) {
      setStats(prev => ({ ...prev, ...cachedSnapshot.stats }));
      if (Array.isArray(cachedSnapshot.membersWithBalanceList)) {
        setMembersWithBalanceList(cachedSnapshot.membersWithBalanceList);
      }
      if (Array.isArray(cachedSnapshot.recentLeads)) {
        setRecentLeads(cachedSnapshot.recentLeads);
      }
      if (Array.isArray(cachedSnapshot.recentActivities)) {
        setRecentActivities(cachedSnapshot.recentActivities);
      }
      if (Array.isArray(cachedSnapshot.upcomingClasses)) {
        setUpcomingClasses(cachedSnapshot.upcomingClasses);
      }
      setLoading(false);
    } else if (!silent) {
      setLoading(true);
    }
    
    try {
      let statsData = { data: null };
      let membersData = { data: [] };
      let paymentsData = { data: [] };
      let membershipsData = { data: [] };
      let staffData = { data: [] };
      let balanceData = { data: {} };
      let balanceMembersData = { data: [] };
      let leadsData = { data: [] };
  
      const promises = [];
      const endpointMap = {};

      if (canSeeDashboard) {
        promises.push(fetchSilently('/gym/dashboard/stats/optimized'));
        endpointMap.stats = promises.length - 1;
      }
  
      if (canSeeMembers) {
        promises.push(fetchSilently('/gym/members?limit=30&sort=-created_at'));
        endpointMap.members = promises.length - 1;
      }
  
      if (canSeePayments) {
        promises.push(fetchSilently('/gym/payments?limit=10'));
        endpointMap.payments = promises.length - 1;
      }
  
      if (canSeeMemberships) {
        promises.push(fetchSilently('/gym/memberships?limit=20'));
        endpointMap.memberships = promises.length - 1;
      }
  
      if (canSeeStaff) {
        promises.push(fetchSilently('/gym/staff'));
        endpointMap.staff = promises.length - 1;
      }
  
      if (canSeeBalances) {
        promises.push(fetchSilently('/gym/balance/overview'));
        endpointMap.balance = promises.length - 1;
        promises.push(fetchSilently('/gym/members/balances?has_balance=true&limit=10'));
        endpointMap.balanceMembers = promises.length - 1;
      }
  
      if (canSeeLeads) {
        promises.push(fetchSilently('/gym/leads?limit=10'));
        endpointMap.leads = promises.length - 1;
      }
  
      const results = await Promise.all(promises);
  
      if (endpointMap.stats !== undefined) statsData = results[endpointMap.stats] || { data: null };
      if (endpointMap.members !== undefined) membersData = results[endpointMap.members];
      if (endpointMap.payments !== undefined) paymentsData = results[endpointMap.payments];
      if (endpointMap.memberships !== undefined) membershipsData = results[endpointMap.memberships];
      if (endpointMap.staff !== undefined) staffData = results[endpointMap.staff];
      if (endpointMap.balance !== undefined) balanceData = results[endpointMap.balance];
      if (endpointMap.balanceMembers !== undefined) balanceMembersData = results[endpointMap.balanceMembers];
      if (endpointMap.leads !== undefined) leadsData = results[endpointMap.leads];
  
      const statsApiData = statsData.data || {};
      
      let totalMembers = statsApiData.total_members || 0;
      let activeMembers = statsApiData.active_members || 0;
      let newMembersThisMonth = statsApiData.new_members_this_month || 0;
      
      const members = membersData.data || [];
      
      if (newMembersThisMonth === 0 && members.length > 0) {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        const calculatedNewMembers = members.filter(m => {
          const joinedDate = new Date(m.joined_date || m.created_at);
          return joinedDate.getMonth() === currentMonth && 
                 joinedDate.getFullYear() === currentYear;
        }).length;
        
        if (calculatedNewMembers > 0) {
          newMembersThisMonth = calculatedNewMembers;
        }
      }
  
      const inactiveMembers = totalMembers - activeMembers;
      const payments = paymentsData.data || [];
      const memberships = membershipsData.data || [];
      const staff = staffData.data || [];
      const balanceOverview = balanceData.data || {};
      const membersWithBalance = balanceMembersData.data || [];
      const leads = leadsData.data || [];
      
      const todayDate = new Date();
      const today = todayDate.toISOString().split('T')[0];
      const firstDayOfMonth = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1).toISOString().split('T')[0];
      
      const membersByGender = members.reduce((acc, m) => {
        const gender = m.gender || 'other';
        acc[gender] = (acc[gender] || 0) + 1;
        return acc;
      }, { male: 0, female: 0, other: 0 });
  
      const recentMembers = members
        .sort((a, b) => new Date(b.created_at || b.joined_date) - new Date(a.created_at || a.joined_date))
        .slice(0, 5)
        .map(m => ({
          id: m.id,
          name: m.full_name,
          joinedDate: new Date(m.joined_date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          }),
          avatar: m.profile_image 
            ? (m.profile_image.startsWith('http') ? m.profile_image : `${API_BASE_URL}${m.profile_image}`)
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(m.full_name)}&background=0D9488&color=fff`
        }));
  
      const currentYear = new Date().getFullYear();
      
      const allPayments = payments || [];
      const totalRevenue = statsApiData.total_revenue || 0;
      const monthlyRevenue = statsApiData.monthly_revenue || 0;
      const revenueGrowth = statsApiData.revenue_growth || 0;
      const totalRefunds = 0;
      const refundCount = 0;
      const netRevenue = totalRevenue;
  
      const pendingPayments = statsApiData.pending_payments !== undefined 
        ? statsApiData.pending_payments 
        : memberships.filter(m => m.payment_status === 'pending' || m.payment_status === 'PENDING').length;
  
      const thirtyDaysLater = new Date(todayDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const expiringThisMonth = statsApiData.expiring_this_month !== undefined 
        ? statsApiData.expiring_this_month 
        : memberships.filter(m => m.status === 'active' && m.end_date && m.end_date <= thirtyDaysLater && m.end_date >= today).length;
  
      const expiringSoon = statsApiData.expiring_soon !== undefined 
        ? statsApiData.expiring_soon 
        : memberships.filter(m => m.status === 'active' && m.end_date && m.end_date <= new Date(todayDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] && m.end_date >= today).length;
  
      const expiringMembers = (statsApiData.expiring_soon_members && statsApiData.expiring_soon_members.length > 0)
        ? statsApiData.expiring_soon_members.slice(0, 5).map(m => ({
            id: m.membership_id || m.id,
            memberId: m.member_id || m.id,
            memberName: m.member_name || 'Unknown Member',
            endDate: m.end_date ? new Date(m.end_date).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            }) : 'N/A',
            daysLeft: m.days_left ?? 0,
            planName: m.plan_name || 'Unknown Plan',
            avatar: m.profile_image || m.member_photo
              ? ((m.profile_image || m.member_photo).startsWith('http') ? (m.profile_image || m.member_photo) : `${API_BASE_URL}${m.profile_image || m.member_photo}`)
              : `https://ui-avatars.com/api/?name=${encodeURIComponent(m.member_name || 'Member')}&background=0D9488&color=fff`
          }))
        : memberships
          .filter(m => 
            m.status === 'active' && 
            m.end_date && 
            m.end_date <= new Date(todayDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] &&
            m.end_date >= today
          )
          .map(m => {
            const member = members.find(mem => mem.id === m.member_id);
            const memberData = member || m.member;
            const daysLeft = Math.ceil((new Date(m.end_date) - todayDate) / (1000 * 60 * 60 * 24));
            
            return {
              id: m.id,
              memberId: m.member_id,
              memberName: memberData?.full_name || m.member?.full_name || 'Unknown Member',
              endDate: new Date(m.end_date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              }),
              daysLeft,
              planName: m.plan?.name || 'Unknown Plan',
              avatar: memberData?.full_name 
                ? `https://ui-avatars.com/api/?name=${encodeURIComponent(memberData.full_name)}&background=0D9488&color=fff`
                : `https://ui-avatars.com/api/?name=Unknown&background=0D9488&color=fff`
            };
          })
          .sort((a, b) => a.daysLeft - b.daysLeft)
          .slice(0, 5);
  
      const todayCheckins = statsApiData.today_checkins || 0;
  
      const recentPayments = payments
        .sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date))
        .slice(0, 5)
        .map(p => {
          const member = members.find(m => m.id === p.member_id);
          const isRefund = p.amount < 0 || (p.notes && p.notes.includes('REFUND'));
          return {
            id: p.id,
            memberName: member?.full_name || 'Unknown',
            amount: p.amount,
            date: new Date(p.payment_date).toLocaleDateString('en-IN'),
            method: p.payment_method,
            isRefund: isRefund
          };
        });
  
      const processedMembersWithBalance = membersWithBalance.map(m => ({
        id: m.member_id,
        memberId: m.member_id,
        name: m.member_name,
        phone: m.member_phone,
        email: m.member_email,
        balanceDue: m.balance_due,
        planName: m.plan_name,
        daysOverdue: m.next_payment_date && new Date(m.next_payment_date) < new Date() 
          ? Math.ceil((new Date() - new Date(m.next_payment_date)) / (1000 * 60 * 60 * 24))
          : 0,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(m.member_name)}&background=EF4444&color=fff`
      })).slice(0, 5);
  
      const processedRecentLeads = leads.slice(0, 5).map(lead => ({
        id: lead.id,
        name: lead.full_name,
        phone: lead.phone,
        email: lead.email,
        status: lead.status,
        leadQuality: lead.lead_quality || 'warm',
        createdAt: lead.created_at,
        source: lead.source,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(lead.full_name)}&background=8B5CF6&color=fff`
      }));
  
      const activities = [];
      
      if (canSeePayments) {
        payments.slice(0, 3).forEach(p => {
          const member = members.find(m => m.id === p.member_id);
          const isRefund = p.amount < 0 || (p.notes && p.notes.includes('REFUND'));
          activities.push({
            id: `payment-${p.id}`,
            member: member?.full_name || 'Unknown',
            action: isRefund ? `Received refund of ${formatCurrency(Math.abs(p.amount))}` : `Made a payment of ${formatCurrency(p.amount)}`,
            time: new Date(p.payment_date).toLocaleString('en-IN', { hour: 'numeric', minute: 'numeric', hour12: true }),
            type: isRefund ? 'refund' : 'payment',
            avatar: member?.full_name?.charAt(0) || 'U'
          });
        });
      }
      
      if (canSeeMembers) {
        members.slice(0, 3).forEach(m => {
          activities.push({
            id: `member-${m.id}`,
            member: m.full_name,
            action: 'Joined the gym',
            time: new Date(m.joined_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            type: 'signup',
            avatar: m.full_name.charAt(0)
          });
        });
      }
  
      activities.sort((a, b) => new Date(b.time) - new Date(a.time));
      const sortedActivities = activities.slice(0, 5);
  
      const membershipDistribution = (statsApiData.membership_distribution && Object.keys(statsApiData.membership_distribution).length > 0)
        ? statsApiData.membership_distribution
        : memberships.reduce((acc, m) => {
            const planName = m.plan?.name || 'No Plan';
            acc[planName] = (acc[planName] || 0) + 1;
            return acc;
          }, {});
  
      // Calculate today at midnight for accurate today vs upcoming birthday comparison
      const todayMidnight = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate(), 0, 0, 0, 0);
      
      const parseDob = (dobStr) => {
        if (!dobStr) return null;
        if (typeof dobStr === 'string') {
          const cleanStr = dobStr.split('T')[0];
          const parts = cleanStr.split('-');
          if (parts.length === 3) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1; // 0-indexed
            const day = parseInt(parts[2], 10);
            if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
              return { year, month, day };
            }
          }
        }
        const d = new Date(dobStr);
        if (isNaN(d.getTime())) return null;
        return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
      };

      const upcomingBirthdays = {
        members: [],
        staff: [],
        all: [],
        todayCount: 0,
        totalCount: 0
      };
  
      if (canSeeMembers) {
        members.forEach(member => {
          if (member.date_of_birth) {
            const dobParsed = parseDob(member.date_of_birth);
            if (dobParsed) {
              const thisYearBday = new Date(todayMidnight.getFullYear(), dobParsed.month, dobParsed.day, 0, 0, 0, 0);
              let targetBday = thisYearBday;
              if (thisYearBday.getTime() < todayMidnight.getTime()) {
                targetBday = new Date(todayMidnight.getFullYear() + 1, dobParsed.month, dobParsed.day, 0, 0, 0, 0);
              }
              const diffTime = targetBday.getTime() - todayMidnight.getTime();
              const daysUntil = Math.round(diffTime / (1000 * 60 * 60 * 24));
              
              if (daysUntil >= 0 && daysUntil <= 7) {
                const age = targetBday.getFullYear() - dobParsed.year;
                upcomingBirthdays.members.push({
                  id: member.id,
                  name: member.full_name,
                  phone: member.phone || null,
                  email: member.email || null,
                  date_of_birth: member.date_of_birth,
                  daysUntil,
                  isToday: daysUntil === 0,
                  isTomorrow: daysUntil === 1,
                  age,
                  birthdayDate: targetBday.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
                  avatar: member.profile_image 
                    ? (member.profile_image.startsWith('http') ? member.profile_image : `${API_BASE_URL}${member.profile_image}`)
                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(member.full_name)}&background=EC4899&color=fff`,
                  type: 'member',
                  planName: member.plan_name || member.current_plan || null
                });
              }
            }
          }
        });
      }
  
      if (canSeeStaff) {
        staff.forEach(staffMember => {
          if (staffMember.date_of_birth) {
            const dobParsed = parseDob(staffMember.date_of_birth);
            if (dobParsed) {
              const thisYearBday = new Date(todayMidnight.getFullYear(), dobParsed.month, dobParsed.day, 0, 0, 0, 0);
              let targetBday = thisYearBday;
              if (thisYearBday.getTime() < todayMidnight.getTime()) {
                targetBday = new Date(todayMidnight.getFullYear() + 1, dobParsed.month, dobParsed.day, 0, 0, 0, 0);
              }
              const diffTime = targetBday.getTime() - todayMidnight.getTime();
              const daysUntil = Math.round(diffTime / (1000 * 60 * 60 * 24));
              
              if (daysUntil >= 0 && daysUntil <= 7) {
                const age = targetBday.getFullYear() - dobParsed.year;
                upcomingBirthdays.staff.push({
                  id: staffMember.id,
                  name: staffMember.user?.full_name || staffMember.name || 'Staff Member',
                  position: staffMember.position || null,
                  phone: staffMember.phone || staffMember.user?.phone || null,
                  email: staffMember.email || staffMember.user?.email || null,
                  date_of_birth: staffMember.date_of_birth,
                  daysUntil,
                  isToday: daysUntil === 0,
                  isTomorrow: daysUntil === 1,
                  age,
                  birthdayDate: targetBday.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
                  avatar: staffMember.profile_image
                    ? (staffMember.profile_image.startsWith('http') ? staffMember.profile_image : `${API_BASE_URL}${staffMember.profile_image}`)
                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(staffMember.user?.full_name || staffMember.name || 'Staff')}&background=8B5CF6&color=fff`,
                  type: 'staff'
                });
              }
            }
          }
        });
      }
  
      upcomingBirthdays.members.sort((a, b) => a.daysUntil - b.daysUntil);
      upcomingBirthdays.staff.sort((a, b) => a.daysUntil - b.daysUntil);
      const allBirthdays = [
        ...upcomingBirthdays.members,
        ...upcomingBirthdays.staff
      ].sort((a, b) => a.daysUntil - b.daysUntil);
      upcomingBirthdays.all = allBirthdays;
      upcomingBirthdays.todayCount = allBirthdays.filter(b => b.isToday).length;
      upcomingBirthdays.totalCount = allBirthdays.length;
  
      const monthlyExpenses = statsApiData.monthly_expenses || 0;
      const netProfit = monthlyRevenue - monthlyExpenses;
      const profitMargin = monthlyRevenue > 0 ? (netProfit / monthlyRevenue * 100) : 0;
  
      const newStats = {
        totalMembers,
        activeMembers,
        inactiveMembers,
        newMembersThisMonth,
        monthlyRevenue,
        todayCheckins,
        pendingPayments,
        expiringThisMonth,
        expiringSoon,
        totalRevenue,
        revenueGrowth: parseFloat(revenueGrowth.toFixed(1)),
        totalExpenses: statsApiData.total_expenses || 0,
        monthlyExpenses: monthlyExpenses,
        expenseGrowth: statsApiData.expense_growth || 0,
        netProfit: netProfit,
        profitMargin: parseFloat(profitMargin.toFixed(1)),
        expenseByCategory: statsApiData.expense_by_category || {},
        totalBalanceDue: balanceOverview.total_balance_due || 0,
        membersWithBalance: balanceOverview.members_with_balance || 0,
        overdueCount: balanceOverview.overdue_count || 0,
        upcomingPayments: balanceOverview.upcoming_payments || 0,
        averageAttendance: statsApiData.average_attendance || Math.round(todayCheckins / 2) || 0,
        peakHour: statsApiData.peak_hour || "5:00 PM - 7:00 PM",
        popularClass: statsApiData.popular_class || "HIIT Training",
        memberRetention: statsApiData.member_retention || 87,
        trainerCount: statsApiData.trainer_count || 0,
        membersByGender,
        recentMembers,
        recentPayments,
        membershipDistribution,
        expiringMembers,
        upcomingBirthdays,
        totalRefunds,
        refundCount,
        netRevenue
      };
  
      const finalActivities = sortedActivities.length > 0 ? sortedActivities : [
        { id: 1, member: 'No activities yet', action: '', time: '', type: 'info', avatar: 'N' }
      ];
      const finalClasses = statsApiData.upcoming_classes || [];

      setStats(newStats);
      setMembersWithBalanceList(processedMembersWithBalance);
      setRecentLeads(processedRecentLeads);
      setRecentActivities(finalActivities);
      setUpcomingClasses(finalClasses);

      setCache(CACHE_KEYS.DASHBOARD_STATS, {
        stats: newStats,
        membersWithBalanceList: processedMembersWithBalance,
        recentLeads: processedRecentLeads,
        recentActivities: finalActivities,
        upcomingClasses: finalClasses,
      }, 3 * 60 * 1000);
      
    } catch (error) {
      if (!silent && !hasHydratedSnapshot && error.response?.status !== 403) {
        console.error('Error fetching dashboard data:', error);
        toast.error('Failed to load dashboard data');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [canSeeDashboard, canSeeMembers, canSeePayments, canSeeMemberships, canSeeStaff, canSeeBalances, canSeeLeads, getCache, setCache]);

  const refreshDashboard = useCallback(() => {
    clearCachePattern(CACHE_KEYS.DASHBOARD_STATS);
    clearCachePattern(CACHE_KEYS.DASHBOARD_BALANCE_OVERVIEW);
    clearCachePattern(CACHE_KEYS.PAYMENTS_LIST);
    clearCachePattern(CACHE_KEYS.MEMBER_BALANCES);
    invalidateCache();
    
    sessionStorage.setItem('dashboard_cache_invalidated', 'true');
    
    fetchDashboardData(false);
    if (!(activeTab === 'dashboard' && canViewLeadStats)) {
      fetchFollowupsCount();
    }
  }, [clearCachePattern, invalidateCache, fetchDashboardData, fetchFollowupsCount, activeTab, canViewLeadStats]);

  useEffect(() => {
    const handleDataChange = () => {
      refreshDashboard();
    };

    const handleDataChanged = (event) => {
      console.log('🔄 Data changed event received:', event.detail);
      refreshDashboard();
    };

    window.addEventListener('memberAdded', handleDataChange);
    window.addEventListener('memberUpdated', handleDataChange);
    window.addEventListener('memberDeleted', handleDataChange);
    window.addEventListener('paymentAdded', handleDataChange);
    window.addEventListener('paymentUpdated', handleDataChange);
    window.addEventListener('paymentDeleted', handleDataChange);
    window.addEventListener('dataChanged', handleDataChanged);
    window.addEventListener('leadAdded', handleDataChange);
    window.addEventListener('leadUpdated', handleDataChange);
    window.addEventListener('refreshDashboard', handleDataChange);
    
    return () => {
      window.removeEventListener('memberAdded', handleDataChange);
      window.removeEventListener('memberUpdated', handleDataChange);
      window.removeEventListener('memberDeleted', handleDataChange);
      window.removeEventListener('paymentAdded', handleDataChange);
      window.removeEventListener('paymentUpdated', handleDataChange);
      window.removeEventListener('paymentDeleted', handleDataChange);
      window.removeEventListener('dataChanged', handleDataChanged);
      window.removeEventListener('leadAdded', handleDataChange);
      window.removeEventListener('leadUpdated', handleDataChange);
      window.removeEventListener('refreshDashboard', handleDataChange);
    };
  }, [refreshDashboard]);

  const activeTabRef = useRef(activeTab);
  const canViewLeadStatsRef = useRef(canViewLeadStats);
  const initialDashboardFetchRef = useRef(false);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    canViewLeadStatsRef.current = canViewLeadStats;
  }, [canViewLeadStats]);

  useEffect(() => {
    if ((!permissionsLoading || isAdmin) && !initialDashboardFetchRef.current) {
      initialDashboardFetchRef.current = true;
      fetchDashboardData(false);
      if (!(activeTabRef.current === 'dashboard' && canViewLeadStatsRef.current)) {
        fetchFollowupsCount();
      }
    }
  }, [fetchDashboardData, permissionsLoading, isAdmin, fetchFollowupsCount]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && activeTabRef.current === 'dashboard') {
        fetchDashboardData(true);
        if (!canViewLeadStatsRef.current) {
          fetchFollowupsCount();
        }
      }
    }, AUTO_REFRESH_INTERVAL);

    return () => clearInterval(timer);
  }, [fetchDashboardData, fetchFollowupsCount]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && activeTabRef.current === 'dashboard') {
        fetchDashboardData(true);
        if (!canViewLeadStatsRef.current) {
          fetchFollowupsCount();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchDashboardData, fetchFollowupsCount]);

  useEffect(() => {
    if (activeTab === 'whatsapp-logs') {
      fetchWhatsAppLogs(new Date().toISOString().split('T')[0]);
      fetchWhatsAppStats();
    }
  }, [activeTab, fetchWhatsAppLogs, fetchWhatsAppStats]);

  // ─── NAVIGATION ──────────────────────────────────────────────────────────
  const getNavigation = () => {
    const nav = [];
    
    if (canSeeDashboard) {
      nav.push({ name: 'Dashboard', icon: Home, id: 'dashboard', section: 'main' });
    }
    
    if (canSeeMembers) {
      nav.push({ name: 'Members', icon: UsersIcon, id: 'members', section: 'management' });
    }
    nav.push({ name: 'Membership Plans', icon: Dumbbell, id: 'membership-plans', section: 'management' });
    nav.push({ name: 'Add-Ons', icon: Tag, id: 'addons', section: 'management' });
    nav.push({ name: 'Personal Training', icon: Dumbbell, id: 'pt', section: 'management' });
    
    if (canSeeBalances) {
      nav.push({ name: 'Balance', icon: Wallet, id: 'balance', section: 'management' });
    }
    if (canSeePayments) {
      nav.push({ name: 'Payments', icon: CreditCardIcon, id: 'payments', section: 'management' });
    }
    if (canSeeLeads) {
      nav.push({ name: 'Leads', icon: Target, id: 'leads', section: 'management' });
    }
    if (canSeeLeads) {
      nav.push({ name: 'Follow-Ups', icon: Calendar, id: 'follow-ups', section: 'management' });
    }
    nav.push({ name: 'Diet Plans', icon: Utensils, id: 'diet-plans', section: 'management' });
    nav.push({ name: 'Workout Plans', icon: Dumbbell, id: 'workout-plans', section: 'management' });
    
    if (canSeeStaff) {
      nav.push({ name: 'Staff', icon: UserPlus, id: 'staff', section: 'staff' });
    }
    nav.push({ name: 'Trainer Schedule', icon: Calendar, id: 'trainer-schedule', section: 'staff' });
    if (canSeeAttendance) {
      nav.push({ name: 'Live Attendance', icon: Activity, id: 'attendance', section: 'staff' });
      nav.push({ name: 'Attendance History', icon: CalendarIcon, id: 'history', section: 'staff' });
      if (canSeeAttendance) {
        nav.push({ name: 'Irregular Members', icon: AlertTriangle, id: 'irregular-members', section: 'staff' });
      }
    }
    if (canSeeDevices) {
      nav.push({ name: 'Devices', icon: Wifi, id: 'devices', section: 'staff' });
    }
    
    if (canSeeExpenses) {
      nav.push({ name: 'Expenses', icon: TrendingDown, id: 'expenses', section: 'finance' });
    }
    
    const canViewHistoricalInvoices = canSeeMembers || canSeePayments;
    if (canViewHistoricalInvoices) {
      nav.push({ 
        name: 'Historical Invoices', 
        icon: FileText, 
        id: 'historical-invoices',
        section: 'reports'
      });
    }
    if (canSeeMembers || canSeeMemberships) {
      nav.push({
        name: 'Upgraded Members',
        icon: TrendingUp,
        id: 'plan-upgrades',
        section: 'reports'
      });
    }
    nav.push({ name: 'WhatsApp Chat', icon: MessageCircle, id: 'whatsapp-chat', section: 'reports' });
    nav.push({ name: 'WhatsApp Logs', icon: MessageSquare, id: 'whatsapp-logs', section: 'reports' });
    nav.push({ 
      name: 'WhatsApp Notifications', 
      icon: Send, 
      id: 'whatsapp-notifications',
      section: 'reports'
    });

    // Billing & Plan section (only for gym owners / super admins)
    if (canSeeBilling) {
      nav.push({
        name: 'Upgrade',
        icon: Crown,
        id: 'billing',
        section: 'account',
        badge: isExpired ? 'Expired' : isExpiringSoon ? `${daysRemaining}d` : null,
        badgeColor: isExpired ? 'bg-red-500 text-white shadow-sm' : 'bg-amber-500 text-white animate-pulse shadow-sm',
      });
    }
    
    return nav;
  };

  const navigation = getNavigation();

  const groupedNav = navigation.reduce((acc, item) => {
    const section = item.section || 'other';
    if (!acc[section]) acc[section] = [];
    acc[section].push(item);
    return acc;
  }, {});

  // ✅ NEW — added 'account' label
  const sectionLabels = {
    main: 'Main',
    management: 'Management',
    staff: 'Staff & Attendance',
    finance: 'Finance',
    reports: 'Reports & History',
    account: 'Account',
    other: 'Other'
  };

  const getActivityColor = (type) => {
    const colors = {
      checkin: 'bg-green-100 text-green-600',
      renewal: 'bg-blue-100 text-blue-600',
      booking: 'bg-purple-100 text-purple-600',
      payment: 'bg-emerald-100 text-emerald-600',
      refund: 'bg-red-100 text-red-600',
      signup: 'bg-indigo-100 text-indigo-600',
      info: 'bg-gray-100 text-gray-600'
    };
    return colors[type] || 'bg-gray-100 text-gray-600';
  };

  const getLeadStatusColor = (status) => {
    const colors = {
      new: 'bg-blue-100 text-blue-700',
      contacted: 'bg-yellow-100 text-yellow-700',
      interested: 'bg-green-100 text-green-700',
      not_interested: 'bg-red-100 text-red-700',
      converted: 'bg-purple-100 text-purple-700',
      lost: 'bg-gray-100 text-gray-500'
    };
    return colors[status] || 'bg-gray-100 text-gray-500';
  };

  const getLeadQualityColor = (quality) => {
    const colors = {
      hot: 'text-red-600 bg-red-100',
      warm: 'text-orange-600 bg-orange-100',
      cold: 'text-blue-600 bg-blue-100'
    };
    return colors[quality] || 'text-gray-600 bg-gray-100';
  };

  const getLeadStatusLabel = (status) => {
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

  // ─── PERMISSION CHECK: No permissions at all ────────────────────────────
  if (!permissionsLoading && !hasAnyPermission) {
    return (
      <div className="p-6 min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="bg-yellow-100 rounded-full p-4 w-20 h-20 mx-auto mb-6 flex items-center justify-center">
            <Shield className="h-10 w-10 text-yellow-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Limited Access</h2>
          <p className="text-gray-600 mb-6">
            Your account doesn't have any permissions assigned yet. 
            Please contact your gym administrator to set up your access.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 text-left">
            <p className="text-sm text-gray-500">Your role: <span className="font-medium text-gray-700">{user?.role || 'Unknown'}</span></p>
          </div>
          <button
            onClick={handleLogout}
            className="mt-6 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  // ─── LOADING STATE ────────────────────────────────────────────────────────
  if (loading && !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 animate-pulse mx-auto mb-4 flex items-center justify-center">
              <Dumbbell className="h-12 w-12 text-white" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader className="h-8 w-8 text-white animate-spin" />
            </div>
          </div>
          <p className="text-gray-600 font-medium">Loading your fitness empire...</p>
        </div>
      </div>
    );
  }

  // ─── RENDER DASHBOARD ─────────────────────────────────────────────────────
  const renderDashboard = () => {
    const maleCount = stats.membersByGender?.male || 0;
    const femaleCount = stats.membersByGender?.female || 0;
    const otherCount = stats.membersByGender?.other || 0;
    const genderSum = maleCount + femaleCount + otherCount;
    const genderDenom = genderSum > 0 ? genderSum : (stats.totalMembers || 0);
    const activePct = stats.totalMembers > 0 ? ((stats.activeMembers / stats.totalMembers) * 100).toFixed(1) : '0.0';

    return (
      <div className="flex flex-col gap-6 font-body">
        {/* Executive Welcome & Daily Pulse Banner */}
        <section
          aria-label="Daily overview"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4"
        >
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Welcome back, {user?.full_name || 'Admin'}
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-sm uppercase">
                {user?.role === 'gym_owner' ? 'Gym Owner' : user?.role?.replace('_', ' ')?.toUpperCase()}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Here's what's happening at your gym today ·{' '}
              <span className="tabular-nums">
                {new Date().toLocaleDateString('en-IN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canSeeAttendance && (
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface">
                <UserCheck className="h-4 w-4 text-light-secondary shrink-0" />
                <span className="font-label text-label-md tabular-nums">
                  {formatNumberMasked(stats.todayCheckins, 'todayCheckins')} check-ins today
                </span>
              </div>
            )}

            {canSeeLeads && followupsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('followup-card-section');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el.classList.add('ring-2', 'ring-light-primary', 'ring-offset-2');
                    setTimeout(() => {
                      el.classList.remove('ring-2', 'ring-light-primary', 'ring-offset-2');
                    }, 1800);
                  }
                }}
                title="Click to view follow-ups today"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                <Calendar className="h-4 w-4 shrink-0" />
                <span className="font-label text-label-md tabular-nums">
                  {followupsCount} follow-up{followupsCount !== 1 ? 's' : ''} today
                </span>
                <span className="text-xs ml-0.5">↓</span>
              </button>
            )}
          </div>
        </section>

        {/* Single-Line Compact KPI Strip (5 Columns on lg+) */}
        {(canViewMemberStats || canViewBalanceStats || canViewExpenseStats) && (
          <section
            aria-label="Core performance metrics"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-stretch"
          >
            {/* 1. Total Members */}
            {canViewMemberStats && (
              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col justify-between gap-2">
                <header className="flex items-center justify-between gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Total Members</span>
                  <Users className="h-4 w-4 text-light-primary shrink-0" />
                </header>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {formatNumberMasked(stats.totalMembers, 'totalMembers')}
                  </p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums shrink-0">
                    {activePct}%
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {formatNumberMasked(stats.activeMembers, 'activeMembers')} active · {formatNumberMasked(stats.inactiveMembers, 'inactiveMembers')} off
                </p>
              </article>
            )}

            {/* 2. New Members */}
            {canViewMemberStats && (
              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col justify-between gap-2">
                <header className="flex items-center justify-between gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">New Members</span>
                  <UserPlus className="h-4 w-4 text-light-secondary shrink-0" />
                </header>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {formatNumberMasked(stats.newMembersThisMonth, 'newMembersThisMonth')}
                  </p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums shrink-0">
                    +{formatNumberMasked(stats.newMembersThisMonth, 'newMembersThisMonth')} new
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  This month · {formatNumberMasked(stats.expiringThisMonth, 'expiringThisMonth')} expiring
                </p>
              </article>
            )}

            {/* 3. Balance Due */}
            {canViewBalanceStats && (
              <article
                onClick={() => setActiveTab('balance')}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary rounded-md p-4 flex flex-col justify-between gap-2 cursor-pointer transition-colors"
              >
                <header className="flex items-center justify-between gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Balance Due</span>
                  <Wallet className="h-4 w-4 text-warning shrink-0" />
                </header>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-headline text-headline-md text-warning tabular-nums">
                    {formatCurrencyMasked(stats.totalBalanceDue, 'totalBalanceDue')}
                  </p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm tabular-nums shrink-0">
                    {formatNumberMasked(stats.membersWithBalance, 'membersWithBalance')} due
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {formatNumberMasked(stats.overdueCount, 'overdueCount')} overdue · {formatNumberMasked(stats.upcomingPayments, 'upcomingPayments')} upcoming
                </p>
              </article>
            )}

            {/* 4. Monthly Expenses */}
            {canViewExpenseStats && (
              <article
                onClick={() => setActiveTab('expenses')}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary rounded-md p-4 flex flex-col justify-between gap-2 cursor-pointer transition-colors"
              >
                <header className="flex items-center justify-between gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Monthly Expenses</span>
                  <TrendingDown className="h-4 w-4 text-light-error shrink-0" />
                </header>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {formatCurrencyMasked(stats.monthlyExpenses, 'monthlyExpenses')}
                  </p>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums shrink-0 ${
                    (stats.expenseGrowth || 0) <= 0
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-error-container text-light-on-error-container'
                  }`}>
                    {(stats.expenseGrowth || 0) <= 0 ? '↓' : '↑'} {Math.abs(stats.expenseGrowth || 0)}%
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  Total: {formatCurrencyMasked(stats.totalExpenses, 'totalExpenses')}
                </p>
              </article>
            )}

            {/* 5. Members with Due */}
            {canViewBalanceStats && (
              <article
                onClick={() => setActiveTab('balance')}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary rounded-md p-4 flex flex-col justify-between gap-2 cursor-pointer transition-colors"
              >
                <header className="flex items-center justify-between gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Members w/ Due</span>
                  <IndianRupee className="h-4 w-4 text-warning shrink-0" />
                </header>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {formatNumberMasked(stats.membersWithBalance, 'membersWithBalance')}
                  </p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm shrink-0">
                    Collect
                  </span>
                </div>
                <p className="font-body text-body-sm text-warning">Need to collect payment</p>
              </article>
            )}
          </section>
        )}

        {/* Middle Row: Demographics (4 cols) + Membership Expiry (8 cols) */}
        {canViewMemberStats && (
          <section
            aria-label="Demographics and membership expiry"
            className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch"
          >
            {/* Demographics & Top Plans */}
            <article className="xl:col-span-4 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
                      <Users className="h-4 w-4" />
                    </span>
                    <h2 className="font-title text-title-md text-light-on-surface">Demographics</h2>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md tabular-nums">
                    {formatNumberMasked(stats.totalMembers, 'totalMembers')} total
                  </span>
                </header>

                {/* Gender Breakdown */}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-md text-light-on-surface">Male</span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
                        {formatNumberMasked(maleCount, 'membersByGender')}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                      <div
                        className="h-full rounded-full bg-light-primary transition-all duration-500"
                        style={{ width: `${genderDenom > 0 ? Math.min(100, (maleCount / genderDenom) * 100) : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-md text-light-on-surface">Female</span>
                      <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                        {formatNumberMasked(femaleCount, 'membersByGender')}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                      <div
                        className="h-full rounded-full bg-light-secondary transition-all duration-500"
                        style={{ width: `${genderDenom > 0 ? Math.min(100, (femaleCount / genderDenom) * 100) : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-md text-light-on-surface">Other</span>
                      <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                        {formatNumberMasked(otherCount, 'membersByGender')}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                      <div
                        className="h-full rounded-full bg-light-outline transition-all duration-500"
                        style={{ width: `${genderDenom > 0 ? Math.min(100, (otherCount / genderDenom) * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Membership Plans */}
              <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-warning shrink-0" />
                  <h3 className="font-title text-title-md text-light-on-surface">Top Membership Plans</h3>
                </div>
                <div className="flex flex-col gap-2">
                  {Object.entries(stats.membershipDistribution || {})
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3)
                    .map(([plan, count]) => (
                      <div key={plan} className="flex items-center justify-between px-3 py-2 rounded bg-light-surface-container-low">
                        <span className="font-body text-body-md text-light-on-surface truncate max-w-[170px]">{plan}</span>
                        <span className="font-mono text-mono-sm px-2 py-0.5 rounded-full bg-light-surface-container-lowest text-light-primary tabular-nums">
                          {formatNumberMasked(count)}
                        </span>
                      </div>
                    ))}
                  {Object.keys(stats.membershipDistribution || {}).length === 0 && (
                    <p className="font-body text-body-sm text-light-on-surface-variant text-center py-2">No plans assigned yet</p>
                  )}
                </div>
              </div>
            </article>

            {/* Membership Expiry */}
            <div className="xl:col-span-8 h-full">
              <ExpiringMembersCard
                gymName={user?.gym_name || user?.gymName || ''}
                initialMembers={stats.expiringMembers || []}
                onMemberClick={(memberId) => {
                  setSelectedMemberId(null);
                  setTimeout(() => {
                    setSelectedMemberId(memberId);
                    setActiveTab('members');
                  }, 0);
                }}
                onViewAllClick={() => {
                  setActiveTab('members');
                }}
              />
            </div>
          </section>
        )}

        {/* Lower Row A: Members with Balance + Recent Leads */}
        {(canViewBalanceStats || canViewLeadStats) && (
          <section
            aria-label="Outstanding balances and recent leads"
            className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch"
          >
            {/* Members with Balance */}
            {canViewBalanceStats && (
              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-warning-container text-on-warning-container shrink-0">
                        <Wallet className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-title text-title-md text-light-on-surface truncate">Members with Balance</h2>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          {formatNumberMasked(stats.membersWithBalance, 'membersWithBalance')} members with due · Total: {formatCurrencyMasked(stats.totalBalanceDue, 'totalBalanceDue')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('balance')}
                      className="font-label text-label-md text-light-primary hover:underline shrink-0"
                    >
                      View All →
                    </button>
                  </header>

                  <div className="max-h-[340px] overflow-y-auto custom-scrollbar pr-1">
                    {membersWithBalanceList.length > 0 ? (
                      <ul className="divide-y divide-light-outline-variant">
                        {membersWithBalanceList.map((member) => (
                          <li
                            key={member.id}
                            onClick={() => {
                              setActiveTab('balance');
                              toast.success(`Viewing balance details for ${member.name}`);
                            }}
                            className="py-3 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/50 px-1 rounded transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={member.avatar}
                                alt={member.name}
                                className="w-9 h-9 rounded-full border border-light-outline-variant object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="font-label text-label-lg text-light-on-surface truncate">{member.name}</p>
                                  {member.daysOverdue > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                                      Overdue {member.daysOverdue}d
                                    </span>
                                  )}
                                </div>
                                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
                                  {member.phone || 'No phone'} · {member.planName}
                                </p>
                              </div>
                            </div>
                            <span className={`font-mono text-mono-md tabular-nums shrink-0 ${
                              member.balanceDue > 0 ? 'text-light-error' : 'text-light-on-surface-variant'
                            }`}>
                              {formatCurrencyMasked(member.balanceDue, 'balanceDue')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-success-container text-on-success-container rounded-full mb-2">
                          <CheckCircle className="h-6 w-6" />
                        </div>
                        <p className="font-title text-title-md text-light-on-surface">All caught up!</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">No members with outstanding balance</p>
                      </div>
                    )}
                  </div>
                </div>

                {membersWithBalanceList.length > 0 && (
                  <footer className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                    <span className="font-label text-label-md text-light-on-surface-variant">Total Outstanding</span>
                    <span className="font-mono text-mono-md text-light-error tabular-nums">
                      {formatCurrencyMasked(stats.totalBalanceDue, 'totalBalanceDue')}
                    </span>
                  </footer>
                )}
              </article>
            )}

            {/* Recent Leads */}
            {canViewLeadStats && (
              <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary shrink-0">
                        <Target className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-title text-title-md text-light-on-surface truncate">Recent Leads</h2>
                        <p className="font-body text-body-sm text-light-on-surface-variant">Track and manage incoming gym inquiries</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('leads')}
                      className="font-label text-label-md text-light-primary hover:underline shrink-0"
                    >
                      View All →
                    </button>
                  </header>

                  <div className="max-h-[340px] overflow-y-auto custom-scrollbar pr-1">
                    {recentLeads.length > 0 ? (
                      <ul className="divide-y divide-light-outline-variant">
                        {recentLeads.map((lead) => (
                          <li
                            key={lead.id}
                            onClick={() => {
                              setActiveTab('leads');
                              setSelectedLeadId(lead.id);
                              toast.success(`Viewing lead: ${lead.name}`);
                            }}
                            className="py-3 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/50 px-1 rounded transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={lead.avatar}
                                alt={lead.name}
                                className="w-9 h-9 rounded-full border border-light-outline-variant object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-label text-label-lg text-light-on-surface truncate">{lead.name}</p>
                                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
                                  {lead.phone} · {getLeadStatusLabel(lead.status)}
                                  {lead.createdAt ? ` · ${new Date(lead.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-md shrink-0 ${
                              lead.leadQuality === 'hot'
                                ? 'bg-light-error-container text-light-on-error-container'
                                : lead.leadQuality === 'cold'
                                  ? 'bg-light-surface-container text-light-primary'
                                  : 'bg-warning-container text-on-warning-container'
                            }`}>
                              {lead.leadQuality === 'hot' ? 'Hot' : lead.leadQuality === 'cold' ? 'Cold' : 'Warm'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-light-surface-container-low text-light-primary rounded-full mb-2">
                          <Target className="h-6 w-6" />
                        </div>
                        <p className="font-title text-title-md text-light-on-surface">No leads yet</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">Start tracking your first lead</p>
                        <button
                          onClick={() => setActiveTab('leads')}
                          className="mt-3 inline-flex items-center gap-1.5 bg-light-primary hover:bg-light-primary-container text-light-on-primary px-3 py-1.5 rounded font-label text-label-md transition-colors"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Add Lead
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {recentLeads.length > 0 && (
                  <footer className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                    <span className="font-body text-body-sm text-light-on-surface-variant">New leads need attention</span>
                    <button
                      onClick={() => setActiveTab('leads')}
                      className="font-label text-label-md text-light-primary hover:underline"
                    >
                      Manage Leads →
                    </button>
                  </footer>
                )}
              </article>
            )}
          </section>
        )}

        {/* Lower Row B: Today's Follow-up, Done Follow-ups & Birthday Section */}
        {(canViewLeadStats || canViewBirthdays) && (
          <section
            id="followup-card-section"
            aria-label="Follow-ups and upcoming birthdays"
            className={`grid grid-cols-1 ${
              canViewLeadStats && canViewBirthdays
                ? 'lg:grid-cols-2 xl:grid-cols-3'
                : canViewLeadStats
                  ? 'lg:grid-cols-2'
                  : 'lg:grid-cols-1'
            } gap-5 items-stretch transition-all duration-300`}
          >
            {/* Today's Follow-ups Card */}
            {canViewLeadStats && (
              <FollowUpCard
                onCountChange={setFollowupsCount}
                onFollowUpClick={(lead) => {
                  if (lead && lead.viewAll) {
                    setActiveTab('leads');
                  } else if (lead && lead.id) {
                    setActiveTab('leads');
                    setSelectedLeadId(lead.id);
                  }
                }}
                onRefresh={() => {
                  refreshDashboard();
                }}
              />
            )}

            {/* Done Follow-ups Card (Completed Today) */}
            {canViewLeadStats && (
              <DoneFollowUpCard
                onFollowUpClick={(lead) => {
                  if (lead && lead.viewAll) {
                    setActiveTab('leads');
                  } else if (lead && lead.id) {
                    setActiveTab('leads');
                    setSelectedLeadId(lead.id);
                  }
                }}
                onRefresh={() => {
                  refreshDashboard();
                }}
              />
            )}

            {/* Birthday Card */}
            {canViewBirthdays && (
              <div className={canViewLeadStats ? 'col-span-1 lg:col-span-2 xl:col-span-1' : 'col-span-1'}>
                <BirthdayCard
                  birthdays={stats.upcomingBirthdays}
                  gymName={user?.gym_name || user?.gymName || ''}
                  onMemberClick={(memberId) => {
                    setSelectedMemberId(null);
                    setTimeout(() => {
                      setSelectedMemberId(memberId);
                      setActiveTab('members');
                    }, 0);
                  }}
                  onStaffClick={() => {
                    setActiveTab('staff');
                  }}
                  onRefresh={() => {
                    refreshDashboard();
                  }}
                />
              </div>
            )}
          </section>
        )}

        {/* Recent Activities and Today's Classes */}
        <section aria-label="Recent activity and schedule" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(canViewMemberStats || canViewRevenueStats) && (
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
              <header className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-primary">
                    <Activity className="h-4 w-4" />
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface">Recent Activity</h3>
                </div>
              </header>

              <div className="flex flex-col gap-2">
                {recentActivities.length > 0 && recentActivities[0]?.member !== 'No activities yet' ? (
                  recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-3 p-2 hover:bg-light-surface-container-low rounded transition-colors">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-label text-label-md shrink-0 ${getActivityColor(activity.type)}`}>
                        {activity.avatar || activity.member?.charAt(0) || 'U'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-label text-label-lg text-light-on-surface truncate">{activity.member}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant truncate">{activity.action}</p>
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low px-2 py-0.5 rounded-full whitespace-nowrap tabular-nums">
                        {activity.time}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant text-center py-6">No recent activities</p>
                )}
              </div>
            </article>
          )}

          {(canSeeAttendance || canViewMemberStats) && (
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
              <header className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-low text-light-secondary">
                    <CalendarIcon className="h-4 w-4" />
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface">Today's Classes</h3>
                </div>
                <button
                  onClick={() => setActiveTab('classes')}
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  Schedule →
                </button>
              </header>

              <div className="flex flex-col gap-2">
                {upcomingClasses.length > 0 ? (
                  upcomingClasses.map((classItem) => (
                    <div key={classItem.id} className="p-3 bg-light-surface rounded border border-light-outline-variant">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-label text-label-lg text-light-on-surface flex items-center gap-1.5 truncate">
                          <Dumbbell className="h-3.5 w-3.5 text-light-primary shrink-0" />
                          <span className="truncate">{classItem.name}</span>
                        </h4>
                        <span className="font-label text-label-sm bg-light-surface-container-low text-light-primary px-2 py-0.5 rounded-full whitespace-nowrap ml-2 tabular-nums">
                          {classItem.attendees || 0}/{classItem.capacity || 20} booked
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 tabular-nums">
                            <ClockIcon className="h-3 w-3" />
                            {classItem.time}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {classItem.trainer || 'TBA'}
                          </span>
                        </div>
                        <button
                          onClick={() => setActiveTab('classes')}
                          className="font-label text-label-md text-light-primary hover:underline"
                        >
                          Join
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6">
                    <CalendarIcon className="h-8 w-8 text-light-outline mx-auto mb-2" />
                    <p className="font-body text-body-sm text-light-on-surface-variant">No classes scheduled today</p>
                    <button
                      onClick={() => setActiveTab('classes')}
                      className="mt-2 font-label text-label-md text-light-primary hover:underline"
                    >
                      Schedule a class →
                    </button>
                  </div>
                )}
              </div>
            </article>
          )}
        </section>

        {/* Alerts Section */}
        {((canViewBalanceStats && stats.overdueCount > 0) || (canViewMemberStats && stats.expiringSoon > 0)) && (
          <section aria-label="Actionable alerts" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {canViewBalanceStats && stats.overdueCount > 0 && (
              <div className="bg-light-error-container/40 border border-light-error-container rounded-md p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-error-container text-light-on-error-container shrink-0">
                    <AlertCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <h4 className="font-title text-title-md text-light-on-surface">Overdue Payments</h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                      {formatNumberMasked(stats.overdueCount, 'overdueCount')} members have overdue payments
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('balance')}
                  className="bg-light-error text-light-on-error px-3 py-1.5 rounded font-label text-label-md shrink-0 hover:opacity-95 transition-opacity"
                >
                  View Balance →
                </button>
              </div>
            )}

            {canViewMemberStats && stats.expiringSoon > 0 && (
              <div className="bg-warning-container/40 border border-warning-container rounded-md p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-warning-container text-on-warning-container shrink-0">
                    <ClockIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h4 className="font-title text-title-md text-light-on-surface">Expiring Memberships</h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                      {formatNumberMasked(stats.expiringSoon, 'expiringSoon')} memberships expire within 7 days
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('members')}
                  className="bg-warning text-on-warning px-3 py-1.5 rounded font-label text-label-md shrink-0 hover:opacity-95 transition-opacity"
                >
                  View Members →
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    );
  };

  // ─── MAIN RENDER ─────────────────────────────────────────────────────────
  const userInitials = (user?.full_name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'U';

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      {showCurrencyModal && (
        <CurrencyPickerModal
          onSelect={async (symbol) => {
            await updateCurrencySymbol(symbol);
            setShowCurrencyModal(false);
          }}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 z-40 h-screen bg-sidebar-surface text-on-sidebar-surface border-r border-sidebar-active
        transition-all duration-300 flex flex-col
        ${sidebarCollapsed ? 'w-20' : 'w-64'}
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-sidebar-active shrink-0">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-3 cursor-pointer" onClick={goToDashboard}>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-brand-cobalt text-light-on-primary shrink-0">
                <Dumbbell className="h-5 w-5" />
              </span>
              <span className="font-title text-title-md text-on-sidebar-surface">GymMonitor</span>
            </div>
          ) : (
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-brand-cobalt text-light-on-primary mx-auto cursor-pointer"
              onClick={goToDashboard}
            >
              <Dumbbell className="h-5 w-5" />
            </span>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded text-sidebar-muted hover:text-on-sidebar-surface hover:bg-sidebar-active shrink-0 transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded text-sidebar-muted hover:text-on-sidebar-surface shrink-0"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-4 px-3 custom-scrollbar">
          {Object.entries(groupedNav).map(([section, items]) => {
            if (items.length === 0) return null;
            
            return (
              <div key={section} className="mb-4 flex flex-col gap-0.5">
                {!sidebarCollapsed && (
                  <div className="px-3 py-1">
                    <span className="font-label text-label-sm text-sidebar-muted uppercase">
                      {sectionLabels[section] || section}
                    </span>
                  </div>
                )}
                {items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`
                        w-full flex items-center gap-3 px-3 py-2 rounded transition-colors duration-150
                        ${isActive
                          ? 'bg-sidebar-active text-on-sidebar-surface border-l-2 border-brand-cobalt'
                          : 'text-sidebar-muted hover:text-on-sidebar-surface hover:bg-sidebar-active'
                        }
                        ${sidebarCollapsed ? 'justify-center border-l-0' : ''}
                        group relative
                      `}
                      title={sidebarCollapsed ? item.name : ''}
                    >
                      <item.icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-light-inverse-primary' : ''}`} />
                      {!sidebarCollapsed && (
                        <span className="font-label text-label-lg truncate">{item.name}</span>
                      )}
                      {item.badge && !sidebarCollapsed && (
                        <span className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full ${item.badgeColor || 'bg-amber-500 text-white'}`}>
                          {item.badge}
                        </span>
                      )}
                      {sidebarCollapsed && (
                        <div className="absolute left-full ml-2 px-2 py-1 bg-sidebar-surface border border-sidebar-active text-on-sidebar-surface text-xs rounded 
                                      opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity 
                                      whitespace-nowrap z-50 shadow-lg">
                          {item.name} {item.badge ? `(${item.badge})` : ''}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-sidebar-active shrink-0 flex flex-col gap-1">
          <button
            onClick={() => {
              setActiveTab('profile');
              setMobileMenuOpen(false);
            }}
            className={`
              w-full flex items-center gap-3 px-3 py-2 rounded transition-colors duration-150
              ${activeTab === 'profile'
                ? 'bg-sidebar-active text-on-sidebar-surface border-l-2 border-brand-cobalt'
                : 'text-sidebar-muted hover:text-on-sidebar-surface hover:bg-sidebar-active'
              }
              ${sidebarCollapsed ? 'justify-center border-l-0' : ''}
              group relative
            `}
            title={sidebarCollapsed ? 'Profile' : ''}
          >
            <User className={`h-[18px] w-[18px] shrink-0 ${activeTab === 'profile' ? 'text-light-inverse-primary' : ''}`} />
            {!sidebarCollapsed && <span className="font-label text-label-lg">Profile</span>}
            {sidebarCollapsed && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-sidebar-surface border border-sidebar-active text-on-sidebar-surface text-xs rounded 
                            opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity 
                            whitespace-nowrap z-50 shadow-lg">
                Profile
              </div>
            )}
          </button>
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-3 px-3 py-2 rounded
              text-sidebar-muted hover:text-light-error-container hover:bg-sidebar-active transition-colors duration-150
              ${sidebarCollapsed ? 'justify-center' : ''}
              group relative
            `}
            title={sidebarCollapsed ? 'Logout' : ''}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!sidebarCollapsed && <span className="font-label text-label-lg">Logout</span>}
            {sidebarCollapsed && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-sidebar-surface border border-sidebar-active text-on-sidebar-surface text-xs rounded 
                            opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity 
                            whitespace-nowrap z-50 shadow-lg">
                Logout
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-light-on-surface/40 z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ─── MAIN CONTENT ───────────────────────────────────────────────────── */}
      <main className={`
        transition-all duration-300
        ${sidebarCollapsed ? 'md:ml-20' : 'md:ml-64'}
        ml-0
        min-h-screen flex flex-col
      `}>
        {/* Header */}
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between px-4 sm:px-6 py-3 gap-3">
            <div className="order-1 flex items-center gap-3 min-w-0 flex-1 lg:flex-initial">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low shrink-0"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="font-headline text-headline-md text-light-on-surface truncate">
                {navigation.find(n => n.id === activeTab)?.name || 'Dashboard'}
              </h1>
            </div>
            
            <div className="order-3 lg:order-2 w-full lg:flex-1 lg:max-w-md lg:min-w-[260px]">
              <SearchBar 
                onSelect={handleSearchSelect}
                placeholder="Search members, leads, staff..."
              />
            </div>
            
            <div className="order-2 lg:order-3 flex items-center gap-2 sm:gap-3 justify-end shrink-0">
              
              {/* Minor Glowing Plan Expiry Beacon (shows when gym's plan ends in <= 3 days or expired) */}
              {(isExpiringSoon || isExpired) && (
                <button
                  onClick={() => {
                    if (canSeeBilling) {
                      setActiveTab('billing');
                    } else {
                      setShowNotifications(true);
                    }
                  }}
                  title={isExpired ? 'Gym subscription has expired!' : `Gym plan ends in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}! Click to view.`}
                  className={`group relative flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${
                    isExpired
                      ? 'bg-light-error-container text-light-on-error-container border border-light-error/30 hover:opacity-90'
                      : 'bg-warning-container text-on-warning-container border border-warning/30 hover:opacity-90'
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      isExpired ? 'bg-light-error' : 'bg-warning'
                    }`}></span>
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${
                      isExpired ? 'bg-light-error' : 'bg-warning'
                    }`}></span>
                  </span>
                  <span className="hidden sm:inline font-label text-label-md">
                    {isExpired ? 'Plan Expired' : `Plan Ends in ${daysRemaining}d`}
                  </span>
                  <span className="sm:hidden font-mono font-bold">
                    {isExpired ? 'Expired' : `${daysRemaining}d`}
                  </span>
                </button>
              )}

              {/* Hide/Show Values Eye Toggle */}
              <button
                onClick={toggleHideValues}
                className={`inline-flex items-center justify-center w-9 h-9 rounded border transition-colors ${
                  hideValues 
                    ? 'bg-warning-container text-on-warning-container border-warning/40' 
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
                }`}
                title={hideValues ? 'Show values' : 'Hide values'}
                aria-label={hideValues ? 'Show values' : 'Hide values'}
              >
                {hideValues ? (
                  <Eye className="h-[18px] w-[18px]" />
                ) : (
                  <EyeOff className="h-[18px] w-[18px]" />
                )}
              </button>

              {/* Notification Bell & Dropdown */}
              <div className="relative">
                <button 
                  ref={notifButtonRef}
                  onClick={() => setShowNotifications(prev => !prev)}
                  className={`inline-flex items-center justify-center w-9 h-9 rounded border relative transition-colors ${
                    showNotifications
                      ? 'bg-light-surface-container-low text-light-on-surface border-light-primary'
                      : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                  title="Notifications"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {(isExpiringSoon || isExpired || (notificationsData.unread_count > 0)) && (
                    <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                      isExpired ? 'bg-light-error' : isExpiringSoon ? 'bg-warning' : 'bg-light-error'
                    }`} />
                  )}
                </button>

                {/* Notifications Dropdown Panel */}
                {showNotifications && (
                  <div 
                    ref={notifMenuRef}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200"
                  >
                    <div className="flex items-center justify-between px-4 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-gray-700" />
                        <h4 className="font-semibold text-sm text-gray-900">Notifications</h4>
                        {notificationsData.unread_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                            {notificationsData.unread_count} new
                          </span>
                        )}
                      </div>
                      <button 
                        onClick={() => fetchNotifications()}
                        title="Refresh"
                        className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="max-h-[380px] overflow-y-auto px-3 py-2 space-y-2.5">
                      {/* SaaS Plan Expiry Alert Card */}
                      {planAlert && (isExpiringSoon || isExpired) ? (
                        <div className={`p-3.5 rounded-xl border transition-all ${
                          isExpired 
                            ? 'bg-rose-50/70 border-rose-200' 
                            : 'bg-amber-50/70 border-amber-200'
                        }`}>
                          <div className="flex items-start gap-2.5">
                            <div className={`p-2 rounded-lg mt-0.5 flex-shrink-0 ${
                              isExpired ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                            }`}>
                              <AlertTriangle className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className={`text-xs font-bold uppercase tracking-wider ${
                                  isExpired ? 'text-rose-700' : 'text-amber-700'
                                }`}>
                                  {isExpired ? 'Subscription Expired' : 'Plan Expiring Soon'}
                                </span>
                                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                  isExpired ? 'bg-rose-200 text-rose-800' : 'bg-amber-200 text-amber-800'
                                }`}>
                                  {isExpired ? '0 days' : `${daysRemaining}d left`}
                                </span>
                              </div>
                              <p className="text-xs text-gray-700 mt-1 leading-snug">
                                {planAlert.message}
                              </p>
                              {planAlert.end_date && (
                                <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> Ends on {new Date(planAlert.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </p>
                              )}
                              {canSeeBilling && (
                                <button
                                  onClick={() => {
                                    setActiveTab('billing');
                                    setShowNotifications(false);
                                  }}
                                  className={`mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold text-white transition-all shadow-sm ${
                                    isExpired 
                                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200' 
                                      : 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
                                  }`}
                                >
                                  <Crown className="h-3.5 w-3.5" /> Renew Subscription Now
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        planAlert && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
                              <CheckCircle className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-800">
                                Plan Active ({planAlert.plan_name || 'Standard'})
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {daysRemaining > 0 ? `${daysRemaining} days remaining` : 'Subscription is in good standing'}
                              </p>
                            </div>
                          </div>
                        )
                      )}

                      {/* Recent Biometric Security Alerts (e.g. Access Denied) */}
                      {notificationsData.recent_alerts && notificationsData.recent_alerts.length > 0 && (
                        <div>
                          <div className="px-1 pt-1 pb-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                            Biometric Security Alerts
                          </div>
                          <div className="space-y-1.5">
                            {notificationsData.recent_alerts.map((alert, idx) => (
                              <div 
                                key={alert.id || idx}
                                className="p-2.5 rounded-lg bg-red-50/60 border border-red-100 text-xs flex items-start gap-2"
                              >
                                <Shield className="h-3.5 w-3.5 text-rose-500 flex-shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-gray-900 truncate">
                                      {alert.member_name}
                                    </span>
                                    <span className="text-[10px] text-rose-600 font-medium">Denied</span>
                                  </div>
                                  <p className="text-[11px] text-gray-600 mt-0.5">
                                    {alert.reason || 'Membership expired'} · {alert.device_name}
                                  </p>
                                  <span className="text-[10px] text-gray-400">
                                    {alert.time ? new Date(alert.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Empty state if neither */}
                      {(!planAlert || (!isExpiringSoon && !isExpired)) && (!notificationsData.recent_alerts || notificationsData.recent_alerts.length === 0) && (
                        <div className="py-6 text-center text-gray-400">
                          <CheckCircle className="h-8 w-8 mx-auto text-emerald-400 mb-2 opacity-80" />
                          <p className="text-xs font-medium text-gray-600">All caught up!</p>
                          <p className="text-[11px] text-gray-400 mt-0.5">No critical alerts for your gym</p>
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    {canSeeBilling && (
                      <div className="px-3 pt-2 mt-1 border-t border-gray-100">
                        <button
                          onClick={() => {
                            setActiveTab('billing');
                            setShowNotifications(false);
                          }}
                          className="w-full flex items-center justify-between py-1.5 px-3 rounded-lg text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                        >
                          <span className="flex items-center gap-1.5">
                            <Crown className="h-3.5 w-3.5 text-amber-500" /> Upgrade Plan
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-light-outline-variant">
                <button
                  ref={userButtonRef}
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <div className="w-9 h-9 rounded-full bg-light-primary flex items-center justify-center text-light-on-primary font-label text-label-md shrink-0">
                    {userInitials}
                  </div>
                  <div className="hidden sm:block">
                    <p className="font-label text-label-md text-light-on-surface leading-tight">{user?.full_name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant capitalize leading-tight">{user?.role?.replace('_', ' ')}</p>
                  </div>
                  <ChevronDown className="h-4 w-4 text-light-on-surface-variant hidden sm:block" />
                </button>
              </div>
            </div>
          </div>

          {/* User Dropdown */}
          {showUserMenu && (
            <div 
              ref={userMenuRef}
              className="absolute right-6 mt-2 w-56 bg-white rounded-xl shadow-xl py-2 border border-gray-100 z-50"
            >
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900">{user?.full_name}</p>
                <p className="text-xs text-gray-500 mt-1">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  setActiveTab('profile');
                  setShowUserMenu(false);
                }}
                className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full"
              >
                <User className="h-4 w-4" />
                Profile
              </button>
              <button
                onClick={() => {
                  setShowCurrencyModal(true);
                  setShowUserMenu(false);
                }}
                className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full"
              >
                <IndianRupee className="h-4 w-4" />
                Currency ({currencySymbol})
              </button>

              {/* ✅ Quick link to Upgrade from user menu */}
              {canSeeBilling && (
                <button
                  onClick={() => {
                    setActiveTab('billing');
                    setShowUserMenu(false);
                  }}
                  className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full"
                >
                  <Crown className="h-4 w-4 text-amber-500" />
                  Upgrade
                </button>
              )}

              <button
                onClick={() => {
                  setActiveTab('settings');
                  setShowUserMenu(false);
                }}
                className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full"
              >
                <Settings className="h-4 w-4" />
                Settings
              </button>
              <hr className="my-1" />
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </header>

        {/* Page Content */}
        <div className={`flex-1 p-4 sm:p-5 md:p-6 ${activeTab === 'dashboard' ? 'max-w-[1440px] w-full mx-auto' : ''}`}>
          <PageNoticeBanner page={activeTab} />
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'members' && canSeeMembers && (
            <Members 
              initialMemberId={selectedMemberId} 
              onMemberSelect={(id) => setSelectedMemberId(id)}
            />
          )}
          {activeTab === 'pt' && <PTPage />}
          {activeTab === 'membership-plans' && <MembershipPlans />}
          {activeTab === 'addons' && <AddOns />}
          {activeTab === 'balance' && canSeeBalances && <Balance />}
          {activeTab === 'devices' && canSeeDevices && <DeviceManager />}
          {activeTab === 'attendance' && canSeeAttendance && <LiveMonitoring />}
          {activeTab === 'history' && canSeeAttendance && <AttendanceHistory />}
          {activeTab === 'expenses' && canSeeExpenses && <Expenses />}
          {activeTab === 'staff' && canSeeStaff && (
            <Staff 
              initialStaffId={selectedStaffId}
              onStaffSelect={(id) => setSelectedStaffId(id)}
            />
          )}
          {activeTab === 'diet-plans' && <DietPlans />}
          {activeTab === 'workout-plans' && <WorkoutPlans />}
          {activeTab === 'irregular-members' && canSeeAttendance && <IrregularMembers />}
          {activeTab === 'profile' && <Profile initialTab={profileInitialTab} onNavigate={(tab) => setActiveTab(tab)} />}
          {activeTab === 'payments' && canSeePayments && <Payments />}
          {activeTab === 'leads' && canSeeLeads && (
            <Leads 
              initialLeadId={selectedLeadId}
              onLeadSelect={(id) => setSelectedLeadId(id)}
            />
          )}
          {activeTab === 'follow-ups' && canSeeLeads && (
            <FollowUpPage />
          )}
          {activeTab === 'trainer-schedule' && <TrainerSchedule />}
          {activeTab === 'historical-invoices' && <HistoricalInvoices />}
          {activeTab === 'plan-upgrades' && (canSeeMembers || canSeeMemberships) && (
            <MembershipUpgradesReport
              variant="gym"
              onSelectMember={(memberId) => {
                setSelectedMemberId(null);
                setTimeout(() => {
                  setSelectedMemberId(memberId);
                  setActiveTab('members');
                }, 0);
              }}
            />
          )}
          {activeTab === 'whatsapp-chat' && (
            <WhatsAppChatScreen onNavigateToConnect={() => navigateToProfile('whatsapp')} />
          )}
          {activeTab === 'whatsapp-logs' && <WhatsAppLogs />}
          {activeTab === 'whatsapp-notifications' && canSeeWhatsApp && <WhatsAppNotifications />}

          {/* ✅ NEW — Billing & Plan tab */}
          {activeTab === 'billing' && canSeeBilling && <BillingSettings />}
        </div>

        {/* Footer */}
        <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant py-4 px-6 mt-auto">
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-light-on-surface-variant">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-success" />
              <span>Support WhatsApp:</span>
              <a href="https://wa.me/919041300884" className="text-success hover:underline">+91-9041300884</a>
            </div>
            <span className="text-light-outline-variant">|</span>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-light-error" />
              <span>Email:</span>
              <a href="mailto:info@maskottchentechnology.com" className="text-light-primary hover:underline">info@maskottchentenology.com</a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Dashboard;