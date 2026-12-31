// src/pages/Leads.jsx - Updated with date field in form

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Plus, Search, Phone, Mail, User, Calendar,
  MoreVertical, Edit2, Trash2, X, ChevronDown, ChevronLeft, ChevronRight, RefreshCw,
  UserCheck, Clock, AlertCircle, Star, Zap,
  MessageCircle, Instagram, Facebook, Globe, Users, Share2, Copy, LinkIcon, Download, CheckCircle as CheckCircleIcon,
  Flame, Sun, Snowflake, MessageSquare, History, ArrowLeft, Target, DollarSign, Building, Tag, UserPlus, TrendingUp, Award,
  Shield, Filter, Calendar as CalendarIcon, FileSpreadsheet, Loader2
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import MemberModal from '../components/MemberModal';
import LeadProfileModal from '../components/LeadProfileModal';
import LeadBulkImportModal from '../components/LeadBulkImportModal';
import { usePermissions } from '../hooks/usePermissions';
import { useCache } from '../context/CacheContext';
import { parseUtcDate, formatDate as formatUtcDate, formatDateTime as formatUtcDateTime, toDatetimeLocal } from '../utils/dateUtils';

// Try to import QRCode, but don't fail if not available
let QRCode;
try {
  QRCode = require('qrcode.react').QRCode;
} catch (e) {
  console.warn('qrcode.react not installed');
}

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  new: { label: 'New', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  contacted: { label: 'Contacted', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  interested: { label: 'Interested', color: 'bg-green-100 text-green-700 border-green-200' },
  not_interested: { label: 'Not Interested', color: 'bg-red-100 text-red-700 border-red-200' },
  converted: { label: 'Converted', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  lost: { label: 'Lost', color: 'bg-gray-100 text-gray-500 border-gray-200' },
};

const SOURCE_CONFIG = {
  walk_in: { label: 'Walk-in', icon: User },
  phone_call: { label: 'Phone', icon: Phone },
  whatsapp: { label: 'WhatsApp', icon: MessageCircle },
  instagram: { label: 'Instagram', icon: Instagram },
  facebook: { label: 'Facebook', icon: Facebook },
  google: { label: 'Google', icon: Globe },
  referral: { label: 'Referral', icon: Users },
  website: { label: 'Website', icon: Globe },
  public_form: { label: 'Public Form', icon: LinkIcon },
  other: { label: 'Other', icon: Star },
};

const LEAD_QUALITY_CONFIG = {
  hot: { label: 'Hot', color: 'bg-red-100 text-red-700', icon: Flame, priority: 1 },
  warm: { label: 'Warm', color: 'bg-orange-100 text-orange-700', icon: Sun, priority: 2 },
  cold: { label: 'Cold', color: 'bg-blue-100 text-blue-700', icon: Snowflake, priority: 3 },
};

const INTEREST_OPTIONS = [
  'Weight Loss', 'Muscle Gain', 'General Fitness', 'Yoga', 'Zumba',
  'CrossFit', 'HIIT', 'Cardio', 'Strength Training', 'Rehabilitation', 'Other',
];

const PLAN_OPTIONS = ['Monthly', 'Quarterly', 'Half Yearly', 'Yearly'];

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const EMPTY_FORM = {
  full_name: '', phone: '', email: '', age: '', gender: '',
  source: 'walk_in', interest: '', preferred_plan: '',
  budget: '', next_follow_up: '', notes: '', assigned_to: '',
  lead_quality: 'warm',
  created_date: '',  // ✅ ADD THIS
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (dt) => formatUtcDate(dt);

const formatDateTime = (dt) => formatUtcDateTime(dt);

const formatFollowUp = (dt) => {
  if (!dt) return null;
  const d = parseUtcDate(dt);
  if (!d || isNaN(d.getTime())) return null;
  const now = new Date();
  const targetDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayDiff = Math.round((targetDay - todayStart) / (1000 * 60 * 60 * 24));
  if (dayDiff < 0 || (dayDiff === 0 && d < now)) {
    return { label: 'Overdue', color: 'text-red-600' };
  }
  if (dayDiff === 0) return { label: 'Today', color: 'text-orange-600' };
  if (dayDiff === 1) return { label: 'Tomorrow', color: 'text-yellow-600' };
  return { label: formatDate(d), color: 'text-gray-500' };
};

// ── Lead Quality Badge ──────────────────────────────────────────────────────
const LeadQualityBadge = ({ quality, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const config = LEAD_QUALITY_CONFIG[quality] || LEAD_QUALITY_CONFIG.warm;
  const Icon = config.icon;

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (onChange) setIsOpen(prev => !prev);
        }}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.color} transition-all ${onChange ? 'cursor-pointer hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400' : ''
          }`}
      >
        <Icon className="h-3.5 w-3.5" />
        <span>{config.label}</span>
        {onChange && (
          <ChevronDown className={`h-3 w-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        )}
      </button>

      {onChange && isOpen && (
        <div
          className="absolute left-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-gray-100 z-50 py-1 min-w-[110px]"
          onClick={(e) => e.stopPropagation()}
        >
          {Object.entries(LEAD_QUALITY_CONFIG).map(([q, cfg]) => {
            const QIcon = cfg.icon;
            const isSelected = quality === q;
            return (
              <button
                key={q}
                type="button"
                onClick={() => {
                  onChange(q);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors text-left ${isSelected ? 'bg-gray-100 font-bold' : 'hover:bg-gray-50 text-gray-700'
                  }`}
              >
                <QIcon className="h-3 w-3" />
                <span className={cfg.color.split(' ')[1]}>{cfg.label}</span>
                {isSelected && <span className="ml-auto text-blue-600 font-bold">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Stat Card ────────────────────────────────────────────────────────────────

const StatCard = ({ label, value, icon: Icon, color }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center gap-4`}>
    <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${color}`}>
      <Icon className="h-6 w-6" />
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  </div>
);

// ── Share Lead Form Modal ──────────────────────────────────────────────────
const ShareLeadFormModal = ({ isOpen, onClose, shareableLink, gymSlug }) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareableLink);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy link');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b">
          <h2 className="text-xl font-bold text-gray-900">Share Lead Form</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-blue-50 rounded-xl p-4">
            <p className="text-sm text-blue-800 mb-2">📋 Share this link with potential customers</p>
            <p className="text-xs text-blue-600">They can fill the form and leads will be automatically added here</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Shareable Link</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={shareableLink}
                readOnly
                className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm bg-gray-50"
              />
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 flex items-center gap-2 transition-colors"
              >
                {copied ? <CheckCircleIcon className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          {QRCode && (
            <div className="text-center">
              <label className="block text-sm font-medium text-gray-700 mb-2">QR Code (Scan to open)</label>
              <div className="bg-white p-4 rounded-xl inline-block mx-auto border border-gray-200">
                <QRCode
                  id="qr-code-canvas"
                  value={shareableLink}
                  size={180}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <button
                onClick={() => {
                  const canvas = document.getElementById('qr-code-canvas');
                  if (canvas) {
                    const pngUrl = canvas.toDataURL('image/png');
                    const downloadLink = document.createElement('a');
                    downloadLink.href = pngUrl;
                    downloadLink.download = `lead-form-${gymSlug}.png`;
                    document.body.appendChild(downloadLink);
                    downloadLink.click();
                    document.body.removeChild(downloadLink);
                    toast.success('QR Code downloaded!');
                  }
                }}
                className="mt-3 text-sm text-blue-600 hover:text-blue-700 flex items-center justify-center gap-1 mx-auto"
              >
                <Download className="h-4 w-4" /> Download QR Code
              </button>
            </div>
          )}

          <div className="bg-yellow-50 rounded-xl p-3">
            <p className="text-xs text-yellow-700 text-center">
              💡 Share this link on WhatsApp, Instagram, Facebook, or your website
            </p>
          </div>

          <div className="border-t pt-4">
            <p className="text-xs text-gray-500 text-center">
              When customers submit the form, leads will appear here automatically
            </p>
          </div>
        </div>

        <div className="flex justify-end px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Convert Lead to Member Modal ──────────────────────────────────────────────
const ConvertToMemberModal = ({ lead, onClose, onConverted }) => {
  const [showMemberModal, setShowMemberModal] = useState(true);

  const prefillData = {
    full_name: lead?.full_name || '',
    email: lead?.email || '',
    phone: lead?.phone || '',
    gender: (lead?.gender || '').toLowerCase() || 'male',
    date_of_birth: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    medical_conditions: '',
    allergies: '',
    medications: '',
    id_proof_type: 'aadhar',
    id_proof_number: '',
    notes: lead?.notes || '',
    interest: lead?.interest || '',
    preferred_plan: lead?.preferred_plan || '',
    budget: lead?.budget || '',
    source: lead?.source || '',
    lead_quality: lead?.lead_quality || 'warm',
    age: lead?.age || '',
  };

  const createMemberFromLead = () => {
    return {
      id: null,
      full_name: prefillData.full_name,
      email: prefillData.email,
      phone: prefillData.phone,
      gender: prefillData.gender,
      date_of_birth: prefillData.date_of_birth || '',
      address: prefillData.address || '',
      emergency_contact_name: prefillData.emergency_contact_name || '',
      emergency_contact_phone: prefillData.emergency_contact_phone || '',
      medical_conditions: prefillData.medical_conditions || '',
      allergies: prefillData.allergies || '',
      medications: prefillData.medications || '',
      id_proof_type: prefillData.id_proof_type || 'aadhar',
      id_proof_number: prefillData.id_proof_number || '',
      raw: {
        ...prefillData,
        notes: prefillData.notes || '',
        interest: prefillData.interest || '',
        preferred_plan: prefillData.preferred_plan || '',
        budget: prefillData.budget || '',
        source: prefillData.source || '',
        lead_quality: prefillData.lead_quality || 'warm',
        age: prefillData.age || '',
      }
    };
  };

  const handleMemberSave = async (memberFormData) => {
    try {
      await api.put(`/gym/leads/${lead.id}`, { status: 'converted' });
      toast.success(`✅ Lead "${lead.full_name}" converted to member successfully!`);
      onConverted();
      onClose();
      return memberFormData;
    } catch (err) {
      console.error('Conversion error:', err);
      toast.error(err.response?.data?.detail || 'Failed to convert lead to member');
      throw err;
    }
  };

  return (
    <>
      {showMemberModal && (
        <MemberModal
          isOpen={showMemberModal}
          onClose={onClose}
          onSave={handleMemberSave}
          member={createMemberFromLead()}
          userRole="gym_owner"
          isFromLead={true}
        />
      )}
    </>
  );
};

// ── Lead Modal ──────────────────────────────────────────────────────────────
const LeadModal = ({ lead, onClose, onSave }) => {
  const [form, setForm] = useState(lead
    ? {
      ...lead,
      age: lead.age ?? '',
      budget: lead.budget ?? '',
      lead_quality: lead.lead_quality ?? 'warm',
      assigned_to: lead.assigned_to ?? '',
      created_date: lead.created_date || lead.created_at?.split('T')[0] || '',  // ✅ ADD THIS
      next_follow_up: lead.next_follow_up
        ? toDatetimeLocal(lead.next_follow_up)
        : '',
    }
    : { ...EMPTY_FORM }
  );
  const [saving, setSaving] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState(null);

  useEffect(() => {
    fetchStaffList();
  }, []);

  const fetchStaffList = async () => {
    try {
      setLoadingStaff(true);
      setStaffError(null);

      const response = await api.get('/gym/leads/staff-list');
      console.log('Staff list response:', response.data);

      if (response.data && Array.isArray(response.data)) {
        if (response.data.length === 0) {
          setStaffError('No staff members found. Please add staff members first.');
          setStaffList([]);
        } else {
          setStaffList(response.data);
        }
      } else {
        setStaffList([]);
        setStaffError('Invalid response format');
      }
    } catch (error) {
      console.error('Error fetching staff list:', error);
      if (error.response?.status !== 403) {
        setStaffError(error.response?.data?.detail || 'Failed to load staff list');
      } else {
        console.debug('Permission denied for staff list');
        setStaffError('You don\'t have permission to view staff list');
      }
      setStaffList([]);
    } finally {
      setLoadingStaff(false);
    }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.full_name.trim()) { toast.error('Name is required'); return; }
    if (!form.phone.trim()) { toast.error('Phone is required'); return; }
    if (!/^[+]?[\d\s\-]{7,15}$/.test(form.phone.trim())) { toast.error('Enter a valid phone number'); return; }

    setSaving(true);
    const payload = {
      ...form,
      age: form.age ? parseInt(form.age) : null,
      budget: form.budget ? parseFloat(form.budget) : null,
      next_follow_up: form.next_follow_up ? new Date(form.next_follow_up).toISOString() : null,
      assigned_to: form.assigned_to ? parseInt(form.assigned_to) : null,
      email: form.email || null,
      created_date: form.created_date || null,  // ✅ ADD THIS
    };

    try {
      if (lead) {
        await api.put(`/gym/leads/${lead.id}`, payload);
        toast.success('Lead updated!');
      } else {
        await api.post('/gym/leads', payload);
        toast.success('Lead added!');
      }
      onSave();
      onClose();
    } catch (err) {
      console.error('Save error:', err);
      if (err.response?.status === 403) {
        toast.error('You don\'t have permission to save leads');
      } else {
        toast.error(err.response?.data?.detail || 'Failed to save lead');
      }
    } finally {
      setSaving(false);
    }
  };

  const phoneKeyDown = (e) => {
    const allowed = new Set(['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);
    if (!e.ctrlKey && !e.metaKey && !allowed.has(e.key) && !/^[0-9+\- ]$/.test(e.key)) e.preventDefault();
  };

  const field = (label, key, type = 'text', opts = {}) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => set(key, e.target.value)}
        {...(type === 'tel' ? { maxLength: 15, onKeyDown: phoneKeyDown } : {})}
        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        {...opts}
      />
    </div>
  );

  const select = (label, key, options) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <select
        value={form[key]}
        onChange={e => set(key, e.target.value)}
        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
      >
        <option value="">— Select —</option>
        {options.map(o => (
          <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
            {typeof o === 'string' ? o : o.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 overflow-y-auto py-8">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">
            {lead ? 'Edit Lead' : 'Add New Lead'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto">
          {field('Full Name *', 'full_name', 'text', { placeholder: 'John Doe' })}
          {field('Phone *', 'phone', 'tel', { placeholder: '+91 98765 43210' })}
          {field('Email', 'email', 'email', { placeholder: 'john@example.com' })}
          {field('Age', 'age', 'number', { min: 10, max: 100, placeholder: '25' })}
          {select('Gender', 'gender', GENDER_OPTIONS)}

          {/* ✅ CREATED DATE FIELD - Allows back-dating */}
          {field('Lead Date', 'created_date', 'date', {
            max: new Date().toISOString().split('T')[0],
            title: 'Set the date when this lead was created. Can be back-dated.'
          })}

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Lead Quality</label>
            <select
              value={form.lead_quality}
              onChange={e => set('lead_quality', e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
            >
              <option value="hot">🔥 Hot - Ready to join, high priority</option>
              <option value="warm">☀️ Warm - Interested, needs follow-up</option>
              <option value="cold">❄️ Cold - Low interest, nurture slowly</option>
            </select>
          </div>

          {select('Lead Source', 'source', Object.entries(SOURCE_CONFIG).map(([v, c]) => ({ value: v, label: c.label })))}

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Assigned Staff (Who took this enquiry?)
            </label>
            <select
              value={form.assigned_to}
              onChange={e => set('assigned_to', e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
              disabled={loadingStaff}
            >
              <option value="">— Select Staff Member —</option>
              {staffList.map(staff => (
                <option key={staff.id || staff.user_id} value={staff.user_id}>
                  {staff.full_name} {staff.position ? `(${staff.position})` : ''}
                </option>
              ))}
            </select>
            {loadingStaff && (
              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-400"></div>
                Loading staff list...
              </p>
            )}
            {staffError && (
              <p className="text-xs text-red-500 mt-1">{staffError}</p>
            )}
            {!loadingStaff && staffList.length === 0 && !staffError && (
              <p className="text-xs text-yellow-500 mt-1">
                No staff members found. Please add staff members first in the Staff Management section.
              </p>
            )}
          </div>

          {select('Interest', 'interest', INTEREST_OPTIONS)}
          {select('Preferred Plan', 'preferred_plan', PLAN_OPTIONS)}
          {field('Budget (approx.)', 'budget', 'number', { min: 0, placeholder: '2000' })}
          {field('Next Follow-up', 'next_follow_up', 'datetime-local')}

          {lead && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
              <select
                value={form.status}
                onChange={e => set('status', e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
              >
                {Object.entries(STATUS_CONFIG).map(([v, c]) => (
                  <option key={v} value={v}>{c.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
              rows={3}
              placeholder="Any additional details, requirements, or comments..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold hover:shadow-lg hover:scale-[1.02] transition-all disabled:opacity-60"
          >
            {saving ? 'Saving...' : lead ? 'Update Lead' : 'Add Lead'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Lead Row Actions Menu ────────────────────────────────────────────────────

const ActionsMenu = ({ lead, onEdit, onDelete, onStatusChange, onConvert, onQualityChange, onViewProfile, onWhatsAppFollowup, canEdit, canDelete, canConvert }) => {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const quickStatuses = ['contacted', 'interested', 'not_interested'].filter(s => s !== lead.status);
  const quickQualities = ['hot', 'warm', 'cold'].filter(q => q !== lead.lead_quality);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-gray-100 z-10 py-1">
          <button
            onClick={() => { onViewProfile(); setOpen(false); }}
            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <User className="h-4 w-4" /> View Profile
          </button>
          {lead.phone && (
            <button
              onClick={() => { onWhatsAppFollowup(); setOpen(false); }}
              className="flex items-center gap-2 w-full px-4 py-2 text-sm text-green-700 hover:bg-green-50"
            >
              <MessageCircle className="h-4 w-4 text-green-600" /> WhatsApp Follow-up
            </button>
          )}
          {canEdit && (
            <button
              onClick={() => { onEdit(); setOpen(false); }}
              className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <Edit2 className="h-4 w-4" /> Edit Lead
            </button>
          )}

          <div className="border-t border-gray-100 my-1" />
          <p className="px-4 py-1 text-xs text-gray-400 font-semibold uppercase tracking-wide">Change Quality</p>
          {quickQualities.map(q => {
            const config = LEAD_QUALITY_CONFIG[q];
            const Icon = config.icon;
            return (
              <button
                key={q}
                onClick={() => { onQualityChange(q); setOpen(false); }}
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Icon className="h-4 w-4" />
                {config.label}
              </button>
            );
          })}

          <div className="border-t border-gray-100 my-1" />
          <p className="px-4 py-1 text-xs text-gray-400 font-semibold uppercase tracking-wide">Quick Status</p>
          {quickStatuses.map(s => (
            <button
              key={s}
              onClick={() => { onStatusChange(s); setOpen(false); }}
              className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <span className={`inline-block h-2 w-2 rounded-full ${STATUS_CONFIG[s]?.color.split(' ')[0]}`} />
              {STATUS_CONFIG[s]?.label}
            </button>
          ))}
          {lead.status !== 'converted' && canConvert && (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={() => { onConvert(); setOpen(false); }}
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-green-600 hover:bg-green-50"
              >
                <UserCheck className="h-4 w-4" /> Convert to Member
              </button>
            </>
          )}
          {canDelete && (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={() => { onDelete(); setOpen(false); }}
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

// ── Main Leads Component ──────────────────────────────────────────────────────

const Leads = () => {
  const { hasPermission, loading: permissionsLoading } = usePermissions();
  const { invalidateFollowupsCache } = useCache();
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState({ total: 0, new: 0, contacted: 0, interested: 0, converted: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [filterQuality, setFilterQuality] = useState('');
  const [filterStaff, setFilterStaff] = useState('');

  // ===== DATE RANGE FILTERS =====
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showDateFilter, setShowDateFilter] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [editLead, setEditLead] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [convertLead, setConvertLead] = useState(null);
  const [shareableLink, setShareableLink] = useState('');
  const [gymSlug, setGymSlug] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [staffStats, setStaffStats] = useState([]);

  // Bulk selection state
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [deletingBulk, setDeletingBulk] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Reset page to 1 when filters or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterSource, filterQuality, filterStaff, search, filterDateFrom, filterDateTo]);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(leads.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, leads.length);
  const paginatedLeads = leads.slice(startIndex, endIndex);

  // Permission checks
  const canViewLeads = hasPermission('view_leads');
  const canAddLead = hasPermission('add_lead');
  const canEditLead = hasPermission('edit_lead');
  const canDeleteLead = hasPermission('delete_lead');
  const canConvertLead = hasPermission('convert_lead');

  const fetchLeads = useCallback(async () => {
    if (!canViewLeads) return;
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);
      if (filterSource) params.append('source', filterSource);
      if (filterQuality) params.append('lead_quality', filterQuality);
      if (filterStaff) params.append('assigned_to', filterStaff);
      if (search) params.append('search', search);

      // ===== ADD DATE RANGE PARAMS =====
      if (filterDateFrom) params.append('date_from', filterDateFrom);
      if (filterDateTo) params.append('date_to', filterDateTo);

      const [leadsRes, statsRes] = await Promise.all([
        api.get(`/gym/leads?${params}`),
        api.get('/gym/leads/stats/summary'),
      ]);
      const fetchedLeads = leadsRes.data || [];
      setLeads(fetchedLeads);
      setSelectedLeads(prev => prev.filter(id => fetchedLeads.some(l => l.id === id)));
      setStats(statsRes.data || {});
    } catch (err) {
      console.error('Failed to load leads:', err);
      if (err.response?.status !== 403) {
        toast.error('Failed to load leads');
      }
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterSource, filterQuality, filterStaff, search, filterDateFrom, filterDateTo, canViewLeads]);

  const fetchStaffList = async () => {
    if (!canViewLeads) return;
    try {
      const response = await api.get('/gym/leads/staff-list');
      setStaffList(response.data || []);
    } catch (error) {
      console.error('Error fetching staff list:', error);
      if (error.response?.status !== 403) {
        toast.error('Failed to load staff list');
      }
    }
  };

  const fetchStaffStats = async () => {
    if (!canViewLeads) return;
    try {
      const response = await api.get('/gym/leads/stats/by-staff');
      setStaffStats(response.data || []);
    } catch (error) {
      console.error('Error fetching staff stats:', error);
      if (error.response?.status !== 403) {
        toast.error('Failed to load staff statistics');
      }
    }
  };

  useEffect(() => {
    fetchStaffList();
    fetchStaffStats();
  }, [canViewLeads]);

  useEffect(() => {
    if (!canViewLeads) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(fetchLeads, 300);
    return () => clearTimeout(t);
  }, [fetchLeads, canViewLeads]);

  // ===== Clear date range filter =====
  const clearDateFilter = () => {
    setFilterDateFrom('');
    setFilterDateTo('');
    setShowDateFilter(false);
  };

  const [initialLeadId, setInitialLeadId] = useState(null);
  const [selectedLeadForView, setSelectedLeadForView] = useState(null);
  const [showSingleLead, setShowSingleLead] = useState(false);
  const [loadingSingleLead, setLoadingSingleLead] = useState(false);

  useEffect(() => {
    if (initialLeadId) {
      setInitialLeadId(initialLeadId);
      setShowSingleLead(true);
      fetchSingleLead(initialLeadId);
    } else {
      setShowSingleLead(false);
      setInitialLeadId(null);
      setSelectedLeadForView(null);
    }
  }, [initialLeadId]);

  const fetchSingleLead = async (leadId) => {
    setLoadingSingleLead(true);
    try {
      const response = await api.get(`/gym/leads/${leadId}/detail`);
      setSelectedLeadForView(response.data);
    } catch (error) {
      console.error('Error fetching lead:', error);
      toast.error('Failed to load lead details');
      setShowSingleLead(false);
    } finally {
      setLoadingSingleLead(false);
    }
  };

  const handleBackToLeadList = () => {
    setShowSingleLead(false);
    setInitialLeadId(null);
    setSelectedLeadForView(null);
  };

  const fetchShareableLink = async () => {
    try {
      const response = await api.get('/gym/lead-form-link');
      const slug = response.data.gym_slug;
      const baseUrl = (typeof window !== 'undefined' && window.location?.origin)
        ? window.location.origin
        : '';
      const finalLink = slug && baseUrl
        ? `${baseUrl}/lead-capture/${slug}`
        : response.data.shareable_link;
      setShareableLink(finalLink);
      setGymSlug(slug);
      setShowShareModal(true);
      toast.success('Shareable link generated!');
    } catch (error) {
      console.error('Error fetching shareable link:', error);
      if (error.response?.status === 403) {
        toast.error('You don\'t have permission to generate shareable links');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to generate shareable link. Make sure you have a gym setup.');
      }
    }
  };

  const handleDelete = async (id) => {
    if (!canDeleteLead) {
      toast.error('You don\'t have permission to delete leads');
      return;
    }
    try {
      await api.delete(`/gym/leads/${id}`);
      toast.success('Lead deleted');
      setSelectedLeads(prev => prev.filter(leadId => leadId !== id));
      setDeleteConfirm(null);
      fetchLeads();
      fetchStaffStats();
    } catch (error) {
      console.error('Delete error:', error);
      if (error.response?.status === 403) {
        toast.error('You don\'t have permission to delete leads');
      } else {
        toast.error('Failed to delete lead');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (!canDeleteLead) {
      toast.error('You don\'t have permission to delete leads');
      return;
    }
    if (selectedLeads.length === 0) return;

    setDeletingBulk(true);
    try {
      await api.post('/gym/leads/bulk-delete', { lead_ids: selectedLeads });
      toast.success(`${selectedLeads.length} lead${selectedLeads.length > 1 ? 's' : ''} deleted successfully`);
      setSelectedLeads([]);
      setShowBulkDeleteConfirm(false);
      fetchLeads();
      fetchStaffStats();
    } catch (error) {
      console.error('Bulk delete error:', error);
      // Fallback: delete leads individually if bulk route fails
      try {
        await Promise.all(selectedLeads.map(id => api.delete(`/gym/leads/${id}`)));
        toast.success(`${selectedLeads.length} lead${selectedLeads.length > 1 ? 's' : ''} deleted successfully`);
        setSelectedLeads([]);
        setShowBulkDeleteConfirm(false);
        fetchLeads();
        fetchStaffStats();
      } catch (fallbackError) {
        console.error('Fallback delete error:', fallbackError);
        toast.error(error.response?.data?.detail || 'Failed to delete selected leads');
      }
    } finally {
      setDeletingBulk(false);
    }
  };

  const toggleSelectAll = () => {
    const pageIds = paginatedLeads.map(l => l.id);
    const allSelectedOnPage = pageIds.length > 0 && pageIds.every(id => selectedLeads.includes(id));
    if (allSelectedOnPage) {
      setSelectedLeads(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedLeads(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectLead = (id) => {
    setSelectedLeads(prev =>
      prev.includes(id) ? prev.filter(lId => lId !== id) : [...prev, id]
    );
  };

  const handleStatusChange = async (lead, newStatus) => {
    if (!canEditLead) {
      toast.error('You don\'t have permission to update leads');
      return;
    }
    try {
      await api.put(`/gym/leads/${lead.id}`, { status: newStatus });
      toast.success(`Marked as ${STATUS_CONFIG[newStatus]?.label}`);
      fetchLeads();
      fetchStaffStats();
    } catch (error) {
      console.error('Status update error:', error);
      if (error.response?.status === 403) {
        toast.error('You don\'t have permission to update leads');
      } else {
        toast.error('Failed to update status');
      }
    }
  };

  const handleQualityChange = async (lead, newQuality) => {
    if (!canEditLead) {
      toast.error('You don\'t have permission to update leads');
      return;
    }
    try {
      await api.put(`/gym/leads/${lead.id}`, { lead_quality: newQuality });
      toast.success(`Lead marked as ${LEAD_QUALITY_CONFIG[newQuality]?.label}`);
      fetchLeads();
    } catch (error) {
      console.error('Quality update error:', error);
      if (error.response?.status === 403) {
        toast.error('You don\'t have permission to update leads');
      } else {
        toast.error('Failed to update lead quality');
      }
    }
  };

  const handleConvert = (lead) => {
    if (!canConvertLead) {
      toast.error('You don\'t have permission to convert leads to members');
      return;
    }
    setConvertLead(lead);
  };

  const onConverted = () => {
    fetchLeads();
    fetchStaffStats();
  };

  const handleViewProfile = (lead) => {
    setSelectedLead(lead);
    setShowProfileModal(true);
  };

  const handleWhatsAppFollowup = async (lead) => {
    if (!lead?.phone) {
      toast.error('Lead has no phone number');
      return;
    }
    const toastId = toast.loading(`Sending WhatsApp follow-up to ${lead.full_name}...`);
    try {
      const res = await api.post(`/gym/leads/${lead.id}/whatsapp-followup`);
      toast.success(res.data.message || `WhatsApp follow-up sent to ${lead.full_name}!`, { id: toastId });
      fetchLeads();
    } catch (err) {
      console.error('WhatsApp follow-up error:', err);
      toast.error(err.response?.data?.detail || err.message || 'Failed to send WhatsApp follow-up', { id: toastId });
    }
  };

  const handleBulkWhatsAppFollowup = async (leadIds) => {
    if (!leadIds || leadIds.length === 0) return;
    if (!window.confirm(`Send WhatsApp follow-up (lead_follow template) to ${leadIds.length} selected lead(s)?`)) return;
    const toastId = toast.loading(`Sending WhatsApp follow-up to ${leadIds.length} lead(s)...`);
    try {
      const res = await api.post('/gym/leads/bulk-whatsapp-followup', { lead_ids: leadIds });
      if (res.data.success) {
        toast.success(res.data.message, { id: toastId });
      } else {
        toast.error(res.data.message || 'Bulk follow-up failed', { id: toastId });
      }
      setSelectedLeads([]);
      fetchLeads();
    } catch (err) {
      console.error('Bulk WhatsApp follow-up error:', err);
      toast.error(err.response?.data?.detail || err.message || 'Failed to send bulk WhatsApp follow-up', { id: toastId });
    }
  };

  // Calculate quality stats
  const qualityStats = {
    hot: leads.filter(l => l.lead_quality === 'hot').length,
    warm: leads.filter(l => l.lead_quality === 'warm').length,
    cold: leads.filter(l => l.lead_quality === 'cold').length,
  };

  const getStaffName = (assignedTo) => {
    if (!assignedTo) return 'Unassigned';
    const staff = staffList.find(s => s.user_id === assignedTo);
    return staff ? staff.full_name : 'Unknown Staff';
  };

  // If permissions are still loading, show loading state
  if (permissionsLoading) {
    return (
      <div className="p-6 flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    );
  }

  // If user doesn't have view_leads permission, show access denied
  if (!canViewLeads) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <Shield className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-700">Access Denied</h2>
          <p className="text-red-600">You don't have permission to view leads.</p>
        </div>
      </div>
    );
  }

  // ===== Check if any date filter is active =====
  const isDateFilterActive = filterDateFrom || filterDateTo;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track and manage incoming gym inquiries</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {selectedLeads.length > 0 && (
            <button
              onClick={() => handleBulkWhatsAppFollowup(selectedLeads)}
              className="flex items-center gap-1.5 bg-green-600 text-white px-3 sm:px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition-all shadow-sm"
              title={`Send WhatsApp follow-up to ${selectedLeads.length} selected leads`}
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp ({selectedLeads.length})</span>
            </button>
          )}
          {selectedLeads.length > 0 && canDeleteLead && (
            <button
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="flex items-center gap-1.5 bg-red-600 text-white px-3 sm:px-4 py-2 rounded-xl text-sm font-semibold hover:bg-red-700 transition-all shadow-sm"
              title={`Delete ${selectedLeads.length} selected leads`}
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete ({selectedLeads.length})</span>
            </button>
          )}
          {selectedLeads.length > 0 && (
            <button
              onClick={() => setSelectedLeads([])}
              className="p-2 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-600 transition-colors"
              title="Clear selection"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => { setLoading(true); fetchLeads(); fetchStaffStats(); }}
            className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={fetchShareableLink}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition-all"
          >
            <Share2 className="h-4 w-4" /> Share Lead Form
          </button>
          {canAddLead && (
            <button
              onClick={() => setShowBulkImportModal(true)}
              className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-all shadow-sm"
              title="Bulk Import Leads from Excel or CSV"
            >
              <FileSpreadsheet className="h-4 w-4" /> Import
            </button>
          )}
          {canAddLead && (
            <button
              onClick={() => { setEditLead(null); setShowModal(true); }}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:shadow-lg hover:scale-[1.02] transition-all"
            >
              <Plus className="h-4 w-4" /> Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Leads" value={stats.total} icon={Users} color="bg-blue-100 text-blue-600" />
        <StatCard label="New" value={stats.new} icon={Zap} color="bg-indigo-100 text-indigo-600" />
        <StatCard label="Contacted" value={stats.contacted} icon={Phone} color="bg-yellow-100 text-yellow-600" />
        <StatCard label="Interested" value={stats.interested} icon={Star} color="bg-green-100 text-green-600" />
        <StatCard label="Converted" value={stats.converted} icon={UserCheck} color="bg-purple-100 text-purple-600" />
      </div>

      {/* Lead Quality Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        <button
          onClick={() => setFilterQuality(filterQuality === 'hot' ? '' : 'hot')}
          className={`bg-gradient-to-r from-red-50 to-red-100 rounded-2xl p-4 border transition-all ${filterQuality === 'hot' ? 'border-red-500 ring-2 ring-red-200' : 'border-red-200 hover:shadow-md'
            }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-red-600 uppercase tracking-wide">Hot Leads</p>
              <p className="text-2xl font-bold text-red-700">{qualityStats.hot}</p>
            </div>
            <Flame className="h-8 w-8 text-red-500" />
          </div>
          <p className="text-xs text-red-600 mt-1">Ready to join, high priority</p>
        </button>

        <button
          onClick={() => setFilterQuality(filterQuality === 'warm' ? '' : 'warm')}
          className={`bg-gradient-to-r from-orange-50 to-orange-100 rounded-2xl p-4 border transition-all ${filterQuality === 'warm' ? 'border-orange-500 ring-2 ring-orange-200' : 'border-orange-200 hover:shadow-md'
            }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Warm Leads</p>
              <p className="text-2xl font-bold text-orange-700">{qualityStats.warm}</p>
            </div>
            <Sun className="h-8 w-8 text-orange-500" />
          </div>
          <p className="text-xs text-orange-600 mt-1">Interested, need follow-up</p>
        </button>

        <button
          onClick={() => setFilterQuality(filterQuality === 'cold' ? '' : 'cold')}
          className={`bg-gradient-to-r from-blue-50 to-blue-100 rounded-2xl p-4 border transition-all ${filterQuality === 'cold' ? 'border-blue-500 ring-2 ring-blue-200' : 'border-blue-200 hover:shadow-md'
            }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Cold Leads</p>
              <p className="text-2xl font-bold text-blue-700">{qualityStats.cold}</p>
            </div>
            <Snowflake className="h-8 w-8 text-blue-500" />
          </div>
          <p className="text-xs text-blue-600 mt-1">Low interest, nurture slowly</p>
        </button>
      </div>

      {/* Staff Performance Stats */}
      {staffStats.length > 0 && canViewLeads && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <Award className="h-4 w-4 text-yellow-500" />
            Staff Performance
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {staffStats.map(staff => (
              <div
                key={staff.staff_id}
                onClick={() => setFilterStaff(filterStaff === staff.user_id ? '' : staff.user_id)}
                className={`p-3 rounded-xl cursor-pointer transition-all ${filterStaff === staff.user_id ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50 hover:bg-gray-100'
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium text-gray-900 text-sm">{staff.staff_name}</p>
                  <span className="text-xs text-gray-500">{staff.position || 'Staff'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-bold text-blue-600">{staff.total_leads}</p>
                    <p className="text-xs text-gray-500">Total</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-green-600">{staff.converted_leads}</p>
                    <p className="text-xs text-gray-500">Converted</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-purple-600">{staff.conversion_rate}%</p>
                    <p className="text-xs text-gray-500">Rate</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, phone, email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="">All Statuses</option>
          {Object.entries(STATUS_CONFIG).map(([v, c]) => (
            <option key={v} value={v}>{c.label}</option>
          ))}
        </select>

        <select
          value={filterSource}
          onChange={e => setFilterSource(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="">All Sources</option>
          {Object.entries(SOURCE_CONFIG).map(([v, c]) => (
            <option key={v} value={v}>{c.label}</option>
          ))}
        </select>

        <select
          value={filterStaff}
          onChange={e => setFilterStaff(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="">All Staff</option>
          <option value="unassigned">Unassigned</option>
          {staffList.map(staff => (
            <option key={staff.id} value={staff.user_id}>{staff.full_name}</option>
          ))}
        </select>

        {/* ===== DATE FILTER BUTTON ===== */}
        <button
          onClick={() => setShowDateFilter(!showDateFilter)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm border transition-all ${isDateFilterActive
            ? 'bg-blue-50 border-blue-300 text-blue-700'
            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
        >
          <CalendarIcon className="h-4 w-4" />
          <span>Date</span>
          {isDateFilterActive && (
            <span className="bg-blue-200 text-blue-700 rounded-full px-1.5 py-0.5 text-xs font-bold">
              •
            </span>
          )}
        </button>

        {/* ===== DATE RANGE INPUTS ===== */}
        {showDateFilter && (
          <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-500 font-medium">From:</span>
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                max={filterDateTo || undefined}
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-500 font-medium">To:</span>
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                min={filterDateFrom || undefined}
              />
            </div>
            {isDateFilterActive && (
              <button
                onClick={clearDateFilter}
                className="text-red-500 hover:text-red-700 text-xs font-medium px-2 py-1"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {(filterQuality || filterStatus || filterSource || filterStaff || search || isDateFilterActive) && (
          <button
            onClick={() => {
              setFilterQuality('');
              setFilterStatus('');
              setFilterSource('');
              setFilterStaff('');
              setSearch('');
              clearDateFilter();
            }}
            className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-1"
          >
            <X className="h-4 w-4" /> Clear All
          </button>
        )}
      </div>

      {/* Date filter active indicator */}
      {isDateFilterActive && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-blue-700">
            <CalendarIcon className="h-4 w-4" />
            <span>
              Filtering leads from <strong>{filterDateFrom ? formatDate(filterDateFrom) : 'any date'}</strong>
              {filterDateTo && ` to ${formatDate(filterDateTo)}`}
            </span>
          </div>
          <button
            onClick={clearDateFilter}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Remove filter
          </button>
        </div>
      )}

      {/* Bulk Selection Toolbar */}
      {selectedLeads.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex items-center justify-between flex-wrap gap-2 animate-fadeIn shadow-sm">
          <div className="flex items-center gap-2 text-sm text-blue-900 font-medium">
            <span className="inline-flex items-center justify-center bg-blue-600 text-white text-xs font-bold rounded-full h-5 w-5">
              {selectedLeads.length}
            </span>
            <span>of {leads.length} leads selected</span>
            <span className="text-blue-300">|</span>
            <button
              onClick={toggleSelectAll}
              className="text-blue-700 hover:text-blue-900 underline text-xs font-semibold cursor-pointer"
            >
              {selectedLeads.length === leads.length ? 'Deselect all' : 'Select all'}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkWhatsAppFollowup(selectedLeads)}
              className="flex items-center gap-1.5 bg-green-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-green-700 transition-all shadow-sm"
              title={`Send WhatsApp follow-up to ${selectedLeads.length} selected leads`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp ({selectedLeads.length})
            </button>
            {canDeleteLead && (
              <button
                onClick={() => setShowBulkDeleteConfirm(true)}
                className="flex items-center gap-1.5 bg-red-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-red-700 transition-all shadow-sm"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Selected ({selectedLeads.length})
              </button>
            )}
            <button
              onClick={() => setSelectedLeads([])}
              className="px-2.5 py-1.5 text-xs text-gray-600 hover:text-gray-900 hover:bg-blue-100/70 rounded-lg transition-colors font-medium flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" /> Clear selection
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          </div>
        ) : leads.length === 0 ? (
          <div className="text-center py-20">
            <Users className="h-14 w-14 text-gray-200 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No leads found</h3>
            <p className="text-sm text-gray-400 mt-1">
              {search || filterStatus || filterSource || filterQuality || filterStaff || isDateFilterActive ? 'Try adjusting your filters.' : 'Add your first lead to get started.'}
            </p>
            {!search && !filterStatus && !filterSource && !filterQuality && !filterStaff && !isDateFilterActive && canAddLead && (
              <button
                onClick={() => { setEditLead(null); setShowModal(true); }}
                className="mt-4 inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" /> Add First Lead
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-3 w-10 text-left">
                    <input
                      type="checkbox"
                      checked={paginatedLeads.length > 0 && paginatedLeads.every(l => selectedLeads.includes(l.id))}
                      onChange={toggleSelectAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer h-4 w-4"
                      title={paginatedLeads.length > 0 && paginatedLeads.every(l => selectedLeads.includes(l.id)) ? 'Deselect all on this page' : 'Select all on this page'}
                    />
                  </th>
                  <th className="text-left px-5 py-3 font-semibold">Lead</th>
                  <th className="text-left px-4 py-3 font-semibold">Contact</th>
                  <th className="text-left px-4 py-3 font-semibold">Quality</th>
                  <th className="text-left px-4 py-3 font-semibold">Source</th>
                  <th className="text-left px-4 py-3 font-semibold">Assigned To</th>
                  <th className="text-left px-4 py-3 font-semibold">Interest</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Follow-up</th>
                  <th className="text-left px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedLeads.map(lead => {
                  const followUp = formatFollowUp(lead.next_follow_up);
                  const SrcIcon = SOURCE_CONFIG[lead.source]?.icon || Star;
                  const isSelected = selectedLeads.includes(lead.id);

                  return (
                    <tr key={lead.id} className={`hover:bg-gray-50/60 transition-colors group ${isSelected ? 'bg-blue-50/40' : ''}`}>
                      <td className="px-4 py-3 w-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectLead(lead.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer h-4 w-4"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div
                          className="flex items-center gap-3 cursor-pointer"
                          onClick={() => handleViewProfile(lead)}
                        >
                          <div className={`h-9 w-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${lead.lead_quality === 'hot' ? 'bg-gradient-to-br from-red-500 to-orange-500' :
                            lead.lead_quality === 'warm' ? 'bg-gradient-to-br from-orange-400 to-yellow-500' :
                              'bg-gradient-to-br from-blue-400 to-cyan-500'
                            }`}>
                            {lead.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">{lead.full_name}</p>
                            <div className="flex items-center gap-2">
                              {lead.gender && (
                                <p className="text-xs text-gray-400">{lead.gender}{lead.age ? `, ${lead.age} yrs` : ''}</p>
                              )}
                              {/* ✅ Show created date in the table row */}
                              {lead.created_date && (
                                <p className="text-xs text-gray-400 flex items-center gap-1">
                                  <Calendar className="h-2.5 w-2.5" />
                                  {formatDate(lead.created_date)}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 text-gray-700">
                            <Phone className="h-3 w-3 text-gray-400" />
                            <span>{lead.phone}</span>
                            {lead.phone && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleWhatsAppFollowup(lead);
                                }}
                                title="Send WhatsApp Follow-up (lead_follow)"
                                className="p-1 rounded hover:bg-green-100 text-green-600 transition-colors ml-0.5"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          {lead.email && (
                            <div className="flex items-center gap-1.5 text-gray-500 text-xs">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[140px]">{lead.email}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <LeadQualityBadge
                          quality={lead.lead_quality || 'warm'}
                          onChange={canEditLead ? (newQuality) => handleQualityChange(lead, newQuality) : null}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <SrcIcon className="h-4 w-4 text-gray-400" />
                          <span>{SOURCE_CONFIG[lead.source]?.label || lead.source}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <User className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-xs font-medium">
                            {lead.assigned_staff_name || getStaffName(lead.assigned_to) || 'Unassigned'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          {lead.interest && <p className="text-gray-700">{lead.interest}</p>}
                          {lead.preferred_plan && (
                            <p className="text-xs text-gray-400">{lead.preferred_plan}</p>
                          )}
                          {lead.budget && (
                            <p className="text-xs text-green-600 font-medium">₹{lead.budget.toLocaleString()}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${STATUS_CONFIG[lead.status]?.color}`}>
                          {STATUS_CONFIG[lead.status]?.label || lead.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {followUp ? (
                          <span className={`text-xs font-medium ${followUp.color}`}>
                            {followUp.label}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-gray-400">
                          {formatDate(lead.created_date || lead.created_at)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <ActionsMenu
                          lead={lead}
                          onEdit={() => { setEditLead(lead); setShowModal(true); }}
                          onDelete={() => setDeleteConfirm(lead)}
                          onStatusChange={(s) => handleStatusChange(lead, s)}
                          onConvert={() => handleConvert(lead)}
                          onQualityChange={(q) => handleQualityChange(lead, q)}
                          onViewProfile={() => handleViewProfile(lead)}
                          onWhatsAppFollowup={() => handleWhatsAppFollowup(lead)}
                          canEdit={canEditLead}
                          canDelete={canDeleteLead}
                          canConvert={canConvertLead}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!loading && leads.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-50/50">
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <span>
                Showing <span className="font-semibold text-gray-900">{startIndex + 1}</span> to{' '}
                <span className="font-semibold text-gray-900">{endIndex}</span> of{' '}
                <span className="font-semibold text-gray-900">{leads.length}</span> leads
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500">Per page:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border border-gray-200 rounded-xl hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-600"
                title="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1 px-2">
                <span className="text-sm font-medium text-gray-700">
                  Page <span className="font-semibold text-blue-600">{currentPage}</span> of{' '}
                  <span className="font-semibold text-gray-900">{totalPages}</span>
                </span>
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border border-gray-200 rounded-xl hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-600"
                title="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showModal && (
        <LeadModal
          lead={editLead}
          onClose={() => { setShowModal(false); setEditLead(null); }}
          onSave={() => {
            invalidateFollowupsCache();
            window.dispatchEvent(new CustomEvent('leadUpdated'));
            fetchLeads();
            fetchStaffStats();
          }}
        />
      )}

      <ShareLeadFormModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        shareableLink={shareableLink}
        gymSlug={gymSlug}
      />

      {convertLead && (
        <ConvertToMemberModal
          lead={convertLead}
          onClose={() => setConvertLead(null)}
          onConverted={onConverted}
        />
      )}

      {showProfileModal && selectedLead && (
        <LeadProfileModal
          lead={selectedLead}
          onClose={() => {
            setShowProfileModal(false);
            setSelectedLead(null);
          }}
          onUpdate={() => {
            invalidateFollowupsCache();
            fetchLeads();
            fetchStaffStats();
          }}
        />
      )}

      {/* Bulk Import Modal */}
      <LeadBulkImportModal
        isOpen={showBulkImportModal}
        onClose={() => {
          setShowBulkImportModal(false);
          fetchLeads();
          fetchStaffStats();
        }}
        onImportComplete={() => {
          fetchLeads();
          fetchStaffStats();
        }}
        staffList={staffList}
      />

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Delete Lead?</h3>
                <p className="text-sm text-gray-500">This cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-5">
              Are you sure you want to delete <strong>{deleteConfirm.full_name}</strong>?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 border border-gray-200 rounded-xl py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm.id)}
                className="flex-1 bg-red-600 text-white rounded-xl py-2 text-sm font-semibold hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full animate-fadeIn">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-11 w-11 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Delete Selected Leads?</h3>
                <p className="text-sm text-gray-500">
                  {selectedLeads.length} lead{selectedLeads.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-5 leading-relaxed">
              Are you sure you want to permanently delete <strong>{selectedLeads.length}</strong> selected lead{selectedLeads.length !== 1 ? 's' : ''}?
              All associated comments, follow-up history, and notes will also be permanently removed.
              <span className="block mt-2 text-xs font-semibold text-red-600">
                ⚠️ This action cannot be undone.
              </span>
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={deletingBulk}
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBulk}
                onClick={handleBulkDelete}
                className="flex-1 bg-red-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
              >
                {deletingBulk ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Delete {selectedLeads.length} Lead{selectedLeads.length !== 1 ? 's' : ''}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leads;