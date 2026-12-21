// src/pages/AdminDashboard.jsx — COMPLETE
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Building2, Activity, CheckCircle, XCircle, Settings,
  LogOut, Bell, ChevronDown, Menu, X, Home, Shield, RefreshCw,
  Loader2, Mail, Phone, Eye, MapPin, Search, UserCheck, UserX,
  Clock, Calendar, AlertCircle, User, Edit, Trash2, Plus,
  Filter, Download, Database, Server, HardDrive, Globe,
  DollarSign, CreditCard, Award, Star, Zap, Target,
  TrendingUp, TrendingDown, BarChart3, ChevronRight, Save, MessageSquare,
  Wallet, Receipt, FileText, Users as UsersIcon, Briefcase, Calendar as CalendarIcon,
  ChevronLeft, PanelLeftClose, PanelLeftOpen, ArrowLeft, ExternalLink,
  BookOpen, Hash, Phone as PhoneIcon, Mail as MailIcon, Dumbbell, Gift,
  PieChart, Layers, LayoutGrid, List, Grid, Maximize2, AlertTriangle,
  Crown, MessageCircle, PhoneCall, Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { fetchWhatsAppUnreadCount } from '../services/api';
import toast from 'react-hot-toast';
import { formatCurrency, formatDate, formatDateTime, statusBadge, roleBadge } from '../services/adminHelpers';
import GymList from '../components/admin/GymList';
import GymDetails from '../components/admin/GymDetails';
import AttendanceList from '../components/admin/AttendanceList';
import IrregularMembers from '../components/attendance/IrregularMembers';
import SubscriptionManager from '../components/admin/SubscriptionManager';
import AdminRevenueGraph from '../components/admin/AdminRevenueGraph';
import SoftwarePlanModal from '../components/admin/SoftwarePlanModal';
import WhatsAppChatScreen from '../components/admin/WhatsAppChatScreen';
import WhatsAppLogs from '../components/WhatsAppLogs';
import ActiveUsersTracker from '../components/admin/ActiveUsersTracker';
import WhatsAppAccountsManager from '../components/admin/WhatsAppAccountsManager';
import GymPageNotices from '../components/admin/GymPageNotices';
import MembershipUpgradesReport from '../components/MembershipUpgradesReport';

// ─── Field components ─────────────────────────────────────────────────

const Field = ({ label, name, value, onChange, type = 'text', options, readOnly }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</label>
    {options ? (
      <select
        name={name}
        value={value ?? ''}
        onChange={onChange}
        disabled={readOnly}
        className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    ) : type === 'textarea' ? (
      <textarea
        name={name}
        value={value ?? ''}
        onChange={onChange}
        readOnly={readOnly}
        rows={3}
        className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none disabled:opacity-50"
      />
    ) : (
      <input
        type={type}
        name={name}
        value={value ?? ''}
        onChange={onChange}
        readOnly={readOnly}
        className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 read-only:opacity-60"
      />
    )}
  </div>
);

// ─── Edit Modals ──────────────────────────────────────────────────────

const EditGymModal = ({ gym, onClose, onSave }) => {
  const [form, setForm] = useState(gym || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    const data = {
      name: form.name,
      address: form.address,
      phone: form.phone,
      email: form.email,
      description: form.description,
      opening_time: form.opening_time,
      closing_time: form.closing_time,
      subscription_plan: form.subscription_plan,
      subscription_status: form.subscription_status,
      is_active: form.is_active === true || form.is_active === 'true',
      max_members: parseInt(form.max_members) || 100,
      max_staff: parseInt(form.max_staff) || 5,
    };
    onSave(data);
  };
  return (
    <ModalShell title="Edit Gym" icon={<Building2 className="h-5 w-5 text-purple-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Gym Name" name="name" value={form.name} onChange={handleChange} />
        <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} />
        <div className="md:col-span-2">
          <Field label="Address" name="address" value={form.address} onChange={handleChange} />
        </div>
        <Field label="Email" name="email" value={form.email} onChange={handleChange} type="email" />
        <Field label="Description" name="description" value={form.description} onChange={handleChange} />
        <Field label="Opening Time" name="opening_time" value={form.opening_time} onChange={handleChange} />
        <Field label="Closing Time" name="closing_time" value={form.closing_time} onChange={handleChange} />
        <Field
          label="Subscription Plan"
          name="subscription_plan"
          value={form.subscription_plan}
          onChange={handleChange}
          options={[
            { value: 'basic', label: 'Basic' },
            { value: 'pro', label: 'Pro' },
            { value: 'enterprise', label: 'Enterprise' },
          ]}
        />
        <Field
          label="Subscription Status"
          name="subscription_status"
          value={form.subscription_status}
          onChange={handleChange}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
            { value: 'trial', label: 'Trial' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
        <Field
          label="Status"
          name="is_active"
          value={String(form.is_active)}
          onChange={handleChange}
          options={[
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Inactive' },
          ]}
        />
        <Field label="Max Members" name="max_members" value={form.max_members} onChange={handleChange} type="number" />
        <Field label="Max Staff" name="max_staff" value={form.max_staff} onChange={handleChange} type="number" />
      </div>
    </ModalShell>
  );
};

const EditUserModal = ({ user, onClose, onSave }) => {
  const [form, setForm] = useState(user || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      full_name: form.full_name,
      email: form.email,
      username: form.username,
      phone: form.phone,
      is_active: form.is_active === true || form.is_active === 'true',
      is_verified: form.is_verified === true || form.is_verified === 'true',
      gym_id: form.gym_id ? parseInt(form.gym_id) : null,
    });
  };
  return (
    <ModalShell title="Edit User" icon={<Users className="h-5 w-5 text-blue-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Full Name" name="full_name" value={form.full_name} onChange={handleChange} />
        <Field label="Username" name="username" value={form.username} onChange={handleChange} />
        <Field label="Email" name="email" value={form.email} onChange={handleChange} type="email" />
        <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} />
        <Field label="Active" name="is_active" value={String(form.is_active)} onChange={handleChange}
          options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]} />
        <Field label="Verified" name="is_verified" value={String(form.is_verified)} onChange={handleChange}
          options={[{ value: 'true', label: 'Verified' }, { value: 'false', label: 'Not Verified' }]} />
      </div>
    </ModalShell>
  );
};

const EditMemberModal = ({ member, onClose, onSave }) => {
  const [form, setForm] = useState(member || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      full_name: form.full_name,
      email: form.email,
      phone: form.phone,
      address: form.address,
      gender: form.gender,
      is_active: form.is_active === true || form.is_active === 'true',
    });
  };
  return (
    <ModalShell title="Edit Member" icon={<User className="h-5 w-5 text-green-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Full Name" name="full_name" value={form.full_name} onChange={handleChange} />
        <Field label="Email" name="email" value={form.email} onChange={handleChange} type="email" />
        <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} />
        <Field label="Address" name="address" value={form.address} onChange={handleChange} />
        <Field label="Gender" name="gender" value={form.gender} onChange={handleChange}
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
            { value: 'other', label: 'Other' },
          ]} />
        <Field label="Status" name="is_active" value={String(form.is_active)} onChange={handleChange}
          options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]} />
      </div>
    </ModalShell>
  );
};

const EditStaffModal = ({ staff, onClose, onSave }) => {
  const [form, setForm] = useState(staff || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      position: form.position,
      salary: form.salary ? parseFloat(form.salary) : null,
      specializations: form.specializations,
      is_active: form.is_active === true || form.is_active === 'true',
    });
  };
  return (
    <ModalShell title="Edit Staff" icon={<Briefcase className="h-5 w-5 text-orange-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Position" name="position" value={form.position} onChange={handleChange} />
        <Field label="Salary" name="salary" value={form.salary} onChange={handleChange} type="number" />
        <div className="md:col-span-2">
          <Field label="Specializations" name="specializations" value={form.specializations} onChange={handleChange} />
        </div>
        <Field label="Status" name="is_active" value={String(form.is_active)} onChange={handleChange}
          options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]} />
      </div>
    </ModalShell>
  );
};

const EditPlanModal = ({ plan, onClose, onSave }) => {
  const [form, setForm] = useState(plan || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      name: form.name,
      description: form.description,
      price: parseFloat(form.price) || 0,
      discounted_price: form.discounted_price ? parseFloat(form.discounted_price) : null,
      duration_days: parseInt(form.duration_days) || 30,
      plan_type: form.plan_type,
      is_active: form.is_active === true || form.is_active === 'true',
    });
  };
  return (
    <ModalShell title="Edit Plan" icon={<Award className="h-5 w-5 text-yellow-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Plan Name" name="name" value={form.name} onChange={handleChange} />
        <Field label="Description" name="description" value={form.description} onChange={handleChange} />
        <Field label="Price" name="price" value={form.price} onChange={handleChange} type="number" />
        <Field label="Discounted Price" name="discounted_price" value={form.discounted_price} onChange={handleChange} type="number" />
        <Field label="Duration (days)" name="duration_days" value={form.duration_days} onChange={handleChange} type="number" />
        <Field label="Plan Type" name="plan_type" value={form.plan_type} onChange={handleChange}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'quarterly', label: 'Quarterly' },
            { value: 'half_yearly', label: 'Half Yearly' },
            { value: 'yearly', label: 'Yearly' },
          ]} />
        <Field label="Status" name="is_active" value={String(form.is_active)} onChange={handleChange}
          options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]} />
      </div>
    </ModalShell>
  );
};

const EditMembershipModal = ({ membership, onClose, onSave }) => {
  const [form, setForm] = useState(membership || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({ status: form.status, payment_status: form.payment_status, notes: form.notes });
  };
  return (
    <ModalShell title="Edit Membership" icon={<CreditCard className="h-5 w-5 text-pink-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Status" name="status" value={form.status} onChange={handleChange}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'expired', label: 'Expired' },
            { value: 'cancelled', label: 'Cancelled' },
            { value: 'pending', label: 'Pending' },
          ]} />
        <Field label="Payment Status" name="payment_status" value={form.payment_status} onChange={handleChange}
          options={[
            { value: 'paid', label: 'Paid' },
            { value: 'pending', label: 'Pending' },
            { value: 'overdue', label: 'Overdue' },
          ]} />
        <div className="md:col-span-2">
          <Field label="Notes" name="notes" value={form.notes} onChange={handleChange} type="textarea" />
        </div>
      </div>
    </ModalShell>
  );
};

const EditPaymentModal = ({ payment, onClose, onSave }) => {
  const [form, setForm] = useState(payment || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      status: form.status,
      payment_method: form.payment_method,
      notes: form.notes,
      amount: parseFloat(form.amount) || 0,
    });
  };
  return (
    <ModalShell title="Edit Payment" icon={<DollarSign className="h-5 w-5 text-green-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Amount" name="amount" value={form.amount} onChange={handleChange} type="number" />
        <Field label="Payment Method" name="payment_method" value={form.payment_method} onChange={handleChange}
          options={[
            { value: 'cash', label: 'Cash' },
            { value: 'card', label: 'Card' },
            { value: 'bank_transfer', label: 'Bank Transfer' },
            { value: 'upi', label: 'UPI' },
            { value: 'online', label: 'Online' },
          ]} />
        <Field label="Status" name="status" value={form.status} onChange={handleChange}
          options={[
            { value: 'paid', label: 'Paid' },
            { value: 'pending', label: 'Pending' },
            { value: 'overdue', label: 'Overdue' },
            { value: 'cancelled', label: 'Cancelled' },
          ]} />
        <div className="md:col-span-2">
          <Field label="Notes" name="notes" value={form.notes} onChange={handleChange} type="textarea" />
        </div>
      </div>
    </ModalShell>
  );
};

const EditLeadModal = ({ lead, onClose, onSave }) => {
  const [form, setForm] = useState(lead || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      full_name: form.full_name,
      phone: form.phone,
      email: form.email,
      status: form.status,
      source: form.source,
      interest: form.interest,
      notes: form.notes,
    });
  };
  return (
    <ModalShell title="Edit Lead" icon={<Target className="h-5 w-5 text-orange-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Full Name" name="full_name" value={form.full_name} onChange={handleChange} />
        <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} />
        <Field label="Email" name="email" value={form.email} onChange={handleChange} type="email" />
        <Field label="Source" name="source" value={form.source} onChange={handleChange}
          options={[
            { value: 'walk_in', label: 'Walk-in' },
            { value: 'phone_call', label: 'Phone Call' },
            { value: 'whatsapp', label: 'WhatsApp' },
            { value: 'instagram', label: 'Instagram' },
            { value: 'facebook', label: 'Facebook' },
            { value: 'google', label: 'Google' },
            { value: 'referral', label: 'Referral' },
            { value: 'website', label: 'Website' },
          ]} />
        <Field label="Status" name="status" value={form.status} onChange={handleChange}
          options={[
            { value: 'new', label: 'New' },
            { value: 'contacted', label: 'Contacted' },
            { value: 'interested', label: 'Interested' },
            { value: 'not_interested', label: 'Not Interested' },
            { value: 'converted', label: 'Converted' },
            { value: 'lost', label: 'Lost' },
          ]} />
        <div className="md:col-span-2">
          <Field label="Notes" name="notes" value={form.notes} onChange={handleChange} type="textarea" />
        </div>
      </div>
    </ModalShell>
  );
};

const EditExpenseModal = ({ expense, onClose, onSave }) => {
  const [form, setForm] = useState(expense || {});
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = () => {
    onSave({
      title: form.title,
      description: form.description,
      amount: parseFloat(form.amount) || 0,
      category: form.category,
      vendor_name: form.vendor_name,
    });
  };
  return (
    <ModalShell title="Edit Expense" icon={<Wallet className="h-5 w-5 text-red-400" />} onClose={onClose} onSave={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Title" name="title" value={form.title} onChange={handleChange} />
        <Field label="Amount" name="amount" value={form.amount} onChange={handleChange} type="number" />
        <Field label="Category" name="category" value={form.category} onChange={handleChange}
          options={[
            { value: 'maintenance', label: 'Maintenance' },
            { value: 'equipment', label: 'Equipment' },
            { value: 'salary', label: 'Salary' },
            { value: 'electricity', label: 'Electricity' },
            { value: 'water', label: 'Water' },
            { value: 'internet', label: 'Internet' },
            { value: 'housekeeping', label: 'Housekeeping' },
            { value: 'utilities', label: 'Utilities' },
            { value: 'rent', label: 'Rent' },
            { value: 'marketing', label: 'Marketing' },
            { value: 'supplies', label: 'Supplies' },
            { value: 'training', label: 'Training' },
            { value: 'other', label: 'Other' },
          ]} />
        <Field label="Vendor" name="vendor_name" value={form.vendor_name} onChange={handleChange} />
        <div className="md:col-span-2">
          <Field label="Description" name="description" value={form.description} onChange={handleChange} type="textarea" />
        </div>
      </div>
    </ModalShell>
  );
};

// ─── Modal Shell ──────────────────────────────────────────────────────

const ModalShell = ({ title, icon, children, onClose, onSave }) => {
  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    setSaving(true);
    try { await onSave(); } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
      <div className="bg-gray-900 border border-gray-700 rounded-xl sm:rounded-2xl w-full max-w-2xl my-4 sm:my-8 shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-700">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {icon}
            <h2 className="text-base sm:text-lg font-bold text-white truncate">{title}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 sm:p-2 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white transition-colors flex-shrink-0">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-4 sm:px-6 py-4 sm:py-5 max-h-[75vh] sm:max-h-[65vh] overflow-y-auto">{children}</div>
        <div className="flex justify-end gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-700 bg-gray-800/50 rounded-b-xl sm:rounded-b-2xl">
          <button onClick={onClose} className="px-4 sm:px-5 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl text-sm font-medium transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 sm:px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Delete Confirm Modal ─────────────────────────────────────────────

const DeleteConfirmModal = ({ target, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);
  const handleConfirm = async () => {
    setDeleting(true);
    try { await onConfirm(); } finally { setDeleting(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
      <div className="bg-gray-900 border border-red-800/50 rounded-xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-red-900/50 p-2 rounded-xl">
            <AlertCircle className="h-6 w-6 text-red-400" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-white">Confirm Delete</h3>
        </div>
        <p className="text-gray-300 mb-2 text-sm sm:text-base">
          Are you sure you want to delete this <span className="text-red-400 font-semibold">{target?.type}</span>?
        </p>
        {target?.name && (
          <p className="text-gray-400 text-sm mb-4 bg-gray-800 px-3 py-2 rounded-lg break-all">
            <span className="text-white">{target.name}</span>
          </p>
        )}
        <p className="text-xs text-gray-500 mb-6">This action <span className="text-red-400">cannot be undone</span>. All related data may also be deleted.</p>
        <div className="flex justify-end gap-2 sm:gap-3">
          <button onClick={onClose} className="px-4 sm:px-5 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl text-sm font-medium">Cancel</button>
          <button onClick={handleConfirm} disabled={deleting}
            className="flex items-center gap-2 px-4 sm:px-5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-medium disabled:opacity-50">
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Table Header ─────────────────────────────────────────────────────

const TableHeader = ({ cols }) => (
  <thead>
    <tr className="bg-gray-800/80 border-b border-gray-700">
      {cols.map((col, i) => (
        <th key={i} className="px-3 sm:px-4 py-2.5 sm:py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
          {col}
        </th>
      ))}
    </tr>
  </thead>
);

// ─── Action Buttons ───────────────────────────────────────────────────

const ActionBtns = ({ onEdit, onDelete }) => (
  <div className="flex items-center gap-1.5 whitespace-nowrap">
    <button onClick={onEdit}
      className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-blue-900/40 hover:bg-blue-900/70 text-blue-300 rounded-lg border border-blue-800/50 transition-colors">
      <Edit className="h-3.5 w-3.5" /> Edit
    </button>
    <button onClick={onDelete}
      className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-red-900/40 hover:bg-red-900/70 text-red-300 rounded-lg border border-red-800/50 transition-colors">
      <Trash2 className="h-3.5 w-3.5" /> Del
    </button>
  </div>
);

// ─── Stat Card ────────────────────────────────────────────────────────

const StatCard = ({ icon: Icon, label, value, sub, color = 'purple', onClick }) => {
  const colors = {
    purple: 'border-purple-500 bg-purple-900/20 text-purple-400',
    blue: 'border-blue-500 bg-blue-900/20 text-blue-400',
    green: 'border-green-500 bg-green-900/20 text-green-400',
    orange: 'border-orange-500 bg-orange-900/20 text-orange-400',
    pink: 'border-pink-500 bg-pink-900/20 text-pink-400',
    yellow: 'border-yellow-500 bg-yellow-900/20 text-yellow-400',
    red: 'border-red-500 bg-red-900/20 text-red-400',
    teal: 'border-teal-500 bg-teal-900/20 text-teal-400',
    indigo: 'border-indigo-500 bg-indigo-900/20 text-indigo-400',
    emerald: 'border-emerald-500 bg-emerald-900/20 text-emerald-400',
    amber: 'border-amber-500 bg-amber-900/20 text-amber-400',
    cyan: 'border-cyan-500 bg-cyan-900/20 text-cyan-400',
  };
  return (
    <div onClick={onClick}
      className={`bg-gray-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border-l-4 ${colors[color]} ${onClick ? 'cursor-pointer hover:bg-gray-750 transition-colors' : ''}`}>
      <div className={`inline-flex p-2 sm:p-2.5 rounded-lg sm:rounded-xl mb-2 sm:mb-3 ${colors[color]}`}>
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
      <p className="text-gray-400 text-xs font-medium truncate">{label}</p>
      <p className="text-lg sm:text-2xl font-bold text-white mt-0.5 sm:mt-1 truncate">{value}</p>
      {sub && <p className="text-[11px] sm:text-xs text-gray-500 mt-1.5 sm:mt-2 truncate">{sub}</p>}
    </div>
  );
};

// ─── Empty row ────────────────────────────────────────────────────────

const EmptyRow = ({ text }) => (
  <div className="py-16 text-center text-gray-500">
    <Database className="h-10 w-10 mx-auto mb-3 opacity-30" />
    <p className="text-sm">{text}</p>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────

const AdminDashboard = ({ defaultTab }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState(defaultTab || 'overview');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRole, setFilterRole] = useState('all');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Modal states
  const [editModal, setEditModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // ✅ NEW: Subscription Manager modal
  const [subscriptionGym, setSubscriptionGym] = useState(null);
  // ✅ Software Plan (Free / Monthly / Yearly + Custom Price + Dates) modal
  const [softwarePlanGym, setSoftwarePlanGym] = useState(null);

  // WhatsApp toggle
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [togglingWhatsApp, setTogglingWhatsApp] = useState(false);

  // Email toggle
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [togglingEmail, setTogglingEmail] = useState(false);

  // Gym details view
  const [selectedGym, setSelectedGym] = useState(null);
  const [selectedGymId, setSelectedGymId] = useState(null);
  const [viewingGymDetails, setViewingGymDetails] = useState(false);
  const [loadingGymDetails, setLoadingGymDetails] = useState(false);
  const [gymMemberSearch, setGymMemberSearch] = useState('');
  const [filteredGymMembers, setFilteredGymMembers] = useState([]);

  // Data
  const [stats, setStats] = useState({});
  const [gyms, setGyms] = useState([]);
  const [users, setUsers] = useState([]);
  const [members, setMembers] = useState([]);
  const [memberPage, setMemberPage] = useState(1);
  const [membersTotal, setMembersTotal] = useState(0);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const prevMemberSearchRef = React.useRef(searchTerm);
  const [staff, setStaff] = useState([]);
  const [plans, setPlans] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentsTotal, setPaymentsTotal] = useState(0);
  const [paymentsTotalAmount, setPaymentsTotalAmount] = useState(0);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const prevPaymentSearchRef = React.useRef(searchTerm);
  const [leads, setLeads] = useState([]);
  const [expenses, setExpenses] = useState([]);

  // ─── Fetch WhatsApp status ──────────────────────────────────────────
  const fetchWhatsAppStatus = useCallback(async () => {
    try {
      const response = await api.get('/whatsapp/settings/whatsapp-status');
      setWhatsappEnabled(response.data.whatsapp_enabled);
    } catch (error) {
      console.error('Error fetching WhatsApp status:', error);
      setWhatsappEnabled(true);
    }
  }, []);

  const toggleWhatsApp = async () => {
    setTogglingWhatsApp(true);
    try {
      const newStatus = !whatsappEnabled;
      await api.put('/whatsapp/settings/whatsapp-status', { enabled: newStatus });
      setWhatsappEnabled(newStatus);
      toast.success(`WhatsApp messaging ${newStatus ? 'enabled' : 'disabled'} successfully!`);
    } catch (error) {
      console.error('Error toggling WhatsApp status:', error);
      toast.error(error.response?.data?.detail || 'Failed to update WhatsApp status');
    } finally {
      setTogglingWhatsApp(false);
    }
  };

  // ─── Fetch Email status ─────────────────────────────────────────────
  const fetchEmailStatus = useCallback(async () => {
    try {
      const response = await api.get('/admin/settings/email-status');
      setEmailEnabled(response.data.email_enabled);
    } catch (error) {
      console.error('Error fetching Email status:', error);
      setEmailEnabled(true);
    }
  }, []);

  const toggleEmail = async () => {
    setTogglingEmail(true);
    try {
      const newStatus = !emailEnabled;
      await api.put('/admin/settings/email-status', { enabled: newStatus });
      setEmailEnabled(newStatus);
      toast.success(`Email service ${newStatus ? 'enabled' : 'disabled'} successfully!`);
    } catch (error) {
      console.error('Error toggling Email status:', error);
      toast.error(error.response?.data?.detail || 'Failed to update Email status');
    } finally {
      setTogglingEmail(false);
    }
  };

  const fetchUnreadChats = useCallback(async () => {
    try {
      const data = await fetchWhatsAppUnreadCount();
      setUnreadChatCount(data.unread_count || 0);
    } catch (e) {
      // ignore
    }
  }, []);

  const loadedTabsRef = useRef({});
  const [tabLoading, setTabLoading] = useState(false);

  const loadTabData = useCallback(async (tab, force = false) => {
    const needsGyms = tab === 'gyms' || tab === 'plan-upgrades' || tab === 'page-notices';
    const targetKey = needsGyms ? 'gyms' : tab;
    const supportedTabs = ['gyms', 'users', 'staff', 'plans', 'memberships', 'leads', 'expenses'];
    if (!supportedTabs.includes(targetKey)) return;
    if (!force && loadedTabsRef.current[targetKey]) return;

    setTabLoading(true);
    try {
      if (targetKey === 'gyms') {
        const res = await api.get('/admin/gyms?limit=1000');
        setGyms(res.data || []);
      } else if (targetKey === 'users') {
        const res = await api.get('/admin/users?limit=1000');
        setUsers(res.data || []);
      } else if (targetKey === 'staff') {
        const res = await api.get('/admin/staff?limit=1000');
        setStaff(res.data || []);
      } else if (targetKey === 'plans') {
        const res = await api.get('/admin/plans?limit=1000');
        setPlans(res.data || []);
      } else if (targetKey === 'memberships') {
        const res = await api.get('/admin/memberships?limit=1000');
        setMemberships(res.data || []);
      } else if (targetKey === 'leads') {
        const res = await api.get('/admin/leads?limit=1000');
        setLeads(res.data || []);
      } else if (targetKey === 'expenses') {
        const res = await api.get('/admin/expenses?limit=1000');
        setExpenses(res.data || []);
      }
      loadedTabsRef.current[targetKey] = true;
    } catch (err) {
      console.error(`Error loading ${targetKey}:`, err);
    } finally {
      setTabLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role !== 'super_admin') navigate('/dashboard');
  }, [user, navigate]);

  useEffect(() => {
    fetchAllData(false);
    fetchWhatsAppStatus();
    fetchEmailStatus();
    fetchUnreadChats();
    const interval = setInterval(fetchUnreadChats, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadTabData(selectedTab);
  }, [selectedTab, loadTabData]);

  const fetchAllData = async (showToast = false) => {
    const isInitialLoad = !stats || Object.keys(stats).length === 0;
    if (showToast) setRefreshing(true);
    else if (isInitialLoad) setLoading(true);
    try {
      loadedTabsRef.current = {};
      const statsR = await api.get('/admin/dashboard/stats').catch(() => ({ data: null }));
      if (statsR.data) setStats(statsR.data);

      if (selectedTab !== 'overview') {
        await loadTabData(selectedTab, true);
      }
      if (showToast) {
        await Promise.all([
          fetchWhatsAppStatus(),
          fetchEmailStatus(),
        ]);
        if (selectedTab === 'members') await fetchMembersPage(memberPage, searchTerm);
        if (selectedTab === 'payments') await fetchPaymentsPage(paymentPage, searchTerm);
        toast.success('Data refreshed!');
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ─── Fetch Members (Paginated & Searched) ─────────────────────────────
  const fetchMembersPage = useCallback(async (page = 1, search = '') => {
    setLoadingMembers(true);
    try {
      const skip = (page - 1) * 50;
      const searchParam = search && search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/admin/members?skip=${skip}&limit=50&paginate=true${searchParam}`);
      if (res.data) {
        if (Array.isArray(res.data)) {
          setMembers(res.data);
          const headerTotal = parseInt(res.headers?.['x-total-count'], 10);
          setMembersTotal(!isNaN(headerTotal) ? headerTotal : res.data.length);
        } else {
          setMembers(res.data.items || []);
          setMembersTotal(res.data.total ?? 0);
        }
      }
    } catch (err) {
      console.error('Error fetching members page:', err);
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  const handleMemberPageChange = (newPage) => {
    const totalPages = Math.max(1, Math.ceil((membersTotal || 0) / 50));
    if (newPage >= 1 && newPage <= totalPages && !loadingMembers) {
      setMemberPage(newPage);
      fetchMembersPage(newPage, searchTerm);
    }
  };

  useEffect(() => {
    if (selectedTab === 'members') {
      const isSearchChanged = prevMemberSearchRef.current !== searchTerm;
      prevMemberSearchRef.current = searchTerm;
      const targetPage = isSearchChanged ? 1 : memberPage;
      if (isSearchChanged && memberPage !== 1) {
        setMemberPage(1);
      }
      const timer = setTimeout(() => {
        fetchMembersPage(targetPage, searchTerm);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [selectedTab, memberPage, searchTerm, fetchMembersPage]);

  // ─── Fetch Payments (Paginated & Searched) ────────────────────────────
  const fetchPaymentsPage = useCallback(async (page = 1, search = '') => {
    setLoadingPayments(true);
    try {
      const skip = (page - 1) * 50;
      const searchParam = search && search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/admin/payments?skip=${skip}&limit=50&paginate=true${searchParam}`);
      if (res.data) {
        if (Array.isArray(res.data)) {
          setPayments(res.data);
          const headerTotal = parseInt(res.headers?.['x-total-count'], 10);
          setPaymentsTotal(!isNaN(headerTotal) ? headerTotal : res.data.length);
          const headerAmount = parseFloat(res.headers?.['x-total-amount']);
          setPaymentsTotalAmount(!isNaN(headerAmount) ? headerAmount : res.data.reduce((acc, p) => acc + (p.amount || 0), 0));
        } else {
          setPayments(res.data.items || []);
          setPaymentsTotal(res.data.total ?? 0);
          setPaymentsTotalAmount(res.data.total_amount ?? res.data.items?.reduce((acc, p) => acc + (p.amount || 0), 0) ?? 0);
        }
      }
    } catch (err) {
      console.error('Error fetching payments page:', err);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  const handlePaymentPageChange = (newPage) => {
    const totalPages = Math.max(1, Math.ceil((paymentsTotal || 0) / 50));
    if (newPage >= 1 && newPage <= totalPages && !loadingPayments) {
      setPaymentPage(newPage);
      fetchPaymentsPage(newPage, searchTerm);
    }
  };

  useEffect(() => {
    if (selectedTab === 'payments') {
      const isSearchChanged = prevPaymentSearchRef.current !== searchTerm;
      prevPaymentSearchRef.current = searchTerm;
      const targetPage = isSearchChanged ? 1 : paymentPage;
      if (isSearchChanged && paymentPage !== 1) {
        setPaymentPage(1);
      }
      const timer = setTimeout(() => {
        fetchPaymentsPage(targetPage, searchTerm);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [selectedTab, paymentPage, searchTerm, fetchPaymentsPage]);

  // ─── Gym details ──────────────────────────────────────────────────────
  const fetchGymDetails = async (gymId, gymName, showLoading = true) => {
    if (showLoading) setLoadingGymDetails(true);
    setSelectedGymId(gymId);
    setViewingGymDetails(true);
    if (showLoading) setGymMemberSearch('');

    try {
      const response = await api.get(`/admin/gyms/${gymId}`);
      setSelectedGym(response.data);

      const [membersResponse, leadsResponse] = await Promise.all([
        api.get(`/admin/gyms/${gymId}/members?limit=1000`),
        api.get(`/admin/gyms/${gymId}/leads?limit=1000`).catch(() => ({ data: [] })),
      ]);
      setSelectedGym((prev) => ({
        ...prev,
        members: membersResponse.data || [],
        leads: leadsResponse.data || [],
      }));
    } catch (error) {
      console.error('Error fetching gym details:', error);
      toast.error('Failed to load gym details');
      if (showLoading) setSelectedGym(null);
    } finally {
      if (showLoading) setLoadingGymDetails(false);
    }
  };

  const handleBackToGyms = () => {
    setViewingGymDetails(false);
    setSelectedGym(null);
    setSelectedGymId(null);
    setGymMemberSearch('');
    setFilteredGymMembers([]);
  };

  useEffect(() => {
    if (selectedGym?.members) {
      const search = gymMemberSearch.toLowerCase();
      if (search) {
        setFilteredGymMembers(
          selectedGym.members.filter(
            (m) =>
              m.full_name?.toLowerCase().includes(search) ||
              m.email?.toLowerCase().includes(search) ||
              m.phone?.includes(search)
          )
        );
      } else {
        setFilteredGymMembers(selectedGym.members);
      }
    }
  }, [gymMemberSearch, selectedGym]);

  const openEdit = (type, data) => setEditModal({ type, data });
  const closeEdit = () => setEditModal(null);

  const openDelete = (type, id, name, endpoint) =>
    setDeleteTarget({ type, id, name, endpoint: endpoint || `admin/${type}s/${id}` });
  const closeDelete = () => setDeleteTarget(null);

  const handleUpdate = async (endpoint, formData) => {
    try {
      await api.put(`/${endpoint}`, formData);
      toast.success('Updated successfully!');
      const updatedType = editModal?.type;
      closeEdit();
      if (viewingGymDetails && selectedGymId) {
        fetchGymDetails(selectedGymId, selectedGym?.name, false);
      } else {
        if (updatedType === 'member') {
          fetchMembersPage(memberPage, searchTerm);
        } else if (updatedType === 'payment') {
          fetchPaymentsPage(paymentPage, searchTerm);
        }
        fetchAllData();
      }
    } catch (err) {
      console.error('Update error:', err);
      const msg = err.response?.data?.detail?.message || err.response?.data?.detail || 'Failed to update';
      toast.error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/${deleteTarget.endpoint}`);
      toast.success('Deleted successfully!');
      const currentTarget = { ...deleteTarget };
      closeDelete();
      if (viewingGymDetails && selectedGymId) {
        if (currentTarget.type === 'member') {
          setSelectedGym((prev) =>
            prev ? { ...prev, members: (prev.members || []).filter((m) => m.id !== currentTarget.id) } : prev
          );
        } else if (currentTarget.type === 'lead') {
          setSelectedGym((prev) =>
            prev ? { ...prev, leads: (prev.leads || []).filter((l) => l.id !== currentTarget.id) } : prev
          );
        } else if (currentTarget.type === 'staff') {
          setSelectedGym((prev) =>
            prev ? { ...prev, staff: (prev.staff || []).filter((s) => s.id !== currentTarget.id) } : prev
          );
        } else if (currentTarget.type === 'plan') {
          setSelectedGym((prev) =>
            prev ? { ...prev, plans: (prev.plans || []).filter((p) => p.id !== currentTarget.id) } : prev
          );
        }
        fetchGymDetails(selectedGymId, selectedGym?.name, false);
      } else {
        if (currentTarget.type === 'member') {
          fetchMembersPage(memberPage, searchTerm);
        } else if (currentTarget.type === 'payment') {
          fetchPaymentsPage(paymentPage, searchTerm);
        }
        fetchAllData();
      }
    } catch (err) {
      console.error('Delete error:', err);
      const msg = err.response?.data?.detail?.message || err.response?.data?.detail || 'Failed to delete';
      toast.error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
  };

  const handleLeadBulkDelete = async (ids) => {
    if (!ids || ids.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${ids.length} selected lead(s)? This action cannot be undone.`)) {
      return;
    }

    try {
      const results = await Promise.allSettled(ids.map((id) => api.delete(`/admin/leads/${id}`)));
      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      if (succeeded > 0) {
        toast.success(`${succeeded} lead(s) deleted successfully!`);
        const deletedSet = new Set(
          ids.filter((_, idx) => results[idx].status === 'fulfilled')
        );
        setSelectedGym((prev) =>
          prev
            ? {
              ...prev,
              leads: (prev.leads || []).filter((l) => !deletedSet.has(l.id)),
            }
            : prev
        );
      }
      if (failed > 0) {
        toast.error(`Failed to delete ${failed} lead(s)`);
      }
    } catch (err) {
      console.error('Bulk delete leads error:', err);
      toast.error('Failed to delete leads');
    }
  };

  const handleMemberBulkDelete = async (ids) => {
    if (!ids || ids.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${ids.length} selected member(s)? This action cannot be undone.`)) {
      return;
    }

    try {
      const results = await Promise.allSettled(ids.map((id) => api.delete(`/admin/members/${id}`)));
      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      if (succeeded > 0) {
        toast.success(`${succeeded} member(s) deleted successfully!`);
        const deletedSet = new Set(
          ids.filter((_, idx) => results[idx].status === 'fulfilled')
        );
        setSelectedGym((prev) =>
          prev
            ? {
              ...prev,
              members: (prev.members || []).filter((m) => !deletedSet.has(m.id)),
            }
            : prev
        );
      }
      if (failed > 0) {
        toast.error(`Failed to delete ${failed} member(s)`);
      }

      if (viewingGymDetails && selectedGymId) {
        fetchGymDetails(selectedGymId, selectedGym?.name, false);
      } else {
        fetchAllData();
      }
    } catch (err) {
      console.error('Bulk delete error:', err);
      toast.error('Failed to delete members');
    }
  };

  // ─── Filters ──────────────────────────────────────────────────────────
  const s = searchTerm.toLowerCase();
  const filteredGyms = gyms.filter(
    (g) =>
      (g.name?.toLowerCase().includes(s) ||
        g.owner_name?.toLowerCase().includes(s) ||
        g.email?.toLowerCase().includes(s)) &&
      (filterStatus === 'all' ||
        (g.saas_status || g.subscription_status) === filterStatus)
  );
  const filteredUsers = users.filter(
    (u) =>
      (u.full_name?.toLowerCase().includes(s) ||
        u.email?.toLowerCase().includes(s) ||
        u.username?.toLowerCase().includes(s)) &&
      (filterRole === 'all' || u.role === filterRole)
  );
  const filteredMembers = members.filter(
    (m) =>
      m.full_name?.toLowerCase().includes(s) ||
      m.email?.toLowerCase().includes(s) ||
      m.phone?.includes(searchTerm)
  );
  const filteredStaff = staff.filter(
    (st) =>
      st.user?.full_name?.toLowerCase().includes(s) ||
      st.position?.toLowerCase().includes(s) ||
      st.gym_name?.toLowerCase().includes(s)
  );
  const filteredPlans = plans.filter(
    (p) => p.name?.toLowerCase().includes(s) || p.gym_name?.toLowerCase().includes(s)
  );
  const filteredMemberships = memberships.filter(
    (m) =>
      m.member?.full_name?.toLowerCase().includes(s) ||
      m.plan?.name?.toLowerCase().includes(s) ||
      m.gym_name?.toLowerCase().includes(s)
  );
  const filteredPayments = payments.filter(
    (p) =>
      p.member?.full_name?.toLowerCase().includes(s) ||
      p.transaction_id?.toLowerCase().includes(s)
  );
  const filteredLeads = leads.filter(
    (l) =>
      l.full_name?.toLowerCase().includes(s) ||
      l.phone?.includes(s) ||
      l.email?.toLowerCase().includes(s)
  );
  const filteredExpenses = expenses.filter(
    (e) =>
      e.title?.toLowerCase().includes(s) ||
      e.vendor_name?.toLowerCase().includes(s) ||
      e.gym_name?.toLowerCase().includes(s)
  );

  // ─── Navigation ───────────────────────────────────────────────────────
  const navigation = [
    { id: 'overview', name: 'Overview', icon: Home, count: null },
    { id: 'active-users', name: 'Active Users & IP', icon: Activity, count: null },
    { id: 'gyms', name: 'Gyms', icon: Building2, count: stats?.total_gyms ?? gyms.length },
    { id: 'users', name: 'Users', icon: Users, count: stats?.total_users ?? users.length },
    { id: 'members', name: 'Members', icon: User, count: stats?.total_members_across_gyms ?? membersTotal ?? members.length },
    { id: 'staff', name: 'Staff', icon: Shield, count: stats?.total_staff_across_gyms ?? staff.length },
    { id: 'plans', name: 'Plans', icon: Award, count: stats?.total_plans ?? (plans.length || null) },
    { id: 'memberships', name: 'Memberships', icon: CreditCard, count: stats?.total_memberships ?? (memberships.length || null) },
    { id: 'plan-upgrades', name: 'Upgraded Members', icon: TrendingUp, count: stats?.total_upgrades ?? null },
    { id: 'payments', name: 'Payments', icon: DollarSign, count: stats?.total_payments ?? (paymentsTotal || payments.length || null) },
    { id: 'leads', name: 'Leads', icon: Target, count: stats?.total_leads ?? (leads.length || null) },
    { id: 'expenses', name: 'Expenses', icon: Wallet, count: stats?.total_expenses ?? (expenses.length || null) },
    { id: 'attendance', name: 'Attendance', icon: Clock, count: null },
    { id: 'irregular-members', name: 'Irregular Members', icon: AlertTriangle, count: null },
    { id: 'whatsapp-chat', name: 'WhatsApp Chats', icon: MessageCircle, count: unreadChatCount > 0 ? unreadChatCount : null },
    { id: 'whatsapp', name: 'WhatsApp Logs', icon: MessageSquare, count: null },
    { id: 'whatsapp-clients', name: 'Client WABAs', icon: PhoneCall, count: null },
    { id: 'page-notices', name: 'Page Alerts', icon: Bell, count: null },
  ];

  const memberTotalPages = Math.max(1, Math.ceil((membersTotal || 0) / 50));
  const paymentTotalPages = Math.max(1, Math.ceil((paymentsTotal || 0) / 50));

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <Database className="h-16 w-16 text-purple-500/30 absolute inset-0" />
            <Loader2 className="h-16 w-16 text-purple-500 absolute inset-0 animate-spin" />
          </div>
          <p className="text-gray-300 font-medium">Loading admin dashboard…</p>
          <p className="text-xs text-gray-600">Fetching all records from database</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* ── SIDEBAR ── */}
      <aside
        className={`bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 ease-in-out fixed inset-y-0 left-0 z-50 ${mobileMenuOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full lg:translate-x-0'
          } ${sidebarCollapsed ? 'lg:w-16' : 'lg:w-56'}`}
      >
        <div className={`flex items-center justify-between px-3 h-14 border-b border-gray-800 flex-shrink-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-1.5 rounded-lg">
              <Database className="h-4 w-4 text-white" />
            </div>
            <span className={`font-bold text-sm text-white ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Admin Panel</span>
          </div>
          {/* Close button on mobile */}
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors lg:hidden"
            title="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
          {/* Collapse toggle on desktop */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors hidden lg:block"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setSelectedTab(item.id);
                setSearchTerm('');
                setFilterStatus('all');
                setFilterRole('all');
                setMobileMenuOpen(false);
                if (item.id !== 'gyms') {
                  setViewingGymDetails(false);
                  setSelectedGym(null);
                  setSelectedGymId(null);
                }
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${selectedTab === item.id
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
                } ${sidebarCollapsed ? 'lg:justify-center' : ''}`}
              title={sidebarCollapsed ? item.name : ''}
            >
              <item.icon className={`h-4 w-4 flex-shrink-0 ${sidebarCollapsed ? 'lg:h-5 lg:w-5' : ''}`} />
              <span className={`flex-1 text-left ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.name}</span>
              {item.count !== null && item.count !== undefined && (
                <span className={`px-1.5 py-0.5 rounded-full text-xs ${sidebarCollapsed ? 'lg:hidden' : ''} ${selectedTab === item.id ? 'bg-purple-500/50 text-white' : 'bg-gray-700 text-gray-400'
                  }`}>
                  {typeof item.count === 'number' ? item.count.toLocaleString() : item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="border-t border-gray-800 p-2 flex-shrink-0">
          <div className="relative">
            <button
              onClick={() => setShowUserMenu((v) => !v)}
              className={`w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800 transition-colors ${sidebarCollapsed ? 'lg:justify-center' : ''
                }`}
              title={sidebarCollapsed ? user?.full_name || 'User' : ''}
            >
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {user?.full_name?.charAt(0) || 'A'}
              </div>
              <div className={`flex-1 text-left truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-sm font-semibold text-white truncate">{user?.full_name}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
              </div>
              <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${sidebarCollapsed ? 'lg:hidden' : ''} ${showUserMenu ? 'rotate-180' : ''}`} />
            </button>

            {showUserMenu && (
              <div className="absolute bottom-full mb-2 left-0 w-52 bg-gray-800 border border-gray-700 rounded-xl shadow-xl py-2 z-50">
                <div className="px-4 py-3 border-b border-gray-700">
                  <p className="text-sm font-semibold text-white">{user?.full_name}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{user?.email}</p>
                  <span className="inline-flex items-center mt-2 px-2 py-0.5 rounded-full text-xs bg-purple-900/60 text-purple-300 border border-purple-700">
                    <Shield className="h-3 w-3 mr-1" /> Super Admin
                  </span>
                </div>
                <button
                  onClick={() => { logout(); navigate('/login'); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:bg-red-900/20 transition-colors"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div className={`flex-1 min-w-0 transition-all duration-300 ml-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-56'}`}>
        <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-30">
          <div className="px-3 sm:px-4 lg:px-8 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              {/* Mobile hamburger menu toggle */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors lg:hidden flex-shrink-0"
                title="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              {/* Desktop collapse toggle */}
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors hidden lg:block flex-shrink-0"
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
              <h1 className="text-sm font-semibold text-white capitalize truncate max-w-[130px] xs:max-w-[180px] sm:max-w-none">
                {viewingGymDetails ? `${selectedGym?.name || 'Gym'} - Details` : selectedTab === 'overview' ? 'Dashboard Overview' : selectedTab === 'active-users' ? 'Active Users & IP Location' : selectedTab}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              <button
                onClick={toggleWhatsApp}
                disabled={togglingWhatsApp}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${whatsappEnabled
                  ? 'bg-green-900/40 hover:bg-green-900/60 text-green-400 border border-green-700/50'
                  : 'bg-red-900/40 hover:bg-red-900/60 text-red-400 border border-red-700/50'
                  } ${togglingWhatsApp ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Toggle WhatsApp messaging globally"
              >
                {togglingWhatsApp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageSquare className="h-3.5 w-3.5" />}
                <span className="hidden md:inline">WhatsApp {whatsappEnabled ? 'ON' : 'OFF'}</span>
                <span className={`h-2 w-2 rounded-full ${whatsappEnabled ? 'bg-green-400' : 'bg-red-400'} flex-shrink-0`} />
              </button>

              <button
                onClick={toggleEmail}
                disabled={togglingEmail}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${emailEnabled
                  ? 'bg-green-900/40 hover:bg-green-900/60 text-green-400 border border-green-700/50'
                  : 'bg-red-900/40 hover:bg-red-900/60 text-red-400 border border-red-700/50'
                  } ${togglingEmail ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Toggle Email notification service globally"
              >
                {togglingEmail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                <span className="hidden md:inline">Email {emailEnabled ? 'ON' : 'OFF'}</span>
                <span className={`h-2 w-2 rounded-full ${emailEnabled ? 'bg-green-400' : 'bg-red-400'} flex-shrink-0`} />
              </button>

              <button
                onClick={() => fetchAllData(true)}
                disabled={refreshing}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs font-medium transition-colors"
                title="Refresh"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </nav>

        {/* Search / Filter Bar */}
        {selectedTab !== 'overview' && !viewingGymDetails && selectedTab !== 'irregular-members' && selectedTab !== 'plan-upgrades' && selectedTab !== 'whatsapp-chat' && selectedTab !== 'whatsapp' && selectedTab !== 'whatsapp-clients' && selectedTab !== 'active-users' && (
          <div className="bg-gray-900/60 border-b border-gray-800 px-3 sm:px-4 lg:px-8 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={`Search ${selectedTab}…`}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
              />
            </div>
            {selectedTab === 'gyms' && (
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-gray-800 border border-gray-700 text-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-auto"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="halted">Halted</option>
                <option value="cancelled">Cancelled</option>
                <option value="created">Created</option>
              </select>
            )}
            {selectedTab === 'users' && (
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="bg-gray-800 border border-gray-700 text-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-auto"
              >
                <option value="all">All Roles</option>
                <option value="gym_owner">Gym Owners</option>
                <option value="gym_staff">Staff</option>
              </select>
            )}
          </div>
        )}

        {/* Main content */}
        <main className="px-3 sm:px-4 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
          {tabLoading && selectedTab !== 'overview' && (
            <div className="flex items-center gap-2 text-xs text-purple-300 bg-purple-900/20 border border-purple-700/40 rounded-lg px-3 py-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Loading {selectedTab} records...</span>
            </div>
          )}
          {/* OVERVIEW */}
          {selectedTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
                <StatCard icon={Building2} label="Total Gyms" value={stats.total_gyms || 0}
                  sub={`${stats.active_gyms || 0} active`} color="purple"
                  onClick={() => setSelectedTab('gyms')} />
                <StatCard icon={Users} label="Total Users" value={stats.total_users || 0}
                  sub={`${stats.gym_owners || 0} owners · ${stats.gym_staff || 0} staff`} color="blue"
                  onClick={() => setSelectedTab('users')} />
                <StatCard icon={User} label="Members" value={stats.total_members_across_gyms || 0}
                  sub={`${stats.total_active_members || 0} active`} color="green"
                  onClick={() => setSelectedTab('members')} />
                <StatCard icon={Shield} label="Staff" value={stats.total_staff_across_gyms || 0}
                  sub={`${stats.active_staff || 0} active`} color="orange"
                  onClick={() => setSelectedTab('staff')} />
                <StatCard icon={Award} label="Plans" value={stats.total_plans ?? plans.length}
                  sub={`${stats.active_plans ?? plans.filter((p) => p.is_active).length} active`} color="yellow"
                  onClick={() => setSelectedTab('plans')} />
                <StatCard icon={CreditCard} label="Memberships" value={stats.total_memberships ?? memberships.length}
                  sub={`${stats.active_memberships ?? memberships.filter((m) => m.status === 'active').length} active`} color="pink"
                  onClick={() => setSelectedTab('memberships')} />
                <StatCard icon={DollarSign} label="Payments" value={stats.total_payments ?? payments.length}
                  sub={`Total: ${formatCurrency(stats.total_revenue ?? payments.reduce((acc, p) => acc + (p.amount || 0), 0))}`} color="green"
                  onClick={() => setSelectedTab('payments')} />
                <StatCard icon={Target} label="Leads" value={stats.total_leads ?? leads.length}
                  sub={`${stats.new_leads ?? leads.filter((l) => l.status === 'new').length} new`} color="orange"
                  onClick={() => setSelectedTab('leads')} />
                <StatCard icon={Wallet} label="Expenses" value={stats.total_expenses ?? expenses.length}
                  sub={`Total: ${formatCurrency(stats.total_expenses_amount ?? expenses.reduce((acc, e) => acc + (e.amount || 0), 0))}`} color="red"
                  onClick={() => setSelectedTab('expenses')} />
                <StatCard icon={UserCheck} label="Verified Owners" value={stats.verified_owners || 0}
                  sub={`of ${stats.gym_owners || 0} owners`} color="blue" />
                <StatCard icon={Activity} label="Active Users (30d)" value={stats.active_users_last_30_days || 0}
                  sub="logged in recently" color="purple" />
                <StatCard icon={TrendingUp} label="Monthly Revenue" value={formatCurrency(stats.monthly_revenue || 0)}
                  sub="from all payments" color="green" />
              </div>

              {/* REVENUE & SOFTWARE SUBSCRIPTION ANALYTICS GRAPH */}
              <AdminRevenueGraph />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-white flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-purple-400" /> Recent Gyms
                    </h3>
                    <button onClick={() => setSelectedTab('gyms')} className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1">
                      View all <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(stats.recent_gyms || gyms).slice(0, 6).map((g) => (
                      <div
                        key={g.id}
                        onClick={() => { setSelectedTab('gyms'); fetchGymDetails(g.id, g.name); }}
                        className="flex items-center justify-between p-2.5 bg-gray-800/60 rounded-xl hover:bg-gray-800 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                            {g.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm text-white font-medium">{g.name}</p>
                            <p className="text-xs text-gray-500">{g.owner_name}</p>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusBadge(g.saas_status || g.subscription_status)}`}>
                          {g.saas_status || g.subscription_status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-white flex items-center gap-2">
                      <Users className="h-4 w-4 text-blue-400" /> Recent Signups
                    </h3>
                    <button onClick={() => setSelectedTab('users')} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
                      View all <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(stats.recent_signups || users).slice(0, 6).map((u) => (
                      <div key={u.id} className="flex items-center justify-between p-2.5 bg-gray-800/60 rounded-xl">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                            {u.full_name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm text-white font-medium">{u.full_name}</p>
                            <p className="text-xs text-gray-500">{u.gym_name || 'No gym'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {u.last_login && <span className="text-xs text-gray-500">{formatDate(u.last_login)}</span>}
                          <span className={`text-xs px-2 py-0.5 rounded-full ${u.is_verified ? 'bg-emerald-900/60 text-emerald-300' : 'bg-amber-900/60 text-amber-300'}`}>
                            {u.is_verified ? 'Verified' : 'Pending'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {stats.payment_method_stats && stats.payment_method_stats.length > 0 && (
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
                    <CreditCard className="h-4 w-4 text-green-400" /> Payment Methods
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {stats.payment_method_stats.map((pm, idx) => (
                      <div key={idx} className="bg-gray-800/60 rounded-xl p-3 text-center">
                        <p className="text-xs text-gray-400 capitalize">{pm.method}</p>
                        <p className="text-lg font-bold text-white">{pm.count}</p>
                        <p className="text-xs text-emerald-400">{formatCurrency(pm.total)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {stats.recent_logins && stats.recent_logins.length > 0 && (
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-white flex items-center gap-2">
                      <Clock className="h-4 w-4 text-yellow-400" /> Recent Logins
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {stats.recent_logins.slice(0, 10).map((login) => (
                      <div key={login.id} className="flex items-center justify-between p-2.5 bg-gray-800/60 rounded-xl">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-yellow-600 to-orange-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                            {login.full_name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm text-white font-medium">{login.full_name}</p>
                            <p className="text-xs text-gray-500">{login.email}</p>
                            {login.gym_name && <p className="text-xs text-gray-600">{login.gym_name}</p>}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-400">{formatDateTime(login.last_login)}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${roleBadge(login.role)}`}>
                            {login.role?.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ACTIVE USERS & IP LOCATION TRACKER */}
          {selectedTab === 'active-users' && <ActiveUsersTracker />}

          {/* GYMS TABLE / DETAILS */}
          {selectedTab === 'gyms' && !viewingGymDetails && (
            <GymList
              gyms={filteredGyms}
              onGymClick={(id, name) => fetchGymDetails(id, name)}
              onEdit={(gym) => openEdit('gym', gym)}
              onDelete={(id, name) => openDelete('gym', id, name, `admin/gyms/${id}`)}
              onManageSubscription={(gym) => setSoftwarePlanGym(gym)}
              onManageSoftwarePlan={(gym) => setSoftwarePlanGym(gym)}
              onBulkDelete={(ids) => {
                if (window.confirm(`Are you sure you want to delete ${ids.length} selected gyms?`)) {
                  Promise.all(ids.map((id) => api.delete(`/admin/gyms/${id}`)))
                    .then(() => {
                      toast.success(`${ids.length} gyms deleted successfully!`);
                      fetchAllData();
                    })
                    .catch((err) => {
                      console.error('Bulk delete error:', err);
                      toast.error('Failed to delete some gyms');
                    });
                }
              }}
            />
          )}

          {selectedTab === 'gyms' && viewingGymDetails && selectedGym && (
            <GymDetails
              gymId={selectedGymId}
              gym={selectedGym}
              loading={loadingGymDetails}
              onBack={handleBackToGyms}
              onEdit={(gym) => openEdit('gym', gym)}
              onDelete={(id, name) => openDelete('gym', id, name, `admin/gyms/${id}`)}
              onMemberEdit={(member) => openEdit('member', member)}
              onMemberDelete={(member) => openDelete('member', member.id, member.full_name, `admin/members/${member.id}`)}
              onMemberBulkDelete={handleMemberBulkDelete}
              onLeadEdit={(lead) => openEdit('lead', lead)}
              onLeadDelete={(lead) => openDelete('lead', lead.id, lead.full_name, `admin/leads/${lead.id}`)}
              onLeadBulkDelete={handleLeadBulkDelete}
              onStaffEdit={(staff) => openEdit('staff', staff)}
              onStaffDelete={(staff) => openDelete('staff', staff.id, staff.name || staff.user?.full_name, `admin/staff/${staff.id}`)}
              onPlanEdit={(plan) => openEdit('plan', plan)}
              onPlanDelete={(plan) => openDelete('plan', plan.id, plan.name, `admin/plans/${plan.id}`)}
              onSoftwarePlanEdit={(gym) => setSoftwarePlanGym(gym)}
            />
          )}

          {/* USERS */}
          {selectedTab === 'users' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800">
                <p className="text-sm font-medium text-gray-300">{filteredUsers.length} users</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[850px] w-full text-sm">
                  <TableHeader cols={['ID', 'User', 'Username', 'Email', 'Phone', 'Role', 'Gym', 'Last Login', 'Verified', 'Active', 'Joined', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{u.id}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                              {u.full_name?.charAt(0)}
                            </div>
                            <span className="text-sm text-white font-medium">{u.full_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400 font-mono">@{u.username}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{u.email}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{u.phone || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${roleBadge(u.role)}`}>
                            {u.role?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{u.gym_name || '—'}</td>
                        <td className="px-4 py-3">
                          {u.last_login ? (
                            <div>
                              <p className="text-xs text-gray-400">{formatDateTime(u.last_login)}</p>
                              {u.days_since_login !== null && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {u.days_since_login === 0 ? 'Today' : `${u.days_since_login} days ago`}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-500">Never</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {u.is_verified ? <CheckCircle className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-red-400" />}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${u.is_active ? 'bg-emerald-900/60 text-emerald-300' : 'bg-red-900/60 text-red-300'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDate(u.created_at)}</td>
                        <td className="px-4 py-3">
                          <ActionBtns onEdit={() => openEdit('user', u)} onDelete={() => openDelete('user', u.id, u.full_name, `admin/users/${u.id}`)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredUsers.length === 0 && <EmptyRow text="No users found" />}
              </div>
            </div>
          )}

          {/* MEMBERS */}
          {selectedTab === 'members' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
                <p className="text-sm font-medium text-gray-300">
                  {membersTotal > 0 ? (
                    <>
                      Showing <span className="text-white font-semibold">{members.length > 0 ? ((memberPage - 1) * 50) + 1 : 0}</span> - <span className="text-white font-semibold">{Math.min(memberPage * 50, membersTotal)}</span> of <span className="text-white font-semibold">{membersTotal.toLocaleString()}</span> members
                    </>
                  ) : (
                    <span>0 members</span>
                  )}
                </p>
                {loadingMembers && (
                  <div className="flex items-center gap-2 text-xs text-purple-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Loading...</span>
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[950px] w-full text-sm">
                  <TableHeader cols={['ID', 'Member', 'Email', 'Phone', 'Gender', 'DOB', 'Gym', 'Current Plan', 'Total Paid', 'Status', 'Joined', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {members.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{m.id}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-600 to-teal-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                              {m.full_name?.charAt(0)}
                            </div>
                            <span className="text-sm text-white font-medium">{m.full_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{m.email || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{m.phone}</td>
                        <td className="px-4 py-3 text-sm text-gray-400 capitalize">{m.gender || '—'}</td>
                        <td className="px-4 py-3 text-xs text-gray-400">{formatDate(m.date_of_birth)}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{m.gym_name || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-300">{m.current_plan || '—'}</td>
                        <td className="px-4 py-3 text-sm text-emerald-400">{formatCurrency(m.total_paid || 0)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${m.is_active ? 'bg-emerald-900/60 text-emerald-300' : 'bg-red-900/60 text-red-300'}`}>
                            {m.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDate(m.joined_date)}</td>
                        <td className="px-4 py-3">
                          <ActionBtns onEdit={() => openEdit('member', m)} onDelete={() => openDelete('member', m.id, m.full_name, `admin/members/${m.id}`)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {members.length === 0 && <EmptyRow text="No members found" />}
              </div>

              {/* Pagination */}
              {memberTotalPages > 1 && (
                <div className="px-5 py-4 border-t border-gray-800 flex flex-wrap items-center justify-between gap-3 bg-gray-900/50">
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span>
                      Showing <span className="text-white font-medium">{members.length > 0 ? ((memberPage - 1) * 50) + 1 : 0}</span>
                      {' - '}
                      <span className="text-white font-medium">
                        {Math.min(memberPage * 50, membersTotal)}
                      </span>
                      {' of '}
                      <span className="text-white font-medium">{membersTotal.toLocaleString()}</span> members
                    </span>
                    <span className="text-gray-600">|</span>
                    <span>Page {memberPage} of {memberTotalPages}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleMemberPageChange(memberPage - 1)}
                      disabled={memberPage === 1 || loadingMembers}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-800"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>

                    {/* Page numbers */}
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, memberTotalPages) }, (_, i) => {
                        let pageNum;
                        if (memberTotalPages <= 5) {
                          pageNum = i + 1;
                        } else if (memberPage <= 3) {
                          pageNum = i + 1;
                        } else if (memberPage >= memberTotalPages - 2) {
                          pageNum = memberTotalPages - 4 + i;
                        } else {
                          pageNum = memberPage - 2 + i;
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => handleMemberPageChange(pageNum)}
                            disabled={loadingMembers}
                            className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${memberPage === pageNum
                              ? 'bg-purple-600 text-white font-semibold'
                              : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                              }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      {memberTotalPages > 5 && memberPage < memberTotalPages - 2 && (
                        <>
                          <span className="text-gray-500 text-xs px-1">...</span>
                          <button
                            onClick={() => handleMemberPageChange(memberTotalPages)}
                            disabled={loadingMembers}
                            className="w-8 h-8 rounded-lg text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                          >
                            {memberTotalPages}
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => handleMemberPageChange(memberPage + 1)}
                      disabled={memberPage === memberTotalPages || loadingMembers}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-800"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STAFF */}
          {selectedTab === 'staff' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800">
                <p className="text-sm font-medium text-gray-300">{filteredStaff.length} staff members</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[900px] w-full text-sm">
                  <TableHeader cols={['ID', 'Staff', 'Position', 'Email', 'Phone', 'Gym', 'Last Login', 'Hire Date', 'Salary', 'Status', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {filteredStaff.map((s) => (
                      <tr key={s.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{s.id}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-600 to-red-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                              {s.user?.full_name?.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm text-white font-medium">{s.user?.full_name}</p>
                              <p className="text-xs text-gray-500 font-mono">@{s.user?.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-300">{s.position}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{s.user?.email}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{s.user?.phone || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{s.gym_name}</td>
                        <td className="px-4 py-3 text-xs text-gray-400">{s.user?.last_login ? formatDate(s.user.last_login) : 'Never'}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDate(s.hire_date)}</td>
                        <td className="px-4 py-3 text-sm text-emerald-400 font-medium">{s.salary ? formatCurrency(s.salary) : '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${s.is_active ? 'bg-emerald-900/60 text-emerald-300' : 'bg-red-900/60 text-red-300'}`}>
                            {s.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <ActionBtns onEdit={() => openEdit('staff', s)} onDelete={() => openDelete('staff', s.id, s.user?.full_name, `admin/staff/${s.id}`)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredStaff.length === 0 && <EmptyRow text="No staff found" />}
              </div>
            </div>
          )}

          {/* PLANS */}
          {selectedTab === 'plans' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800">
                <p className="text-sm font-medium text-gray-300">{filteredPlans.length} plans</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[900px] w-full text-sm">
                  <TableHeader cols={['ID', 'Plan Name', 'Gym', 'Type', 'Duration', 'Price', 'Disc. Price', 'Active Mbrs', 'Total Revenue', 'Status', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {filteredPlans.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{p.id}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-600 to-orange-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                              <Award className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm text-white font-medium">{p.name}</p>
                              <p className="text-xs text-gray-500 truncate max-w-[150px]">{p.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{p.gym_name}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 text-xs rounded-full bg-indigo-900/60 text-indigo-300 capitalize">{p.plan_type}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-300">{p.duration_days} days</td>
                        <td className="px-4 py-3 text-sm text-white font-medium">{formatCurrency(p.price)}</td>
                        <td className="px-4 py-3 text-sm text-emerald-400">{p.discounted_price ? formatCurrency(p.discounted_price) : '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-300">{p.active_memberships}</td>
                        <td className="px-4 py-3 text-sm text-emerald-400">{formatCurrency(p.total_revenue || 0)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${p.is_active ? 'bg-emerald-900/60 text-emerald-300' : 'bg-red-900/60 text-red-300'}`}>
                            {p.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <ActionBtns onEdit={() => openEdit('plan', p)} onDelete={() => openDelete('plan', p.id, p.name, `admin/plans/${p.id}`)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredPlans.length === 0 && <EmptyRow text="No plans found" />}
              </div>
            </div>
          )}

          {/* MEMBERSHIPS */}
          {selectedTab === 'memberships' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800">
                <p className="text-sm font-medium text-gray-300">{filteredMemberships.length} memberships</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[950px] w-full text-sm">
                  <TableHeader cols={['ID', 'Member', 'Plan', 'Gym', 'Start', 'End', 'Days Left', 'Status', 'Payment', 'Amount Paid', 'Balance', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {filteredMemberships.map((ms) => (
                      <tr key={ms.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{ms.id}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-white font-medium">{ms.member?.full_name}</p>
                          <p className="text-xs text-gray-500">{ms.member?.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-white">{ms.plan?.name}</p>
                          <p className="text-xs text-gray-500 capitalize">{ms.plan?.plan_type}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{ms.gym_name}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDate(ms.start_date)}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDate(ms.end_date)}</td>
                        <td className="px-4 py-3">
                          {ms.days_remaining !== null && (
                            <span className={`text-xs font-medium ${ms.days_remaining < 0 ? 'text-red-400' : ms.days_remaining < 7 ? 'text-yellow-400' : 'text-green-400'}`}>
                              {ms.days_remaining < 0 ? 'Expired' : `${ms.days_remaining} days`}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${statusBadge(ms.status)}`}>{ms.status}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${statusBadge(ms.payment_status)}`}>{ms.payment_status}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-emerald-400 font-medium">{formatCurrency(ms.amount_paid)}</td>
                        <td className="px-4 py-3 text-sm text-yellow-400 font-medium">{formatCurrency(ms.balance_due || 0)}</td>
                        <td className="px-4 py-3">
                          <ActionBtns
                            onEdit={() => openEdit('membership', ms)}
                            onDelete={() => openDelete('membership', ms.id, `${ms.member?.full_name} – ${ms.plan?.name}`, `admin/memberships/${ms.id}`)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredMemberships.length === 0 && <EmptyRow text="No memberships found" />}
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {selectedTab === 'payments' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
                <p className="text-sm font-medium text-gray-300">
                  {paymentsTotal > 0 ? (
                    <>
                      Showing <span className="text-white font-semibold">{payments.length > 0 ? ((paymentPage - 1) * 50) + 1 : 0}</span> - <span className="text-white font-semibold">{Math.min(paymentPage * 50, paymentsTotal)}</span> of <span className="text-white font-semibold">{paymentsTotal.toLocaleString()}</span> payments
                    </>
                  ) : (
                    <span>0 payments</span>
                  )}
                </p>
                <div className="flex items-center gap-4">
                  {loadingPayments && (
                    <div className="flex items-center gap-2 text-xs text-purple-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Loading...</span>
                    </div>
                  )}
                  <p className="text-sm font-semibold text-emerald-400">
                    Total: {formatCurrency(paymentsTotalAmount)}
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[800px] w-full text-sm">
                  <TableHeader cols={['ID', 'Txn ID', 'Member', 'Gym', 'Amount', 'Method', 'Date', 'Status', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{p.id}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 font-mono">{p.transaction_id || '—'}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-white font-medium">{p.member?.full_name}</p>
                          <p className="text-xs text-gray-500">{p.member?.phone}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{p.gym_name}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-emerald-400">{formatCurrency(p.amount)}</td>
                        <td className="px-4 py-3 text-sm text-gray-400 capitalize">{p.payment_method}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDateTime(p.payment_date)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${statusBadge(p.status)}`}>{p.status}</span>
                        </td>
                        <td className="px-4 py-3">
                          <ActionBtns
                            onEdit={() => openEdit('payment', p)}
                            onDelete={() => openDelete('payment', p.id, `${p.member?.full_name} – ${formatCurrency(p.amount)}`, `admin/payments/${p.id}`)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {payments.length === 0 && <EmptyRow text="No payments found" />}
              </div>

              {/* Pagination */}
              {paymentTotalPages > 1 && (
                <div className="px-5 py-4 border-t border-gray-800 flex flex-wrap items-center justify-between gap-3 bg-gray-900/50">
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span>
                      Showing <span className="text-white font-medium">{payments.length > 0 ? ((paymentPage - 1) * 50) + 1 : 0}</span>
                      {' - '}
                      <span className="text-white font-medium">
                        {Math.min(paymentPage * 50, paymentsTotal)}
                      </span>
                      {' of '}
                      <span className="text-white font-medium">{paymentsTotal.toLocaleString()}</span> payments
                    </span>
                    <span className="text-gray-600">|</span>
                    <span>Page {paymentPage} of {paymentTotalPages}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePaymentPageChange(paymentPage - 1)}
                      disabled={paymentPage === 1 || loadingPayments}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-800"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>

                    {/* Page numbers */}
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, paymentTotalPages) }, (_, i) => {
                        let pageNum;
                        if (paymentTotalPages <= 5) {
                          pageNum = i + 1;
                        } else if (paymentPage <= 3) {
                          pageNum = i + 1;
                        } else if (paymentPage >= paymentTotalPages - 2) {
                          pageNum = paymentTotalPages - 4 + i;
                        } else {
                          pageNum = paymentPage - 2 + i;
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => handlePaymentPageChange(pageNum)}
                            disabled={loadingPayments}
                            className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${paymentPage === pageNum
                              ? 'bg-purple-600 text-white font-semibold'
                              : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                              }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      {paymentTotalPages > 5 && paymentPage < paymentTotalPages - 2 && (
                        <>
                          <span className="text-gray-500 text-xs px-1">...</span>
                          <button
                            onClick={() => handlePaymentPageChange(paymentTotalPages)}
                            disabled={loadingPayments}
                            className="w-8 h-8 rounded-lg text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                          >
                            {paymentTotalPages}
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => handlePaymentPageChange(paymentPage + 1)}
                      disabled={paymentPage === paymentTotalPages || loadingPayments}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-800"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LEADS */}
          {selectedTab === 'leads' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800">
                <p className="text-sm font-medium text-gray-300">{filteredLeads.length} leads</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[850px] w-full text-sm">
                  <TableHeader cols={['ID', 'Name', 'Phone', 'Email', 'Source', 'Status', 'Interest', 'Gym', 'Created', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {filteredLeads.map((l) => (
                      <tr key={l.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{l.id}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-600 to-orange-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                              {l.full_name?.charAt(0)}
                            </div>
                            <span className="text-sm text-white font-medium">{l.full_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{l.phone}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{l.email || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-400 capitalize">{l.source?.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${statusBadge(l.status)}`}>{l.status}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{l.interest || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{l.gym_name}</td>
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDate(l.created_at)}</td>
                        <td className="px-4 py-3">
                          <ActionBtns onEdit={() => openEdit('lead', l)} onDelete={() => openDelete('lead', l.id, l.full_name, `admin/leads/${l.id}`)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredLeads.length === 0 && <EmptyRow text="No leads found" />}
              </div>
            </div>
          )}

          {/* EXPENSES */}
          {selectedTab === 'expenses' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
                <p className="text-sm font-medium text-gray-300">{filteredExpenses.length} expenses</p>
                <p className="text-sm font-semibold text-red-400">
                  Total: {formatCurrency(filteredExpenses.reduce((acc, e) => acc + (e.amount || 0), 0))}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[850px] w-full text-sm">
                  <TableHeader cols={['ID', 'Title', 'Amount', 'Category', 'Vendor', 'Gym', 'Date', 'Created By', 'Actions']} />
                  <tbody className="divide-y divide-gray-800">
                    {filteredExpenses.map((e) => (
                      <tr key={e.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{e.id}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-white font-medium">{e.title}</p>
                          <p className="text-xs text-gray-500 truncate max-w-[150px]">{e.description}</p>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-red-400">{formatCurrency(e.amount)}</td>
                        <td className="px-4 py-3 text-sm text-gray-400 capitalize">{e.category}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{e.vendor_name || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{e.gym_name}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDate(e.expense_date)}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{e.created_by_name || '—'}</td>
                        <td className="px-4 py-3">
                          <ActionBtns onEdit={() => openEdit('expense', e)} onDelete={() => openDelete('expense', e.id, e.title, `admin/expenses/${e.id}`)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredExpenses.length === 0 && <EmptyRow text="No expenses found" />}
              </div>
            </div>
          )}

          {/* ATTENDANCE */}
          {selectedTab === 'attendance' && (
            <AttendanceList
              gymId={viewingGymDetails ? selectedGymId : null}
              onBulkDelete={(ids) => {
                console.log(`Deleted ${ids.length} attendance records`);
              }}
            />
          )}

          {/* IRREGULAR MEMBERS */}
          {selectedTab === 'irregular-members' && <IrregularMembers />}

          {/* UPGRADED MEMBERS */}
          {selectedTab === 'plan-upgrades' && (
            <MembershipUpgradesReport variant="admin" gyms={gyms} />
          )}

          {/* WHATSAPP CHAT / LIVE REPLIES */}
          {selectedTab === 'whatsapp-chat' && (
            <WhatsAppChatScreen />
          )}

          {/* WHATSAPP LOGS */}
          {selectedTab === 'whatsapp' && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
              <WhatsAppLogs />
            </div>
          )}

          {/* CLIENT WABA ACCOUNTS (TECH PROVIDER) */}
          {selectedTab === 'whatsapp-clients' && (
            <WhatsAppAccountsManager onSelectGym={fetchGymDetails} />
          )}

          {/* GYM PAGE ALERTS / TARGETED NOTICES */}
          {selectedTab === 'page-notices' && (
            <GymPageNotices gyms={gyms} />
          )}
        </main>
      </div>

      {/* ── EDIT MODALS ── */}
      {editModal?.type === 'gym' && (
        <EditGymModal gym={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/gyms/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'user' && (
        <EditUserModal user={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/users/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'member' && (
        <EditMemberModal member={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/members/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'staff' && (
        <EditStaffModal staff={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/staff/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'plan' && (
        <EditPlanModal plan={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/plans/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'membership' && (
        <EditMembershipModal membership={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/memberships/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'payment' && (
        <EditPaymentModal payment={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/payments/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'lead' && (
        <EditLeadModal lead={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/leads/${editModal.data.id}`, form)} />
      )}
      {editModal?.type === 'expense' && (
        <EditExpenseModal expense={editModal.data} onClose={closeEdit} onSave={(form) => handleUpdate(`admin/expenses/${editModal.data.id}`, form)} />
      )}

      {/* ── DELETE CONFIRM ── */}
      {deleteTarget && (
        <DeleteConfirmModal target={deleteTarget} onClose={closeDelete} onConfirm={handleDelete} />
      )}

      {/* ── SUBSCRIPTION MANAGER ── */}
      {subscriptionGym && (
        <SubscriptionManager
          gymId={subscriptionGym.id}
          gymName={subscriptionGym.name}
          onClose={() => setSubscriptionGym(null)}
          onChanged={() => {
            // Refresh the gyms list so SaaS Plan/Status columns update
            fetchAllData(false);
          }}
        />
      )}

      {/* ── SOFTWARE PLAN MODAL ── */}
      {softwarePlanGym && (
        <SoftwarePlanModal
          gym={softwarePlanGym}
          onClose={() => setSoftwarePlanGym(null)}
          onSaved={() => {
            fetchAllData(false);
            if (viewingGymDetails && selectedGymId) {
              fetchGymDetails(selectedGymId, selectedGym?.name);
            }
          }}
        />
      )}
    </div>
  );
};

export default AdminDashboard;