// src/components/MemberProfileModal.jsx - WITH MEMBERSHIP TRANSFER SUPPORT

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X, Phone, Mail, Calendar, MapPin, DollarSign, Tag, 
  MessageCircle, User, Clock, CheckCircle, AlertCircle,
  Send, MessageSquare, History, CreditCard, Activity,
  Award, Calendar as CalendarIcon, FileText, Users,
  Edit, RefreshCw, Loader2, Trash2, Save, XCircle,
  Dumbbell, Pencil, Maximize2, Hash, Snowflake,
  Heart, AlertTriangle, Filter, Plus, ChevronDown,
  Percent, Camera, Wifi, Lock, Unlock,
  ArrowRight, ArrowLeftRight, Upload, Smartphone, Key,
  TrendingUp
} from 'lucide-react';
import api, { API_BASE_URL, getMemberTransfers } from '../services/api';
import toast from 'react-hot-toast';
import MembershipTransferModal from './MembershipTransferModal';
import UpgradePlanModal from './UpgradePlanModal';
import EditPaymentModal from './EditPaymentModal';
import CameraCapture from './CameraCapture';
import { parseUtcDate } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

// ============================================================
// HELPER: Properly format currency (ALL AMOUNTS IN RUPEES)
// ============================================================
const currencySymbol = '₹';

const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '₹0';
  }
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numAmount) || numAmount === 0) {
    return '₹0';
  }
  return `₹${Math.round(numAmount).toLocaleString('en-IN')}`;
};

// ============================================================
// COMMENT CATEGORY CONFIGURATION
// ============================================================
const COMMENT_CATEGORIES = {
  balance: {
    label: 'Balance',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    icon: DollarSign,
    description: 'Payment related discussions'
  },
  enquiry: {
    label: 'Enquiry',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    icon: MessageSquare,
    description: 'General enquiries and questions'
  },
  renewal: {
    label: 'Renewal',
    color: 'bg-green-100 text-green-700 border-green-200',
    icon: RefreshCw,
    description: 'Membership renewal discussions'
  },
  feedback: {
    label: 'Feedback',
    color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    icon: AlertCircle,
    description: 'Member feedback and reviews'
  },
  followup: {
    label: 'Follow-up',
    color: 'bg-orange-100 text-orange-700 border-orange-200',
    icon: Clock,
    description: 'Follow-up calls and reminders'
  },
  general: {
    label: 'General',
    color: 'bg-gray-100 text-gray-700 border-gray-200',
    icon: MessageCircle,
    description: 'General comments'
  }
};

// ============================================================
// HELPER: Properly construct image URL
// ============================================================
const getImageUrl = (profileImage, fullName, size = 512) => {
  if (!profileImage) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || 'User')}&background=0D9488&color=fff&size=${size}`;
  }
  if (profileImage.startsWith('http')) {
    return profileImage;
  }
  const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  const imagePath = profileImage.startsWith('/') ? profileImage : `/${profileImage}`;
  return `${baseUrl}${imagePath}`;
};

const getThumbnailUrl = (profileImage, fullName) => getImageUrl(profileImage, fullName, 128);

// ============================================================
// DATE INPUT HELPER
// ============================================================
const toDateInputValue = (value) => {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return '';
  }
};

// ============================================================
// PT STATUS HELPER - Check if session is active based on dates
// ============================================================
const getPtStatus = (session) => {
  if (!session) return { status: 'inactive', label: 'Inactive', color: 'bg-gray-100 text-gray-600' };
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const startDate = session.start_date ? new Date(session.start_date) : null;
  const endDate = session.end_date ? new Date(session.end_date) : null;
  
  if (session.status === 'cancelled') {
    return { status: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-700' };
  }
  
  if (session.status === 'completed') {
    return { status: 'completed', label: 'Completed', color: 'bg-blue-100 text-blue-700' };
  }
  
  if (startDate && endDate) {
    if (today >= startDate && today <= endDate) {
      return { status: 'active', label: 'Active', color: 'bg-green-100 text-green-700' };
    }
    if (today < startDate) {
      return { status: 'upcoming', label: 'Upcoming', color: 'bg-purple-100 text-purple-700' };
    }
    if (today > endDate) {
      return { status: 'expired', label: 'Expired', color: 'bg-gray-100 text-gray-600' };
    }
  }
  
  return { 
    status: session.status || 'inactive', 
    label: session.status?.charAt(0).toUpperCase() + session.status?.slice(1) || 'Inactive',
    color: session.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
  };
};

const getPtRemainingDays = (session) => {
  if (!session || !session.end_date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endDate = new Date(session.end_date);
  endDate.setHours(0, 0, 0, 0);
  
  if (today > endDate) return 0;
  const diffTime = endDate - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// ============================================================
// PT Status Badge Component
// ============================================================
const PtStatusBadge = ({ session }) => {
  const status = getPtStatus(session);
  const remainingDays = getPtRemainingDays(session);
  
  const IconMap = {
    active: CheckCircle,
    upcoming: Clock,
    expired: XCircle,
    completed: CheckCircle,
    cancelled: XCircle,
    inactive: XCircle
  };
  const Icon = IconMap[status.status] || Clock;
  
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${status.color}`}>
      <Icon className="h-3 w-3" />
      {status.label}
      {status.status === 'active' && remainingDays !== null && remainingDays > 0 && (
        <span className="ml-1 text-xs opacity-75">({remainingDays}d left)</span>
      )}
      {status.status === 'expired' && (
        <span className="ml-1 text-xs opacity-75">(Expired)</span>
      )}
    </span>
  );
};

// ============================================================
// PROFILE IMAGE EDITOR COMPONENT (Reduced size)
// ============================================================
const ProfileImageEditor = ({ 
  member, 
  memberId, 
  onImageUpdated,
  thumbnailImageUrl,
  profileImageUrl,
  onImageZoom,
  canDeletePhoto = true,
  onPermissionDenied
}) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE_MB = 5;

  const compressImage = useCallback((file, maxWidth = 400, maxHeight = 400, quality = 0.8) => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Not an image file'));
        return;
      }

      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          let outputFormat = 'image/jpeg';
          let outputQuality = quality;
          
          if (file.type === 'image/png') {
            outputFormat = 'image/png';
            outputQuality = Math.min(quality, 0.9);
          } else if (file.type === 'image/webp') {
            outputFormat = 'image/webp';
          }
          
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Canvas to Blob conversion failed'));
                return;
              }
              
              const compressedFile = new File(
                [blob],
                file.name.replace(/\.[^/.]+$/, '') + '.jpg',
                {
                  type: outputFormat,
                  lastModified: Date.now(),
                }
              );
              
              resolve(compressedFile);
            },
            outputFormat,
            outputQuality
          );
        };
        
        img.onerror = () => {
          reject(new Error('Failed to load image'));
        };
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
    });
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`Image is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Please choose an image under ${MAX_SIZE_MB}MB.`);
      return;
    }

    setUploading(true);
    toast.loading('Compressing image...', { id: 'compress' });
    
    try {
      const compressedFile = await compressImage(file, 400, 400, 0.8);
      
      toast.dismiss('compress');
      
      const localUrl = URL.createObjectURL(compressedFile);
      setPreview(localUrl);

      const formData = new FormData();
      formData.append('file', compressedFile);
      
      toast.loading('Uploading...', { id: 'upload' });
      
      const response = await api.post(
        `/gym/members/${memberId}/upload-photo`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      
      toast.dismiss('upload');
      toast.success('Photo updated successfully!');
      
      if (onImageUpdated) {
        onImageUpdated(response.data.photo_url);
      }
      
      setPreview(null);
      
    } catch (err) {
      toast.dismiss('compress');
      toast.dismiss('upload');
      console.error('Upload error:', err);
      toast.error(err.response?.data?.detail || 'Photo upload failed. Please try again.');
      setPreview(null);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCameraCapture = async (file) => {
    setShowCamera(false);
    setUploading(true);
    toast.loading('Saving photo...', { id: 'compress' });

    try {
      const compressedFile = await compressImage(file, 400, 400, 0.8);
      toast.dismiss('compress');

      const localUrl = URL.createObjectURL(compressedFile);
      setPreview(localUrl);

      const formData = new FormData();
      formData.append('file', compressedFile);

      toast.loading('Uploading photo...', { id: 'upload' });

      const response = await api.post(
        `/gym/members/${memberId}/upload-photo`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      toast.dismiss('upload');
      toast.success('Photo updated successfully!');

      if (onImageUpdated) {
        onImageUpdated(response.data.photo_url);
      }

      setPreview(null);
    } catch (err) {
      toast.dismiss('compress');
      toast.dismiss('upload');
      console.error('Camera upload error:', err);
      toast.error(err.response?.data?.detail || 'Photo upload failed. Please try again.');
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async () => {
    setDeleting(true);
    try {
      await api.delete(`/gym/members/${memberId}/photo`);
      toast.success('Photo removed successfully!');
      
      if (onImageUpdated) {
        onImageUpdated(null);
      }
      
      setShowDeleteConfirm(false);
    } catch (err) {
      console.error('Delete error:', err);
      toast.error(err.response?.data?.detail || 'Failed to remove photo');
    } finally {
      setDeleting(false);
    }
  };

  const currentImageUrl = preview || profileImageUrl || thumbnailImageUrl;

  return (
    <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg flex-shrink-0">
      <div className="relative flex-shrink-0 group">
        <div 
          className="h-14 w-14 rounded-full overflow-hidden border-2 border-white shadow cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
          onClick={() => onImageZoom && onImageZoom()}
        >
          <img 
            src={currentImageUrl}
            alt={member?.full_name || 'Member'}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member?.full_name || 'User')}&background=0D9488&color=fff&size=128`;
            }}
          />
        </div>
        
        <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none">
          <Maximize2 className="h-4 w-4 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
          disabled={uploading}
        />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 text-xs truncate">{member?.full_name || 'Member'}</p>
        <p className="text-[10px] text-gray-500">
          {member?.profile_image ? '📸 Photo uploaded' : 'No photo uploaded'}
        </p>
        <div className="flex flex-wrap gap-1.5 mt-0.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-0.5 disabled:opacity-50"
            title="Upload photo from files"
          >
            {uploading ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-3 w-3" />
                {member?.profile_image ? 'Change' : 'Upload'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowCamera(true)}
            disabled={uploading}
            className="text-[10px] text-emerald-600 hover:text-emerald-800 font-medium flex items-center gap-0.5 disabled:opacity-50"
            title="Take photo using webcam"
          >
            <Camera className="h-3 w-3" />
            Take Photo
          </button>
          {member?.profile_image && (
            <button
              type="button"
              onClick={() => {
                if (!canDeletePhoto) {
                  if (onPermissionDenied) onPermissionDenied();
                  return;
                }
                setShowDeleteConfirm(true);
              }}
              disabled={deleting}
              className="text-[10px] text-red-600 hover:text-red-800 font-medium flex items-center gap-0.5 disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" />
              {deleting ? 'Removing...' : 'Remove'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onImageZoom && onImageZoom()}
            className="text-[10px] text-gray-500 hover:text-gray-700 font-medium flex items-center gap-0.5"
          >
            <Maximize2 className="h-3 w-3" />
            Zoom
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Remove Photo?</h3>
                <p className="text-sm text-gray-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-6">
              Are you sure you want to remove the profile photo for <strong>{member?.full_name}</strong>?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 border border-gray-300 rounded-xl py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeletePhoto}
                disabled={deleting}
                className="flex-1 bg-red-600 text-white rounded-xl py-2 text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Remove Photo
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Capture Modal */}
      {showCamera && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  );
};

// ============================================================
// COMMENT CATEGORY BADGE COMPONENT (Reduced size)
// ============================================================
const CommentCategoryBadge = ({ category, size = 'sm' }) => {
  if (!category || !COMMENT_CATEGORIES[category]) {
    return null;
  }
  
  const config = COMMENT_CATEGORIES[category];
  const Icon = config.icon;
  const sizeClasses = size === 'sm' 
    ? 'text-[10px] px-1.5 py-0.5 gap-0.5' 
    : 'text-xs px-2 py-1 gap-1';
  
  return (
    <span className={`inline-flex items-center rounded-full font-medium border ${config.color} ${sizeClasses}`}>
      <Icon className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
      {config.label}
    </span>
  );
};

// ============================================================
// CATEGORY FILTER COMPONENT (Reduced size)
// ============================================================
const CategoryFilter = ({ selectedCategory, onSelect, countMap = {} }) => {
  const categories = Object.keys(COMMENT_CATEGORIES);
  
  return (
    <div className="flex flex-wrap gap-1 mb-2">
      <button
        onClick={() => onSelect(null)}
        className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-full text-[10px] font-medium transition-all ${
          !selectedCategory 
            ? 'bg-gray-800 text-white' 
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        }`}
      >
        All
        {countMap.total > 0 && (
          <span className="ml-0.5 text-[10px] opacity-70">({countMap.total})</span>
        )}
      </button>
      {categories.map((key) => {
        const config = COMMENT_CATEGORIES[key];
        const count = countMap[key] || 0;
        const Icon = config.icon;
        const isSelected = selectedCategory === key;
        
        return (
          <button
            key={key}
            onClick={() => onSelect(isSelected ? null : key)}
            className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-full text-[10px] font-medium transition-all border ${
              isSelected
                ? config.color.replace('bg-', 'bg-').replace('text-', 'text-').replace('border-', 'border-') + ' ring-2 ring-offset-1 ring-blue-400'
                : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
            }`}
          >
            <Icon className="h-2.5 w-2.5" />
            {config.label}
            {count > 0 && (
              <span className="ml-0.5 text-[10px] opacity-70">({count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

// ============================================================
// MAIN COMPONENT
// ============================================================
const MemberProfileModal = ({ memberId, initialMember = null, initialPlans = [], onClose, onUpdate }) => {
  let user = null;
  let userRole = null;
  try {
    const auth = useAuth();
    user = auth?.user;
    userRole = auth?.userRole;
  } catch (e) {
    // Fallback if rendered outside AuthProvider
  }
  const { hasPermission } = usePermissions();
  const effectiveRole = (user?.role || userRole || (typeof window !== 'undefined' ? localStorage.getItem('user_role') : '') || '').toLowerCase();
  const isAdmin = effectiveRole === 'gym_owner' || effectiveRole === 'super_admin' || hasPermission('*');
  const isReadOnlyProfile = !isAdmin && hasPermission('view_member_profile_readonly');

  const denyProfilePermission = useCallback(() => {
    toast.error('Permission not allowed', { id: 'permission-not-allowed' });
  }, []);

  const canPerformProfileAction = useCallback((...requiredPermissions) => {
    if (isAdmin) return true;
    if (isReadOnlyProfile) return false;
    if (requiredPermissions.length === 0) return true;
    return requiredPermissions.some((perm) => hasPermission(perm));
  }, [isAdmin, isReadOnlyProfile, hasPermission]);

  const guardProfileAction = useCallback((...requiredPermissions) => {
    if (canPerformProfileAction(...requiredPermissions)) {
      return true;
    }
    denyProfilePermission();
    return false;
  }, [canPerformProfileAction, denyProfilePermission]);

  const effectiveCurrencySymbol = user?.currency_symbol || currencySymbol || '₹';

  const normalizedInitial = initialMember ? {
    ...initialMember,
    current_membership: initialMember.current_membership || initialMember.activeMembership || null
  } : null;

  const [member, setMember] = useState(normalizedInitial);
  const [loading, setLoading] = useState(!normalizedInitial);
  const [newComment, setNewComment] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('general');
  const [submitting, setSubmitting] = useState(false);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [payments, setPayments] = useState(normalizedInitial?.payments || []);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [membershipHistory, setMembershipHistory] = useState(normalizedInitial?.memberships || []);
  const [deletingMembershipId, setDeletingMembershipId] = useState(null);
  const [activatingMembershipId, setActivatingMembershipId] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [deletingComment, setDeletingComment] = useState(null);
  const [balanceDetails, setBalanceDetails] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  
  // ===== ADD-ONS STATE =====
  const [memberAddons, setMemberAddons] = useState([]);
  const [loadingAddons, setLoadingAddons] = useState(false);
  const [showAddonPaymentModal, setShowAddonPaymentModal] = useState(false);
  const [selectedAddonForPayment, setSelectedAddonForPayment] = useState(null);
  const [addonPaymentAmount, setAddonPaymentAmount] = useState('');
  const [addonPaymentMethod, setAddonPaymentMethod] = useState('cash');
  const [addonPaymentNotes, setAddonPaymentNotes] = useState('');
  const [payingAddon, setPayingAddon] = useState(false);
  
  // ===== IMAGE ZOOM STATE =====
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  
  // ===== PT State =====
  const [ptSessions, setPtSessions] = useState([]);
  const [loadingPt, setLoadingPt] = useState(false);

  // ===== MEMBERSHIP TRANSFER STATE =====
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transfers, setTransfers] = useState([]);
  const [loadingTransfers, setLoadingTransfers] = useState(false);

  // ===== UPGRADE PLAN STATE =====
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // ===== EDIT STATE =====
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    full_name: normalizedInitial?.full_name || '',
    email: normalizedInitial?.email || '',
    phone: normalizedInitial?.phone || '',
    address: normalizedInitial?.address || '',
    date_of_birth: normalizedInitial?.date_of_birth || '',
    gender: normalizedInitial?.gender || 'male',
    emergency_contact_name: normalizedInitial?.emergency_contact_name || '',
    emergency_contact_phone: normalizedInitial?.emergency_contact_phone || '',
    medical_conditions: normalizedInitial?.medical_conditions || '',
    allergies: normalizedInitial?.allergies || '',
    medications: normalizedInitial?.medications || '',
    id_proof_type: normalizedInitial?.id_proof_type || 'aadhar',
    id_proof_number: normalizedInitial?.id_proof_number || '',
    member_app_id: normalizedInitial?.member_app_id || '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Sync if initialMember changes
  useEffect(() => {
    if (initialMember && (!member || member.id !== initialMember.id)) {
      const norm = {
        ...initialMember,
        current_membership: initialMember.current_membership || initialMember.activeMembership || null
      };
      setMember(norm);
      setLoading(false);
      if (norm.memberships?.length) setMembershipHistory(norm.memberships);
      if (norm.payments?.length) setPayments(norm.payments);
    }
  }, [initialMember]);

  // ===== MEMBER APP CONNECTION STATE =====
  const [showConnectAppModal, setShowConnectAppModal] = useState(false);
  const [appIdInput, setAppIdInput] = useState('');
  const [connectingApp, setConnectingApp] = useState(false);
  const [disconnectingApp, setDisconnectingApp] = useState(false);

  const handleConnectApp = async (e) => {
    if (e) e.preventDefault();
    if (!appIdInput.trim()) {
      toast.error('Please enter a valid Member App ID (e.g. GM-1002 or 1002)');
      return;
    }
    setConnectingApp(true);
    try {
      const res = await api.post(`/gym/members/${memberId}/connect-app`, {
        app_id: appIdInput.trim()
      });
      toast.success(`Connected to Member App ID: ${res.data.member_app_id}`);
      setMember(res.data);
      setShowConnectAppModal(false);
      setAppIdInput('');
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error connecting member app:', err);
      toast.error(err.response?.data?.detail || 'Failed to connect member app');
    } finally {
      setConnectingApp(false);
    }
  };

  const handleDisconnectApp = async () => {
    if (!window.confirm(`Are you sure you want to disconnect ${member.full_name} from Member App (${member.member_app_id})?`)) {
      return;
    }
    setDisconnectingApp(true);
    try {
      const res = await api.delete(`/gym/members/${memberId}/disconnect-app`);
      toast.success('Member app disconnected successfully');
      setMember(res.data);
      setShowConnectAppModal(false);
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error disconnecting member app:', err);
      toast.error(err.response?.data?.detail || 'Failed to disconnect member app');
    } finally {
      setDisconnectingApp(false);
    }
  };

  // ===== PAYMENT EDIT STATE =====
  const [isEditingPayment, setIsEditingPayment] = useState(false);
  const [paymentEditData, setPaymentEditData] = useState(() => {
    const curr = normalizedInitial?.current_membership;
    return {
      payment_id: null,
      amount_paid: curr?.amount_paid !== undefined ? curr.amount_paid.toString() : '',
      discount_applied: curr?.discount_applied !== undefined ? curr.discount_applied.toString() : '',
      payment_method: 'cash',
      payment_date: toDateInputValue(curr?.payment_date || curr?.last_payment_date),
      notes: curr?.notes || '',
    };
  });
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [selectedPaymentForEdit, setSelectedPaymentForEdit] = useState(null);
  const [showPaymentEditModal, setShowPaymentEditModal] = useState(false);

  // ===== MEMBERSHIP EDIT STATE =====
  const [isEditingMembership, setIsEditingMembership] = useState(false);
  const [membershipEditData, setMembershipEditData] = useState(() => {
    const curr = normalizedInitial?.current_membership;
    return {
      plan_id: curr?.plan_id?.toString() || '',
      start_date: curr?.start_date || '',
      end_date: curr?.end_date || '',
      status: curr?.status || 'active',
      amount_paid: curr?.amount_paid !== undefined ? curr.amount_paid.toString() : '',
      discount_applied: curr?.discount_applied !== undefined ? curr.discount_applied.toString() : '',
    };
  });
  const [savingMembership, setSavingMembership] = useState(false);
  const [plans, setPlans] = useState(Array.isArray(initialPlans) && initialPlans.length > 0 ? initialPlans : []);
  const [loadingPlans, setLoadingPlans] = useState(false);

  // ===== FREEZE STATE =====
  const [showFreezeModal, setShowFreezeModal] = useState(false);
  const [freezeType, setFreezeType] = useState('regular');
  const [freezeStartDate, setFreezeStartDate] = useState('');
  const [freezeEndDate, setFreezeEndDate] = useState('');
  const [freezeNotes, setFreezeNotes] = useState('');
  const [freezing, setFreezing] = useState(false);
  const [freezeHistory, setFreezeHistory] = useState([]);
  const [loadingFreezes, setLoadingFreezes] = useState(false);
  const [cancellingFreeze, setCancellingFreeze] = useState(null);

  // ===== COMMENT FILTER STATE =====
  const [commentFilter, setCommentFilter] = useState(null);

  // ===== CATEGORY DROPDOWN STATE =====
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  // ===== DEVICE ACCESS TOGGLE STATE =====
  const [togglingAccess, setTogglingAccess] = useState(false);

  // ===== ID PROOF STATE & UPLOAD =====
  const idProofInputRef = useRef(null);
  const [uploadingIdProof, setUploadingIdProof] = useState(false);
  const [idProofModalOpen, setIdProofModalOpen] = useState(false);

  const handleIdProofUpload = async (e) => {
    if (!guardProfileAction()) {
      if (idProofInputRef.current) idProofInputRef.current.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      toast.error('Please upload an image (JPEG, PNG, WebP) or PDF document');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be under 10MB');
      return;
    }

    setUploadingIdProof(true);
    const fd = new FormData();
    fd.append('file', file);

    try {
      toast.loading('Uploading ID proof...', { id: 'upload-id-proof' });
      const res = await api.post(`/gym/members/${memberId}/upload-id-proof`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.dismiss('upload-id-proof');
      toast.success('ID proof uploaded successfully!');
      setMember(prev => ({ ...prev, id_proof_image: res.data.id_proof_url }));
      if (onUpdate) onUpdate();
    } catch (err) {
      toast.dismiss('upload-id-proof');
      console.error('Error uploading ID proof:', err);
      toast.error(err.response?.data?.detail || 'Failed to upload ID proof');
    } finally {
      setUploadingIdProof(false);
      if (idProofInputRef.current) idProofInputRef.current.value = '';
    }
  };

  // ============================================================
  // FETCH FUNCTIONS
  // ============================================================
  const fetchMemberDetails = useCallback(async (showLoading = false) => {
    if (!memberId || memberId === 'undefined') return;
    try {
      if (showLoading || !member) {
        setLoading(true);
      }
      const response = await api.get(`/gym/members/${memberId}`);
      const memberData = response.data;
      
      setMember(memberData);
      if (memberData.memberships?.length) {
        setMembershipHistory(memberData.memberships);
      }
      if (memberData.payments?.length) {
        setPayments(memberData.payments);
      }

      setEditFormData({
        full_name: memberData.full_name || '',
        email: memberData.email || '',
        phone: memberData.phone || '',
        address: memberData.address || '',
        date_of_birth: memberData.date_of_birth || '',
        gender: memberData.gender || 'male',
        emergency_contact_name: memberData.emergency_contact_name || '',
        emergency_contact_phone: memberData.emergency_contact_phone || '',
        medical_conditions: memberData.medical_conditions || '',
        allergies: memberData.allergies || '',
        medications: memberData.medications || '',
        id_proof_type: memberData.id_proof_type || 'aadhar',
        id_proof_number: memberData.id_proof_number || '',
        member_app_id: memberData.member_app_id || '',
      });
      
      if (memberData.current_membership) {
        const amountPaid = memberData.current_membership.amount_paid || 0;
        const discountApplied = memberData.current_membership.discount_applied || 0;
        
        setPaymentEditData({
          amount_paid: amountPaid.toString(),
          discount_applied: discountApplied.toString(),
          payment_method: 'cash',
          payment_date: toDateInputValue(memberData.current_membership.payment_date || memberData.current_membership.last_payment_date),
          notes: memberData.current_membership.notes || '',
        });
        
        setMembershipEditData({
          plan_id: memberData.current_membership.plan_id?.toString() || '',
          start_date: memberData.current_membership.start_date || '',
          end_date: memberData.current_membership.end_date || '',
          status: memberData.current_membership.status || 'active',
          amount_paid: memberData.current_membership.amount_paid !== undefined ? memberData.current_membership.amount_paid.toString() : '',
          discount_applied: memberData.current_membership.discount_applied !== undefined ? memberData.current_membership.discount_applied.toString() : '',
        });
      }
    } catch (error) {
      console.error('Error fetching member details:', error);
      if (error.response?.status === 404) {
        toast.error('Member not found');
        onClose();
      } else if (!member) {
        toast.error('Failed to load member details');
      }
    } finally {
      setLoading(false);
    }
  }, [memberId, member, onClose]);

  const fetchPlans = useCallback(async () => {
    try {
      setLoadingPlans(true);
      const response = await api.get('/gym/plans');
      setPlans(response.data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
      setPlans([]);
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  const fetchComments = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingComments(true);
      const response = await api.get(`/gym/members/${memberId}/comments`);
      setComments(response.data || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
      setComments([]);
    } finally {
      setLoadingComments(false);
    }
  }, [memberId]);

  const fetchPayments = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingPayments(true);
      const response = await api.get(`/gym/payments?member_id=${memberId}&limit=100`);
      setPayments(response.data || []);
    } catch (error) {
      console.error('Error fetching payments:', error);
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  }, [memberId]);

  const fetchBalanceDetails = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingBalance(true);
      const response = await api.get(`/gym/members/${memberId}/balance`);
      setBalanceDetails(response.data);
    } catch (error) {
      console.error('Error fetching balance details:', error);
      setBalanceDetails(null);
    } finally {
      setLoadingBalance(false);
    }
  }, [memberId]);

  const fetchMembershipHistory = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      const response = await api.get(`/gym/members/${memberId}`);
      const memberData = response.data;
      setMembershipHistory(memberData.memberships || []);
    } catch (error) {
      console.error('Error fetching membership history:', error);
      setMembershipHistory([]);
    }
  }, [memberId]);

  const fetchAttendanceHistory = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingAttendance(true);
      const response = await api.get(`/attendance/members/${memberId}/history`);
      setAttendanceHistory(response.data || []);
    } catch (error) {
      console.error('Error fetching attendance history:', error);
      setAttendanceHistory([]);
    } finally {
      setLoadingAttendance(false);
    }
  }, [memberId]);

  // ===== FETCH PT SESSIONS WITH STATUS UPDATE =====
  const fetchPtSessions = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingPt(true);
      const response = await api.get(`/gym/members/${memberId}/personal-training`);
      const sessions = response.data || [];
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      for (const session of sessions) {
        if (session.status !== 'cancelled' && session.status !== 'completed') {
          const endDate = session.end_date ? new Date(session.end_date) : null;
          const startDate = session.start_date ? new Date(session.start_date) : null;
          
          let newStatus = null;
          
          if (endDate && endDate < today) {
            newStatus = 'expired';
          } else if (startDate && startDate > today) {
            newStatus = 'upcoming';
          } else if (startDate && startDate <= today && endDate && endDate >= today) {
            newStatus = 'active';
          }
          
          if (newStatus && newStatus !== session.status) {
            session.status = newStatus;
            if (!isReadOnlyProfile) {
              api.post(`/gym/pt/personal-training/${session.id}/update-status`, {
                status: newStatus
              }).catch((err) => {
                console.error(`Failed to update PT session ${session.id}:`, err);
              });
            }
          }
        }
      }
      
      setPtSessions(sessions);
    } catch (error) {
      console.error('Error fetching PT sessions:', error);
      setPtSessions([]);
    } finally {
      setLoadingPt(false);
    }
  }, [memberId]);

  const fetchFreezeHistory = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingFreezes(true);
      const response = await api.get(`/gym/members/${memberId}/freezes`);
      setFreezeHistory(response.data || []);
    } catch (error) {
      console.error('Error fetching freeze history:', error);
      setFreezeHistory([]);
    } finally {
      setLoadingFreezes(false);
    }
  }, [memberId]);

  // ===== TRANSFER HISTORY FETCH =====
  const fetchTransfers = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingTransfers(true);
      const data = await getMemberTransfers(memberId);
      setTransfers(data || []);
    } catch (error) {
      console.error('Error fetching transfers:', error);
      setTransfers([]);
    } finally {
      setLoadingTransfers(false);
    }
  }, [memberId]);

  // ===== ADD-ONS FUNCTIONS =====
  const fetchMemberAddons = useCallback(async () => {
    if (!memberId || memberId === 'undefined') return;
    try {
      setLoadingAddons(true);
      const response = await api.get(`/gym/members/${memberId}/addons`);
      setMemberAddons(response.data || []);
    } catch (error) {
      console.error('Error fetching addons:', error);
      setMemberAddons([]);
    } finally {
      setLoadingAddons(false);
    }
  }, [memberId]);

  const getAddonStatusBadge = (status) => {
    const statusConfig = {
      active: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      expired: { color: 'bg-yellow-100 text-yellow-700', icon: AlertCircle },
      cancelled: { color: 'bg-red-100 text-red-700', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig.active;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="h-3 w-3" />
        {status?.charAt(0).toUpperCase() + status?.slice(1) || 'Active'}
      </span>
    );
  };

  const handlePayAddon = (addon) => {
    if (!guardProfileAction('create_payment')) return;
    setSelectedAddonForPayment(addon);
    setAddonPaymentAmount('');
    setAddonPaymentMethod('cash');
    setAddonPaymentNotes('');
    setShowAddonPaymentModal(true);
  };

  const handleAddonPaymentSubmit = async (e) => {
    e.preventDefault();
    
    const amount = parseFloat(addonPaymentAmount);
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }
    
    if (amount > selectedAddonForPayment.balance_due) {
      toast.error(`Amount cannot exceed balance due of ${formatCurrency(selectedAddonForPayment.balance_due)}`);
      return;
    }
    
    setPayingAddon(true);
    try {
      const response = await api.post(
        `/gym/members/${memberId}/addons/${selectedAddonForPayment.id}/pay`,
        {
          amount: amount,
          payment_method: addonPaymentMethod,
          notes: addonPaymentNotes
        }
      );
      
      toast.success(response.data.message);
      setShowAddonPaymentModal(false);
      setSelectedAddonForPayment(null);
      setAddonPaymentAmount('');
      setAddonPaymentNotes('');
      
      await fetchMemberAddons();
      await fetchPayments();
      await fetchBalanceDetails();
      if (onUpdate) onUpdate();
      
    } catch (error) {
      console.error('Error making addon payment:', error);
      toast.error(error.response?.data?.detail || 'Failed to make payment');
    } finally {
      setPayingAddon(false);
    }
  };

  // ===== IMAGE UPDATE HANDLER =====
  const handleImageUpdated = (newPhotoUrl) => {
    if (member) {
      setMember(prev => ({
        ...prev,
        profile_image: newPhotoUrl
      }));
    }
    fetchMemberDetails();
  };

  const parseSessionDays = (sessionDays) => {
    if (!sessionDays) return [];
    if (Array.isArray(sessionDays)) return sessionDays;
    if (typeof sessionDays === 'string') {
      try {
        const parsed = JSON.parse(sessionDays);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  // ===== TOGGLE DEVICE ACCESS =====
  const handleToggleDeviceAccess = async () => {
    if (!guardProfileAction('sync_to_device')) return;
    if (!member?.device_user_id) {
      toast.error('Member is not synced to device yet. Please sync first.');
      return;
    }
  
    setTogglingAccess(true);
    try {
      const currentIsActive = member.is_device_active !== false;
      const action = currentIsActive ? 'deactivate' : 'activate';
      
      console.log(`🔄 Toggling device access: ${action} for member ${member.id}`);
      
      const response = await api.post(`/gym/members/${memberId}/toggle-device-access`, {
        action: action,
        device_user_id: member.device_user_id
      });
  
      console.log('📥 Toggle response:', response.data);
  
      if (response.data.success) {
        const newIsActive = response.data.is_active;
        setMember(prev => ({
          ...prev,
          is_device_active: newIsActive,
          device_user_id: response.data.device_user_id || prev.device_user_id
        }));
        
        toast.success(response.data.message || `Access ${newIsActive ? 'activated' : 'deactivated'} successfully`);
        
        await fetchMemberDetails();
        if (onUpdate) onUpdate();
      } else {
        toast.error(response.data.message || 'Failed to toggle device access');
      }
    } catch (error) {
      console.error('Error toggling device access:', error);
      toast.error(error.response?.data?.detail || 'Failed to toggle device access');
    } finally {
      setTogglingAccess(false);
    }
  };

  // ===== FREEZE FUNCTIONS =====
  const handleFreezeSubmit = async (e) => {
    e.preventDefault();
    if (!guardProfileAction('edit_member')) return;
    
    if (!member?.current_membership) {
      toast.error('No active membership to freeze');
      return;
    }

    const today = getIstTodayKey();
    const ongoingFreeze = freezeHistory.find((f) => {
      if (f.status !== 'active') return false;
      const endKey = getIstDateKey(f.end_date);
      return !endKey || endKey >= today;
    });
    if (ongoingFreeze) {
      toast.error(
        `Membership is already frozen (${formatDate(ongoingFreeze.start_date)} – ${formatDate(ongoingFreeze.end_date)}). Please cancel the active freeze or wait until it ends before freezing again.`,
        { duration: 5000 }
      );
      return;
    }

    if (!freezeStartDate || !freezeEndDate) {
      toast.error('Please select both start and end dates');
      return;
    }

    if (freezeStartDate < today) {
      toast.error('Start date cannot be in the past');
      return;
    }

    if (freezeEndDate <= freezeStartDate) {
      toast.error('End date must be after start date');
      return;
    }

    setFreezing(true);
    try {
      const freezeData = {
        membership_id: member.current_membership.id,
        freeze_type: freezeType,
        start_date: freezeStartDate,
        end_date: freezeEndDate,
        notes: freezeNotes || null
      };

      const response = await api.post('/gym/memberships/freeze', freezeData);
      
      const freezeDays = Math.round((new Date(freezeEndDate) - new Date(freezeStartDate)) / (1000 * 60 * 60 * 24));
      
      toast.success(`✅ Membership frozen for ${freezeDays} days!`);
      toast.success(`📅 Membership extended to ${formatDate(response.data.new_end_date)}`);
      
      setFreezeStartDate('');
      setFreezeEndDate('');
      setFreezeNotes('');
      setFreezeType('regular');
      setShowFreezeModal(false);
      
      await fetchMemberDetails();
      await fetchMembershipHistory();
      await fetchFreezeHistory();
      if (onUpdate) onUpdate();
      
    } catch (error) {
      console.error('Freeze error:', error);
      const detail = error.response?.data?.detail;
      const errorMsg = typeof detail === 'string'
        ? detail
        : (detail?.message || 'Failed to freeze membership');
      toast.error(errorMsg, { duration: 5000 });
    } finally {
      setFreezing(false);
    }
  };

  const handleCancelFreeze = async (freezeId) => {
    if (!guardProfileAction('edit_member')) return;
    if (!window.confirm('Are you sure you want to cancel this freeze? The membership end date will be reverted.')) {
      return;
    }

    setCancellingFreeze(freezeId);
    try {
      const response = await api.put(`/gym/freezes/${freezeId}`, {
        status: 'cancelled'
      });
      
      toast.success('Freeze cancelled successfully! Membership end date has been reverted.');
      
      await fetchFreezeHistory();
      await fetchMemberDetails();
      await fetchMembershipHistory();
      if (onUpdate) onUpdate();
      
    } catch (error) {
      console.error('Error cancelling freeze:', error);
      toast.error(error.response?.data?.detail || 'Failed to cancel freeze');
    } finally {
      setCancellingFreeze(null);
    }
  };

  // ===== EDIT FUNCTIONS =====
  const handleEditClick = () => {
    if (!guardProfileAction('edit_member')) return;
    setIsEditing(true);
    if (member) {
      setEditFormData({
        full_name: member.full_name || '',
        email: member.email || '',
        phone: member.phone || '',
        address: member.address || '',
        date_of_birth: member.date_of_birth || '',
        gender: member.gender || 'male',
        emergency_contact_name: member.emergency_contact_name || '',
        emergency_contact_phone: member.emergency_contact_phone || '',
        medical_conditions: member.medical_conditions || '',
        allergies: member.allergies || '',
        medications: member.medications || '',
        id_proof_type: member.id_proof_type || 'aadhar',
        id_proof_number: member.id_proof_number || '',
        member_app_id: member.member_app_id || '',
      });
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    
    if (!editFormData.full_name.trim()) {
      toast.error('Full name is required');
      return;
    }
    if (!editFormData.phone.trim()) {
      toast.error('Phone number is required');
      return;
    }
    if (!/^[+]?[\d\s\-]{7,15}$/.test(editFormData.phone.trim())) {
      toast.error('Enter a valid phone number');
      return;
    }

    setSavingEdit(true);
    try {
      const updateData = {};
      for (const key of Object.keys(editFormData)) {
        if (editFormData[key] !== member[key]) {
          updateData[key] = editFormData[key] || null;
        }
      }

      if (Object.keys(updateData).length === 0) {
        toast.info('No changes to save');
        setIsEditing(false);
        setSavingEdit(false);
        return;
      }

      await api.put(`/gym/members/${memberId}`, updateData);
      
      toast.success('Member details updated successfully!');
      await fetchMemberDetails();
      if (onUpdate) onUpdate();
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating member:', error);
      toast.error(error.response?.data?.detail || 'Failed to update member details');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleEditCancel = () => {
    setIsEditing(false);
    if (member) {
      setEditFormData({
        full_name: member.full_name || '',
        email: member.email || '',
        phone: member.phone || '',
        address: member.address || '',
        date_of_birth: member.date_of_birth || '',
        gender: member.gender || 'male',
        emergency_contact_name: member.emergency_contact_name || '',
        emergency_contact_phone: member.emergency_contact_phone || '',
        medical_conditions: member.medical_conditions || '',
        allergies: member.allergies || '',
        medications: member.medications || '',
        id_proof_type: member.id_proof_type || 'aadhar',
        id_proof_number: member.id_proof_number || '',
        member_app_id: member.member_app_id || '',
      });
    }
  };

  const handleEditPaymentClick = () => {
    if (!guardProfileAction('edit_member', 'create_payment')) return;
    if (member?.current_membership) {
      const curr = member.current_membership;
      const amountPaid = curr.amount_paid || 0;
      const discountApplied = curr.discount_applied || 0;
      
      const memPayment = payments?.find(p => p.membership_id === curr.id) || payments?.[0];
      const activePayDate = curr.payment_date || curr.last_payment_date || memPayment?.payment_date;
      
      setPaymentEditData({
        payment_id: memPayment?.id || null,
        amount_paid: amountPaid.toString(),
        discount_applied: discountApplied.toString(),
        payment_method: memPayment?.payment_method || 'cash',
        payment_date: toDateInputValue(activePayDate) || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
        notes: curr.notes || '',
      });
      setPaymentError(null);
      setIsEditingPayment(true);
    } else {
      toast.error('No active membership to edit');
    }
  };

  const handlePaymentEditChange = (e) => {
    const { name, value } = e.target;
    setPaymentEditData(prev => ({ ...prev, [name]: value }));
    if (paymentError) setPaymentError(null);
  };

  const validatePaymentEdit = () => {
    const planPrice = member?.current_membership?.plan?.price || 0;
    const discountApplied = parseFloat(paymentEditData.discount_applied) || 0;
    const amountPaid = parseFloat(paymentEditData.amount_paid) || 0;
    const finalPrice = Math.max(0, planPrice - discountApplied);
    
    if (amountPaid < 0) {
      setPaymentError('Amount paid cannot be negative');
      return false;
    }
    if (amountPaid > finalPrice) {
      setPaymentError(`Amount paid cannot exceed final price of ${formatCurrency(finalPrice)}`);
      return false;
    }
    if (discountApplied < 0) {
      setPaymentError('Discount cannot be negative');
      return false;
    }
    if (discountApplied > planPrice) {
      setPaymentError(`Discount cannot exceed plan price of ${formatCurrency(planPrice)}`);
      return false;
    }
    if (!paymentEditData.payment_date) {
      setPaymentError('Please select a payment date');
      return false;
    }
    return true;
  };

  const handlePaymentEditSubmit = async (e) => {
    e.preventDefault();
    
    if (!member?.current_membership) {
      toast.error('No active membership to update');
      return;
    }

    if (!validatePaymentEdit()) {
      return;
    }

    setSavingPayment(true);
    try {
      const membershipId = member.current_membership.id;
      const discountApplied = parseFloat(paymentEditData.discount_applied) || 0;
      const amountPaid = parseFloat(paymentEditData.amount_paid) || 0;
      const chosenPaymentDate = paymentEditData.payment_date;

      const payload = {
        payment_id: paymentEditData.payment_id || undefined,
        amount_paid: amountPaid,
        discount_applied: discountApplied,
        notes: paymentEditData.notes || '',
        payment_method: paymentEditData.payment_method || 'cash',
        payment_date: chosenPaymentDate || undefined,
      };
      
      const res = await api.put(`/gym/memberships/${membershipId}/payment`, payload);

      toast.success('Payment details updated successfully!');
      setIsEditingPayment(false);

      const returnedPayDate = chosenPaymentDate || res.data?.payment_date || res.data?.last_payment_date;

      // Update local member state immediately so that the edited payment date shows right away
      setMember(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          current_membership: prev.current_membership ? {
            ...prev.current_membership,
            amount_paid: amountPaid,
            discount_applied: discountApplied,
            payment_date: returnedPayDate,
            last_payment_date: returnedPayDate,
            payment_status: res.data?.payment_status || prev.current_membership.payment_status,
            balance_due: res.data?.balance_due !== undefined ? res.data.balance_due : prev.current_membership.balance_due
          } : prev.current_membership
        };
      });

      // Update matching payment in payments state
      setPayments(prev => {
        if (!Array.isArray(prev) || prev.length === 0) return prev;
        return prev.map(p => {
          if ((paymentEditData.payment_id && p.id === paymentEditData.payment_id) || (!paymentEditData.payment_id && p.membership_id === membershipId)) {
            return {
              ...p,
              amount: amountPaid,
              payment_method: payload.payment_method,
              payment_date: returnedPayDate,
              notes: payload.notes
            };
          }
          return p;
        });
      });

      await Promise.all([
        fetchMemberDetails(),
        fetchPayments(),
        fetchBalanceDetails(),
      ]);

      window.dispatchEvent(new CustomEvent('paymentUpdated'));
      window.dispatchEvent(new CustomEvent('paymentAdded'));
      if (onUpdate) onUpdate();
      
    } catch (error) {
      console.error('Error updating payment:', error);
      const errorMessage = error.response?.data?.detail || 'Failed to update payment details';
      toast.error(errorMessage);
    } finally {
      setSavingPayment(false);
      setPaymentEditData(prev => ({ ...prev, payment_id: null }));
    }
  };

  const handlePaymentEditCancel = () => {
    setIsEditingPayment(false);
    setPaymentError(null);
    setPaymentEditData(prev => ({ ...prev, payment_id: null }));
  };

  const handleDeletePayment = async (paymentId, paymentAmount) => {
    if (!guardProfileAction('delete_payment')) return;
    if (!window.confirm(`Are you sure you want to delete this payment of ${formatCurrency(paymentAmount)}?`)) {
      return;
    }
    try {
      toast.loading('Deleting payment...', { id: 'delete-payment' });
      await api.delete(`/gym/payments/${paymentId}`);
      toast.dismiss('delete-payment');
      toast.success('Payment deleted successfully');
      
      await Promise.all([
        fetchMemberDetails(),
        fetchPayments(),
        fetchBalanceDetails(),
      ]);
      window.dispatchEvent(new CustomEvent('paymentUpdated'));
      window.dispatchEvent(new CustomEvent('paymentAdded'));
      if (onUpdate) onUpdate();
    } catch (err) {
      toast.dismiss('delete-payment');
      console.error('Error deleting payment:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete payment');
    }
  };

  const getIstTodayKey = () =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

  const getIstDateKey = (value) => {
    if (!value) return '';
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      return value.trim();
    }
    const parsed = parseUtcDate(value);
    if (!parsed || isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
  };

  const refreshAfterMembershipChange = async () => {
    await Promise.all([
      fetchMemberDetails(),
      fetchMembershipHistory(),
      fetchPayments(),
      fetchBalanceDetails(),
    ]);
    window.dispatchEvent(new CustomEvent('paymentUpdated'));
    window.dispatchEvent(new CustomEvent('memberUpdated'));
    if (onUpdate) onUpdate();
  };

  const handleDeleteMembership = async (membership) => {
    if (!guardProfileAction('edit_member')) return;
    if (!membership?.id) return;
    const planName = membership.plan?.name || 'Membership Plan';
    const dateRange = `${formatDate(membership.start_date)} – ${formatDate(membership.end_date)}`;
    const todayKey = getIstTodayKey();
    const candidateNext = membership.status === 'active'
      ? membershipHistory.find(
          (m) =>
            m.id !== membership.id &&
            m.status !== 'cancelled' &&
            (!m.end_date || getIstDateKey(m.end_date) >= todayKey)
        )
      : null;

    let confirmMsg = `Remove "${planName}" (${dateRange}, Paid: ${formatCurrency(membership.amount_paid || 0)}, Balance: ${formatCurrency(membership.balance_due || 0)}) from membership history?`;
    if (candidateNext) {
      confirmMsg += `\n\nThe previous valid plan ("${candidateNext.plan?.name || 'Plan'}", ${formatDate(candidateNext.start_date)} – ${formatDate(candidateNext.end_date)}, Paid: ${formatCurrency(candidateNext.amount_paid || 0)}) will automatically be restored as Active.`;
    }
    if (Number(membership.amount_paid || 0) > 0) {
      confirmMsg += `\n\nWarning: Any payment records directly linked to this plan entry will also be removed.`;
    }

    if (!window.confirm(confirmMsg)) return;

    setDeletingMembershipId(membership.id);
    try {
      const res = await api.delete(`/gym/memberships/${membership.id}?activate_previous=true`);
      toast.success(res.data?.message || 'Plan entry removed successfully');
      await refreshAfterMembershipChange();
    } catch (err) {
      console.error('Error removing membership:', err);
      toast.error(err.response?.data?.detail || 'Failed to remove plan entry');
    } finally {
      setDeletingMembershipId(null);
    }
  };

  const handleActivateMembership = async (membership) => {
    if (!guardProfileAction('edit_member')) return;
    if (!membership?.id) return;
    const planName = membership.plan?.name || 'Membership Plan';
    const dateRange = `${formatDate(membership.start_date)} – ${formatDate(membership.end_date)}`;
    if (!window.confirm(`Make "${planName}" (${dateRange}) the Active plan for this member?`)) {
      return;
    }

    setActivatingMembershipId(membership.id);
    try {
      const res = await api.post(`/gym/memberships/${membership.id}/activate`);
      toast.success(res.data?.message || 'Plan activated successfully');
      await refreshAfterMembershipChange();
    } catch (err) {
      console.error('Error activating membership:', err);
      toast.error(err.response?.data?.detail || 'Failed to activate plan');
    } finally {
      setActivatingMembershipId(null);
    }
  };

  // ===== MEMBERSHIP EDIT FUNCTIONS =====
  const handleEditMembershipClick = () => {
    if (!guardProfileAction('edit_member')) return;
    if (plans.length === 0) {
      fetchPlans();
    }
    if (member?.current_membership) {
      const todayStr = new Date().toISOString().split('T')[0];
      const curr = member.current_membership;
      const isPastOrExpired = curr.status === 'expired' || curr.status === 'cancelled' ||
                              (curr.end_date && curr.end_date < todayStr);
      setMembershipEditData({
        plan_id: curr.plan_id?.toString() || '',
        start_date: isPastOrExpired ? todayStr : (curr.start_date || todayStr),
        end_date: curr.end_date || '',
        status: isPastOrExpired ? 'active' : (curr.status || 'active'),
        amount_paid: curr.amount_paid !== undefined ? curr.amount_paid.toString() : '',
        discount_applied: curr.discount_applied !== undefined ? curr.discount_applied.toString() : '',
      });
      setIsEditingMembership(true);
    } else {
      toast.error('No active membership to edit');
    }
  };

  // ===== AUTO-CALCULATE END DATE WHEN PLAN OR START DATE CHANGES =====
  useEffect(() => {
    if (membershipEditData.plan_id && membershipEditData.start_date) {
      const selectedPlan = plans.find(p => p.id.toString() === membershipEditData.plan_id);
      if (selectedPlan && selectedPlan.duration_days) {
        const [y, m, d] = membershipEditData.start_date.split('-').map(Number);
        const endDate = new Date(y, m - 1, d + Math.max(0, selectedPlan.duration_days - 1));
        const yyyy = endDate.getFullYear();
        const mm = String(endDate.getMonth() + 1).padStart(2, '0');
        const dd = String(endDate.getDate()).padStart(2, '0');
        const endDateStr = `${yyyy}-${mm}-${dd}`;
        
        const todayStr = new Date().toISOString().split('T')[0];
        setMembershipEditData(prev => {
          const updates = {};
          if (endDateStr !== prev.end_date) {
            updates.end_date = endDateStr;
          }
          if (endDateStr >= todayStr && (prev.status === 'expired' || prev.status === 'inactive')) {
            updates.status = 'active';
          }
          return Object.keys(updates).length > 0 ? { ...prev, ...updates } : prev;
        });
      }
    }
  }, [membershipEditData.plan_id, membershipEditData.start_date, plans]);

  const handleMembershipEditChange = (e) => {
    const { name, value } = e.target;
    setMembershipEditData(prev => ({ ...prev, [name]: value }));
  };

  const handleMembershipEditSubmit = async (e) => {
    e.preventDefault();
    
    if (!member?.current_membership) {
      toast.error('No active membership to update');
      return;
    }

    if (!membershipEditData.plan_id) {
      toast.error('Please select a plan');
      return;
    }

    if (!membershipEditData.start_date) {
      toast.error('Please select a start date');
      return;
    }

    if (!membershipEditData.end_date) {
      toast.error('Please select an end date');
      return;
    }

    const startDate = new Date(membershipEditData.start_date);
    const endDate = new Date(membershipEditData.end_date);
    
    if (endDate <= startDate) {
      toast.error('End date must be after start date');
      return;
    }

    setSavingMembership(true);
    try {
      const membershipId = member.current_membership.id;
      const payload = {
        plan_id: parseInt(membershipEditData.plan_id),
        start_date: membershipEditData.start_date,
        end_date: membershipEditData.end_date,
        status: membershipEditData.status,
        amount_paid: membershipEditData.amount_paid !== '' ? parseFloat(membershipEditData.amount_paid) : undefined,
        discount_applied: membershipEditData.discount_applied !== '' ? parseFloat(membershipEditData.discount_applied) : undefined,
      };
      
      const response = await api.put(`/gym/memberships/${membershipId}`, payload);
      const planChange = response?.data?.plan_change;

      if (planChange && planChange.refund_amount > 0) {
        toast.success(
          `Plan downgraded to ${planChange.new_plan_name}. Refunded ${formatCurrency(planChange.refund_amount)} — paid amount adjusted to ${formatCurrency(planChange.new_plan_price)}.`,
          { duration: 6000 }
        );
      } else if (planChange && planChange.extra_due > 0) {
        toast.success(
          `Plan upgraded to ${planChange.new_plan_name}. ${formatCurrency(planChange.extra_due)} remaining to collect (balance due updated).`,
          { duration: 6000 }
        );
      } else {
        toast.success('Membership details updated successfully!');
      }
      setIsEditingMembership(false);
      
      const todayStr = new Date().toISOString().split('T')[0];
      const isNowActive = payload.status === 'active' || (!payload.status && payload.end_date >= todayStr);
      if (isNowActive) {
        setMember(prev => prev ? ({
          ...prev,
          is_active: true,
          status: 'active',
          current_membership: {
            ...prev.current_membership,
            ...response.data,
            status: 'active'
          }
        }) : prev);
      }

      window.dispatchEvent(new CustomEvent('paymentUpdated'));
      window.dispatchEvent(new CustomEvent('paymentAdded'));
      window.dispatchEvent(new CustomEvent('memberUpdated', { detail: { memberId } }));

      await Promise.all([
        fetchMemberDetails(),
        fetchMembershipHistory(),
        fetchBalanceDetails(),
        fetchPayments(),
      ]);
      
      if (onUpdate) {
        onUpdate();
      }
      
      try {
        window.dispatchEvent(new CustomEvent('refreshDashboard'));
        console.log('📊 Dashboard refresh triggered');
      } catch (refreshError) {
        console.warn('Could not trigger dashboard refresh:', refreshError);
      }
      
    } catch (error) {
      console.error('Error updating membership:', error);
      const errorMessage = error.response?.data?.detail || 'Failed to update membership details';
      toast.error(errorMessage);
    } finally {
      setSavingMembership(false);
    }
  };

  const handleMembershipEditCancel = () => {
    setIsEditingMembership(false);
  };

  // ===== COMMENT FUNCTIONS WITH CATEGORY =====
  const handleAddComment = async () => {
    if (!guardProfileAction()) return;
    if (!newComment.trim()) {
      toast.error('Please enter a comment');
      return;
    }

    setSubmitting(true);
    try {
      const activeCategory = selectedCategory || commentFilter || 'general';
      const categoryLabel = COMMENT_CATEGORIES[activeCategory]?.label || 'General';
      const trimmedText = newComment.trim();
      const commentWithCategory = /^\[[^\]]+\]\s*/.test(trimmedText)
        ? trimmedText
        : `[${categoryLabel}] ${trimmedText}`;
      
      const response = await api.post(`/gym/members/${memberId}/comments`, { 
        comment: commentWithCategory 
      });
      
      toast.success(`Comment added in "${categoryLabel}" category!`);
      setNewComment('');
      if (commentFilter) {
        setSelectedCategory(commentFilter);
      } else {
        setSelectedCategory('general');
      }
      setComments(prev => [response.data, ...prev]);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error adding comment:', error);
      toast.error(error.response?.data?.detail || 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const detectCategoryFromComment = (commentText) => {
    if (!commentText) return 'general';
    
    const match = commentText.match(/^\[([^\]]+)\]\s*/);
    if (match) {
      const raw = match[1].trim().toLowerCase().replace(/[\s-_]+/g, '');
      for (const [key, config] of Object.entries(COMMENT_CATEGORIES)) {
        const normKey = key.toLowerCase().replace(/[\s-_]+/g, '');
        const normLabel = (config.label || '').toLowerCase().replace(/[\s-_]+/g, '');
        if (normKey === raw || normLabel === raw) {
          return key;
        }
      }
    }
    return 'general';
  };

  const cleanCommentText = (commentText) => {
    if (!commentText) return '';
    const match = commentText.match(/^\[[^\]]+\]\s*/);
    if (match) {
      return commentText.substring(match[0].length) || commentText;
    }
    return commentText;
  };

  const handleDeleteComment = async (commentId) => {
    if (!guardProfileAction()) return;
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    setDeletingComment(commentId);
    try {
      await api.delete(`/gym/members/${memberId}/comments/${commentId}`);
      toast.success('Comment deleted successfully');
      setComments(prev => prev.filter(c => c.id !== commentId));
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error(error.response?.data?.detail || 'Failed to delete comment');
    } finally {
      setDeletingComment(null);
    }
  };

  const getFilteredComments = () => {
    if (!commentFilter) return comments;
    return comments.filter(comment => {
      const category = detectCategoryFromComment(comment.comment);
      return category === commentFilter;
    });
  };

  const getCommentCounts = () => {
    const counts = { total: comments.length };
    Object.keys(COMMENT_CATEGORIES).forEach(key => {
      counts[key] = comments.filter(c => detectCategoryFromComment(c.comment) === key).length;
    });
    return counts;
  };

  const filteredComments = getFilteredComments();
  const commentCounts = getCommentCounts();

  const formatDateTime = (dt) => {
    const d = parseUtcDate(dt);
    if (!d || isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDate = (dt) => {
    if (!dt) return '—';
    try {
      let date;
      if (typeof dt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dt.trim())) {
        const [y, m, d] = dt.trim().split('-').map(Number);
        date = new Date(y, m - 1, d, 12, 0, 0);
      } else {
        date = parseUtcDate(dt);
      }
      if (!date || isNaN(date.getTime())) return '—';
      return date.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return '—';
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      inactive: { color: 'bg-gray-100 text-gray-500', icon: XCircle },
      expired: { color: 'bg-red-100 text-red-700', icon: AlertCircle },
      pending: { color: 'bg-yellow-100 text-yellow-700', icon: Clock },
      transferred: { color: 'bg-indigo-100 text-indigo-700', icon: ArrowRight },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${config.color}`}>
        <Icon className="h-3 w-3" />
        {status?.charAt(0).toUpperCase() + status?.slice(1) || 'Unknown'}
      </span>
    );
  };

  const getPaymentStatusBadge = (status) => {
    const statusConfig = {
      paid: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      pending: { color: 'bg-yellow-100 text-yellow-700', icon: Clock },
      overdue: { color: 'bg-red-100 text-red-700', icon: AlertCircle },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    const label = status ? (status.charAt(0).toUpperCase() + status.slice(1)) : 'Pending';
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${config.color}`}>
        <Icon className="h-3 w-3" />
        {label}
      </span>
    );
  };

  const getFreezeStatusBadge = (status) => {
    const statusConfig = {
      active: { color: 'bg-blue-100 text-blue-700', icon: Snowflake },
      expired: { color: 'bg-gray-100 text-gray-500', icon: Clock },
      cancelled: { color: 'bg-red-100 text-red-700', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig.active;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${config.color}`}>
        <Icon className="h-3 w-3" />
        {status?.charAt(0).toUpperCase() + status?.slice(1) || 'Active'}
      </span>
    );
  };

  // ===== Get payment summary =====
  const getPaymentSummary = () => {
    const membership = member?.current_membership;
    if (!membership) return null;
    
    const planPrice = membership.plan?.price || 0;
    const discountApplied = membership.discount_applied || 0;
    const amountPaid = membership.amount_paid || 0;
    const finalPrice = Math.max(0, planPrice - discountApplied);
    const balanceDue = Math.max(0, finalPrice - amountPaid);
    
    let discountPercentage = 0;
    if (planPrice > 0 && discountApplied > 0) {
      discountPercentage = Math.round((discountApplied / planPrice) * 100);
    }
    
    return {
      planPrice,
      discountApplied,
      amountPaid,
      finalPrice,
      balanceDue,
      discountPercentage,
      hasDiscount: discountApplied > 0,
    };
  };

  // ===== Get member status consistently =====
  const getMemberStatus = () => {
    if (!member) return 'inactive';
    if (member.is_active === true || member.is_active === 1 || member.is_active === 'true') {
      return 'active';
    }
    const curr = member.current_membership;
    if (curr && curr.status === 'active') {
      const todayStr = new Date().toISOString().split('T')[0];
      const endDateStr = typeof curr.end_date === 'string' ? curr.end_date.split('T')[0] : '';
      if (!endDateStr || endDateStr >= todayStr) {
        return 'active';
      }
    }
    return 'inactive';
  };

  // ============================================================
  // Determine device access status with proper priority
  // ============================================================
  const getDeviceAccessStatus = () => {
    if (!member?.device_user_id) {
      return {
        label: 'No Access',
        color: 'bg-gray-100 text-gray-500 border-gray-200',
        icon: XCircle,
        canToggle: false,
        reason: 'Not synced to device',
      };
    }

    const hasActiveMembership = !!member?.current_membership &&
      member.current_membership.status === 'active' &&
      (() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endDate = member.current_membership.end_date
          ? new Date(member.current_membership.end_date)
          : null;
        if (!endDate) return false;
        endDate.setHours(0, 0, 0, 0);
        return today <= endDate;
      })();

    if (!hasActiveMembership) {
      return {
        label: 'Access Denied',
        color: 'bg-red-100 text-red-700 border-red-200',
        icon: XCircle,
        canToggle: true,
        reason: 'No active membership',
      };
    }

    const isDeviceActive = member.is_device_active !== false;
    if (!isDeviceActive) {
      return {
        label: 'Access Denied',
        color: 'bg-red-100 text-red-700 border-red-200',
        icon: XCircle,
        canToggle: true,
        reason: 'Manually blocked',
      };
    }

    return {
      label: 'Access Allowed',
      color: 'bg-green-100 text-green-700 border-green-200',
      icon: CheckCircle,
      canToggle: true,
      reason: 'Active plan + synced',
    };
  };

  // ============================================================
  // EFFECTS
  // ============================================================
  useEffect(() => {
    const isValidMemberId =
      memberId !== null &&
      memberId !== undefined &&
      memberId !== 'undefined' &&
      memberId !== '' &&
      !Number.isNaN(Number(memberId));

    if (!isValidMemberId) {
      console.warn('MemberProfileModal: skipped fetch, invalid memberId:', memberId);
      setLoading(false);
      return;
    }

    // Fetch detailed member record and secondary data in parallel without blocking UI
    fetchMemberDetails();
    fetchPayments();
    fetchComments();
    fetchAttendanceHistory();
    fetchPtSessions();
    fetchFreezeHistory();
    fetchMemberAddons();
    fetchTransfers();
  }, [memberId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Automatically refresh payment details when payments are edited or added anywhere
  useEffect(() => {
    const handlePaymentChange = (e) => {
      const eventMemberId = e?.detail?.memberId;
      if (!eventMemberId || String(eventMemberId) === String(memberId)) {
        fetchMemberDetails();
        fetchPayments();
        fetchBalanceDetails();
      }
    };

    window.addEventListener('paymentUpdated', handlePaymentChange);
    window.addEventListener('paymentAdded', handlePaymentChange);

    return () => {
      window.removeEventListener('paymentUpdated', handlePaymentChange);
      window.removeEventListener('paymentAdded', handlePaymentChange);
    };
  }, [memberId, fetchMemberDetails, fetchPayments, fetchBalanceDetails]);

  useEffect(() => {
    const isValidMemberId =
      memberId !== null &&
      memberId !== undefined &&
      memberId !== 'undefined' &&
      memberId !== '' &&
      !Number.isNaN(Number(memberId));

    if (!isValidMemberId) {
      toast.error('No member selected');
      onClose();
    }
  }, [memberId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ===== CALCULATE CURRENT TOTAL PAID (Only current membership, addons, and PT) =====
  const calculateCurrentTotalPaid = useCallback(() => {
    let total = 0;
    
    if (member?.current_membership?.amount_paid) {
      total += parseFloat(member.current_membership.amount_paid) || 0;
    }
    
    if (memberAddons && memberAddons.length > 0) {
      memberAddons.forEach(addon => {
        if (addon.status !== 'cancelled' && addon.amount_paid) {
          total += parseFloat(addon.amount_paid) || 0;
        }
      });
    }
    
    if (ptSessions && ptSessions.length > 0) {
      ptSessions.forEach(session => {
        const status = getPtStatus(session);
        if (status.status !== 'cancelled' && status.status !== 'expired' && status.status !== 'completed') {
          if (session.amount_paid) {
            total += parseFloat(session.amount_paid) || 0;
          }
        }
      });
    }
    
    return total;
  }, [member, memberAddons, ptSessions]);

  const calculateCurrentPlanAmount = useCallback(() => {
    let total = 0;
    
    if (member?.current_membership?.plan?.price) {
      total += parseFloat(member.current_membership.plan.price) || 0;
    }
    
    if (memberAddons && memberAddons.length > 0) {
      memberAddons.forEach(addon => {
        if (addon.status !== 'cancelled' && addon.price) {
          total += parseFloat(addon.price) || 0;
        }
      });
    }
    
    if (ptSessions && ptSessions.length > 0) {
      ptSessions.forEach(session => {
        const status = getPtStatus(session);
        if (status.status !== 'cancelled' && status.status !== 'expired' && status.status !== 'completed') {
          if (session.total_amount) {
            total += parseFloat(session.total_amount) || 0;
          }
        }
      });
    }
    
    return total;
  }, [member, memberAddons, ptSessions]);

  const calculateCurrentBalanceDue = useCallback(() => {
    let totalBalance = 0;
    
    if (member?.current_membership) {
      const membership = member.current_membership;
      const planPrice = membership.plan?.price || 0;
      const discountApplied = membership.discount_applied || 0;
      const amountPaid = membership.amount_paid || 0;
      const finalPrice = Math.max(0, planPrice - discountApplied);
      const balanceDue = Math.max(0, finalPrice - amountPaid);
      totalBalance += balanceDue;
    }
    
    if (memberAddons && memberAddons.length > 0) {
      memberAddons.forEach(addon => {
        if (addon.status !== 'cancelled' && addon.balance_due) {
          totalBalance += parseFloat(addon.balance_due) || 0;
        }
      });
    }
    
    if (ptSessions && ptSessions.length > 0) {
      ptSessions.forEach(session => {
        const status = getPtStatus(session);
        if (status.status !== 'cancelled' && status.status !== 'expired' && status.status !== 'completed') {
          if (session.balance_due) {
            totalBalance += parseFloat(session.balance_due) || 0;
          }
        }
      });
    }
    
    return totalBalance;
  }, [member, memberAddons, ptSessions]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading member details...</p>
        </div>
      </div>
    );
  }

  if (!member) return null;

  const currentMembership = member.current_membership;
  const paymentSummary = getPaymentSummary();
  
  const totalPaid = calculateCurrentTotalPaid();
  const totalPlanAmount = calculateCurrentPlanAmount();
  const balanceDue = calculateCurrentBalanceDue();

  const activePtSessions = (ptSessions || []).filter((session) => {
    const st = getPtStatus(session).status;
    return st !== 'cancelled' && st !== 'expired' && st !== 'completed';
  });
  const activeAddons = (memberAddons || []).filter((addon) => addon.status !== 'cancelled');

  const membershipPlanPrice = parseFloat(currentMembership?.plan?.price) || 0;
  const membershipDiscount = parseFloat(currentMembership?.discount_applied) || 0;
  const membershipFinalPrice = Math.max(0, membershipPlanPrice - membershipDiscount);
  const membershipPaid = parseFloat(currentMembership?.amount_paid) || 0;
  const membershipBalanceDue = currentMembership
    ? Math.max(0, membershipFinalPrice - membershipPaid)
    : 0;

  const membershipRemainingDays = (() => {
    if (!currentMembership?.end_date) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(currentMembership.end_date);
    if (isNaN(end.getTime())) return null;
    end.setHours(0, 0, 0, 0);
    return Math.ceil((end - today) / (1000 * 60 * 60 * 24));
  })();

  const ptPlanTotal = activePtSessions.reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0);
  const ptPaidTotal = activePtSessions.reduce((sum, s) => sum + (parseFloat(s.amount_paid) || 0), 0);
  const ptBalanceTotal = activePtSessions.reduce((sum, s) => sum + (parseFloat(s.balance_due) || 0), 0);

  const addonPlanTotal = activeAddons.reduce((sum, a) => sum + (parseFloat(a.price) || 0), 0);
  const addonPaidTotal = activeAddons.reduce((sum, a) => sum + (parseFloat(a.amount_paid) || 0), 0);
  const addonBalanceTotal = activeAddons.reduce((sum, a) => sum + (parseFloat(a.balance_due) || 0), 0);

  const hasPtServices = activePtSessions.length > 0;
  const hasAddonServices = activeAddons.length > 0;
  const hasMultipleServices = hasPtServices || hasAddonServices;

  const profileImageUrl = getImageUrl(member.profile_image, member.full_name);
  const thumbnailImageUrl = getThumbnailUrl(member.profile_image, member.full_name);

  const freezeTodayKey = getIstTodayKey();
  const isFreezeCurrentlyActive = (freeze) => {
    if (!freeze || freeze.status !== 'active') return false;
    const endKey = getIstDateKey(freeze.end_date);
    return !endKey || endKey >= freezeTodayKey;
  };
  const getEffectiveFreezeStatus = (freeze) => {
    if (!freeze) return 'expired';
    if (freeze.status === 'active') {
      const endKey = getIstDateKey(freeze.end_date);
      if (endKey && endKey < freezeTodayKey) return 'expired';
    }
    return freeze.status;
  };
  const activeFreeze = freezeHistory.find(isFreezeCurrentlyActive);
  const hasActiveFreeze = !!activeFreeze;
  
  const memberStatus = getMemberStatus();
  
  const accessStatus = getDeviceAccessStatus();
  const AccessStatusIcon = accessStatus.icon;
  const canToggleAccess = accessStatus.canToggle;

  const isCurrentlyAllowed =
    accessStatus.label === 'Access Allowed' ||
    (member.device_user_id && member.is_device_active !== false);
  const toggleButtonLabel = isCurrentlyAllowed ? 'Block' : 'Allow';
  const toggleButtonColor = isCurrentlyAllowed
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'bg-green-600 hover:bg-green-700 text-white';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 overflow-y-auto py-8">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        {/* Header with Profile Image Editor */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between z-10">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <ProfileImageEditor 
              member={member}
              memberId={member.id}
              onImageUpdated={handleImageUpdated}
              thumbnailImageUrl={thumbnailImageUrl}
              profileImageUrl={profileImageUrl}
              onImageZoom={() => setIsImageZoomed(true)}
              canDeletePhoto={canPerformProfileAction()}
              onPermissionDenied={denyProfilePermission}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-base font-bold text-gray-900 truncate">{member.full_name}</h2>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-mono border border-gray-200 flex-shrink-0">
                  <Hash className="h-2.5 w-2.5" />
                  {member.id}
                </span>
                {hasActiveFreeze && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-medium border border-blue-200 flex-shrink-0">
                    <Snowflake className="h-2.5 w-2.5" />
                    Frozen
                  </span>
                )}
                {member?.device_user_id && (
                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${accessStatus.color} flex-shrink-0`}>
                    {AccessStatusIcon && <AccessStatusIcon className="h-2.5 w-2.5" />}
                    {accessStatus.label}
                  </span>
                )}
                {member?.member_app_id ? (
                  <button
                    onClick={() => {
                      if (!guardProfileAction('edit_member')) return;
                      setAppIdInput(member.member_app_id || '');
                      setShowConnectAppModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-semibold border border-emerald-200 flex-shrink-0 transition-colors"
                    title={`Member App ID: ${member.member_app_id}. Click to manage.`}
                  >
                    <Smartphone className="h-2.5 w-2.5 text-emerald-600" />
                    App: {member.member_app_id}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (!guardProfileAction('edit_member')) return;
                      setAppIdInput('');
                      setShowConnectAppModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 hover:bg-amber-100 text-[10px] font-medium border border-amber-200 flex-shrink-0 transition-colors"
                    title="Click to connect Member App"
                  >
                    <Smartphone className="h-2.5 w-2.5 text-amber-600" />
                    Connect App
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                {getStatusBadge(memberStatus)}
                {currentMembership && (
                  <span className="text-[10px] text-gray-500">
                    Member since {formatDate(member.joined_date)}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => {
                fetchMemberDetails();
                fetchComments();
                fetchAttendanceHistory();
                fetchPtSessions();
                fetchFreezeHistory();
                fetchMemberAddons();
                fetchTransfers();
              }}
              className="p-1.5 rounded-lg hover:bg-gray-100"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4 text-gray-500" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100">
              <X className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Image Zoom Modal */}
        {isImageZoomed && (
          <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm"
            onClick={() => setIsImageZoomed(false)}
          >
            <button
              onClick={() => setIsImageZoomed(false)}
              className="absolute top-4 right-4 text-white/70 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors z-10"
            >
              <X className="h-8 w-8" />
            </button>
            <div className="max-w-[90vw] max-h-[90vh] flex items-center justify-center">
              <img
                src={profileImageUrl}
                alt={member.full_name}
                className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg shadow-2xl"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.full_name)}&background=0D9488&color=fff&size=512`;
                }}
              />
            </div>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50 text-sm">
              Click anywhere to close
            </div>
          </div>
        )}

        <div className="p-4 space-y-3">
          {/* Financial Summary Cards - Compact with separate service breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-2.5 border border-green-100">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[10px] text-green-700 font-medium">Total Paid</p>
                {hasMultipleServices && (
                  <span className="text-[10px] font-bold text-green-800 bg-green-100/80 px-1.5 py-0.5 rounded">
                    {formatCurrency(totalPaid)}
                  </span>
                )}
              </div>
              {hasMultipleServices ? (
                <div className="mt-1 space-y-0.5 text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Membership:</span>
                    <span className="font-semibold text-green-700">{formatCurrency(membershipPaid)}</span>
                  </div>
                  {hasPtServices && (
                    <div className="flex justify-between">
                      <span className="text-purple-700">PT:</span>
                      <span className="font-semibold text-emerald-700">{formatCurrency(ptPaidTotal)}</span>
                    </div>
                  )}
                  {hasAddonServices && (
                    <div className="flex justify-between">
                      <span className="text-indigo-700">Add-Ons:</span>
                      <span className="font-semibold text-emerald-700">{formatCurrency(addonPaidTotal)}</span>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-base font-bold text-green-700 mt-0.5">{formatCurrency(membershipPaid)}</p>
                  <p className="text-[9px] text-green-600/80">Membership plan paid</p>
                </>
              )}
            </div>

            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg p-2.5 border border-orange-100">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[10px] text-orange-700 font-medium">
                  {hasMultipleServices ? 'Package & PT Cost' : 'Plan Amount'}
                </p>
                {hasMultipleServices && (
                  <span className="text-[10px] font-bold text-orange-800 bg-orange-100/80 px-1.5 py-0.5 rounded">
                    {formatCurrency(totalPlanAmount)}
                  </span>
                )}
              </div>
              {hasMultipleServices ? (
                <div className="mt-1 space-y-0.5 text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Membership:</span>
                    <span className="font-semibold text-orange-700">{formatCurrency(membershipPlanPrice)}</span>
                  </div>
                  {hasPtServices && (
                    <div className="flex justify-between">
                      <span className="text-purple-700">PT:</span>
                      <span className="font-semibold text-purple-700">{formatCurrency(ptPlanTotal)}</span>
                    </div>
                  )}
                  {hasAddonServices && (
                    <div className="flex justify-between">
                      <span className="text-indigo-700">Add-Ons:</span>
                      <span className="font-semibold text-indigo-700">{formatCurrency(addonPlanTotal)}</span>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-base font-bold text-orange-700 mt-0.5">{formatCurrency(membershipPlanPrice)}</p>
                  <p className="text-[9px] text-orange-600/80 truncate">
                    {currentMembership?.plan?.name || 'Membership plan'}
                  </p>
                </>
              )}
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-2.5 border border-blue-100">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[10px] text-blue-700 font-medium">Balance Due</p>
                {hasMultipleServices && (
                  <span className="text-[10px] font-bold text-blue-800 bg-blue-100/80 px-1.5 py-0.5 rounded">
                    {formatCurrency(balanceDue)}
                  </span>
                )}
              </div>
              {hasMultipleServices ? (
                <div className="mt-1 space-y-0.5 text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Membership:</span>
                    <span className={`font-semibold ${membershipBalanceDue > 0 ? 'text-orange-600' : 'text-blue-700'}`}>
                      {formatCurrency(membershipBalanceDue)}
                    </span>
                  </div>
                  {hasPtServices && (
                    <div className="flex justify-between">
                      <span className="text-purple-700">PT:</span>
                      <span className={`font-semibold ${ptBalanceTotal > 0 ? 'text-orange-600' : 'text-blue-700'}`}>
                        {formatCurrency(ptBalanceTotal)}
                      </span>
                    </div>
                  )}
                  {hasAddonServices && (
                    <div className="flex justify-between">
                      <span className="text-indigo-700">Add-Ons:</span>
                      <span className={`font-semibold ${addonBalanceTotal > 0 ? 'text-orange-600' : 'text-blue-700'}`}>
                        {formatCurrency(addonBalanceTotal)}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-base font-bold text-blue-700 mt-0.5">{formatCurrency(membershipBalanceDue)}</p>
                  <p className="text-[9px] text-blue-600/80">
                    {membershipBalanceDue > 0 ? 'Pending membership due' : 'No pending dues'}
                  </p>
                </>
              )}
            </div>

            <div className={`rounded-lg p-2.5 border ${hasActiveFreeze ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'}`}>
              <p className="text-[10px] text-gray-600 font-medium">Freeze Status</p>
              {hasActiveFreeze ? (
                <>
                  <p className="text-xs font-bold text-blue-700 flex items-center gap-1 mt-0.5">
                    <Snowflake className="h-3 w-3" />
                    Active
                  </p>
                  <p className="text-[9px] text-blue-500 mt-0.5">
                    {formatDate(activeFreeze.start_date)} - {formatDate(activeFreeze.end_date)}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-bold text-gray-600 mt-0.5">Not Frozen</p>
                  <p className="text-[9px] text-gray-400 mt-0.5">No active freeze</p>
                </>
              )}
            </div>
          </div>

          {/* Separate Active Services Schedule & Cost Overview */}
          {(currentMembership || hasPtServices || hasAddonServices) && (
            <div className={`grid gap-2.5 ${hasMultipleServices ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
              {currentMembership && (
                <div className="bg-slate-50/90 rounded-lg px-3 py-2 border border-slate-200 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Award className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                      <span className="text-[11px] font-semibold text-gray-900 truncate">
                        Membership: {currentMembership.plan?.name || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {getStatusBadge(currentMembership.status)}
                      {membershipRemainingDays !== null && membershipRemainingDays > 0 && currentMembership.status === 'active' && (
                        <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                          {membershipRemainingDays}d left
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-gray-600">
                    <div className="flex items-center gap-2">
                      <span>
                        Start: <strong className="text-gray-900">{formatDate(currentMembership.start_date)}</strong>
                      </span>
                      <span className="text-gray-300">•</span>
                      <span>
                        End: <strong className="text-gray-900">{formatDate(currentMembership.end_date)}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>
                        Cost: <strong className="text-orange-700">{formatCurrency(membershipPlanPrice)}</strong>
                      </span>
                      {membershipDiscount > 0 && (
                        <span className="text-purple-700">
                          (Net: <strong>{formatCurrency(membershipFinalPrice)}</strong>)
                        </span>
                      )}
                      <span className="text-gray-300">|</span>
                      <span>
                        Paid: <strong className="text-green-700">{formatCurrency(membershipPaid)}</strong>
                      </span>
                      {membershipBalanceDue > 0 && (
                        <>
                          <span className="text-gray-300">|</span>
                          <span>
                            Due: <strong className="text-red-600">{formatCurrency(membershipBalanceDue)}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activePtSessions.map((session) => {
                const ptRemainingDays = getPtRemainingDays(session);
                const ptCost = parseFloat(session.total_amount) || 0;
                const ptDisc = parseFloat(session.discount_applied) || 0;
                const ptNet = Math.max(0, ptCost - ptDisc);
                const ptSessionPaid = parseFloat(session.amount_paid) || 0;
                const ptSessionBal = parseFloat(session.balance_due) || 0;

                return (
                  <div
                    key={session.id}
                    className="bg-purple-50/70 rounded-lg px-3 py-2 border border-purple-200 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Dumbbell className="h-3.5 w-3.5 text-purple-600 flex-shrink-0" />
                        <span className="text-[11px] font-semibold text-gray-900 truncate">
                          Personal Training ({session.trainer_name || 'Trainer'})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <PtStatusBadge session={session} />
                        {ptRemainingDays !== null && ptRemainingDays > 0 && (
                          <span className="text-[10px] font-medium text-purple-700 bg-purple-100/70 px-1.5 py-0.5 rounded border border-purple-200">
                            {ptRemainingDays}d left
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-gray-600">
                      <div className="flex items-center gap-2">
                        <span>
                          Start: <strong className="text-gray-900">{formatDate(session.start_date)}</strong>
                        </span>
                        <span className="text-purple-200">•</span>
                        <span>
                          End: <strong className="text-gray-900">{formatDate(session.end_date)}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>
                          PT Cost: <strong className="text-purple-700">{formatCurrency(ptCost)}</strong>
                        </span>
                        {ptDisc > 0 && (
                          <span className="text-rose-600">
                            (Net: <strong>{formatCurrency(ptNet)}</strong>)
                          </span>
                        )}
                        <span className="text-purple-200">|</span>
                        <span>
                          Paid: <strong className="text-green-700">{formatCurrency(ptSessionPaid)}</strong>
                        </span>
                        {ptSessionBal > 0 && (
                          <>
                            <span className="text-purple-200">|</span>
                            <span>
                              Due: <strong className="text-red-600">{formatCurrency(ptSessionBal)}</strong>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {activeAddons.map((addon) => (
                <div
                  key={addon.id}
                  className="bg-indigo-50/60 rounded-lg px-3 py-2 border border-indigo-200 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Tag className="h-3.5 w-3.5 text-indigo-600 flex-shrink-0" />
                      <span className="text-[11px] font-semibold text-gray-900 truncate">
                        Add-On: {addon.addon_name}
                      </span>
                    </div>
                    {getAddonStatusBadge(addon.status)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-gray-600">
                    <div className="flex items-center gap-2">
                      <span>
                        Start: <strong className="text-gray-900">{formatDate(addon.start_date)}</strong>
                      </span>
                      <span className="text-indigo-200">•</span>
                      <span>
                        End: <strong className="text-gray-900">{addon.end_date ? formatDate(addon.end_date) : '—'}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>
                        Cost: <strong className="text-indigo-700">{formatCurrency(addon.price || 0)}</strong>
                      </span>
                      <span className="text-indigo-200">|</span>
                      <span>
                        Paid: <strong className="text-green-700">{formatCurrency(addon.amount_paid || 0)}</strong>
                      </span>
                      {(parseFloat(addon.balance_due) || 0) > 0 && (
                        <>
                          <span className="text-indigo-200">|</span>
                          <span>
                            Due: <strong className="text-red-600">{formatCurrency(addon.balance_due)}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Discount Banner - Smaller */}
          {paymentSummary?.hasDiscount && paymentSummary && (
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-3 border border-purple-200">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-purple-100 flex items-center justify-center">
                    <Percent className="h-3.5 w-3.5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-purple-900">Discount Applied</p>
                    <p className="text-[10px] text-purple-600">
                      {formatCurrency(paymentSummary.discountApplied)} ({paymentSummary.discountPercentage}% off)
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-gray-500 line-through">{formatCurrency(paymentSummary.planPrice)}</p>
                  <p className="text-sm font-bold text-purple-700">{formatCurrency(paymentSummary.finalPrice)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons Row - Smaller */}
          <div className="flex flex-wrap justify-end gap-1.5">
            {currentMembership && !hasActiveFreeze && (
              <button
                onClick={() => {
                  if (!guardProfileAction('edit_member')) return;
                  setShowTransferModal(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-[10px] font-medium"
                title="Transfer this membership to another person"
              >
                <ArrowRight className="h-3 w-3" />
                Transfer
              </button>
            )}

            {currentMembership && (
              <button
                onClick={() => {
                  if (!guardProfileAction('edit_member')) return;
                  if (hasActiveFreeze) {
                    toast.error(
                      `Membership is already frozen (${formatDate(activeFreeze.start_date)} – ${formatDate(activeFreeze.end_date)}). Please cancel the active freeze or wait until it ends before freezing again.`,
                      { duration: 5000 }
                    );
                    return;
                  }
                  setShowFreezeModal(true);
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors text-[10px] font-medium ${
                  hasActiveFreeze
                    ? 'bg-blue-100 text-blue-700 border border-blue-300 hover:bg-blue-200'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
                title={
                  hasActiveFreeze
                    ? `Currently frozen (${formatDate(activeFreeze.start_date)} – ${formatDate(activeFreeze.end_date)})`
                    : 'Freeze this membership'
                }
              >
                <Snowflake className="h-3 w-3" />
                {hasActiveFreeze ? 'Frozen' : 'Freeze'}
              </button>
            )}

            {member?.device_user_id && canToggleAccess && (
              <button
                onClick={handleToggleDeviceAccess}
                disabled={togglingAccess}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors text-[10px] font-medium ${toggleButtonColor} disabled:opacity-50`}
                title={accessStatus.reason}
              >
                {togglingAccess ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : isCurrentlyAllowed ? (
                  <>
                    <Lock className="h-3 w-3" />
                    Block
                  </>
                ) : (
                  <>
                    <Unlock className="h-3 w-3" />
                    Allow
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => {
                if (!guardProfileAction('edit_member')) return;
                setAppIdInput(member.member_app_id || '');
                setShowConnectAppModal(true);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors text-[10px] font-medium"
              title="Connect or manage GymMonitor Member App"
            >
              <Smartphone className="h-3 w-3" />
              {member.member_app_id ? `App: ${member.member_app_id}` : 'Connect App'}
            </button>

            {!isEditing ? (
              <button
                onClick={handleEditClick}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-[10px] font-medium"
              >
                <Edit className="h-3 w-3" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleEditCancel}
                  className="flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors text-[10px] font-medium"
                >
                  <XCircle className="h-3 w-3" />
                  Cancel
                </button>
                <button
                  onClick={handleEditSubmit}
                  disabled={savingEdit}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-[10px] font-medium disabled:opacity-50"
                >
                  {savingEdit ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                  {savingEdit ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
            
            {currentMembership && !isEditingPayment && (
              <button
                onClick={() => {
                  if (!guardProfileAction('edit_member', 'create_payment')) return;
                  const memPayment = payments?.find(p => p.membership_id === currentMembership.id) || payments?.[0];
                  if (memPayment && memPayment.id) {
                    setSelectedPaymentForEdit({
                      ...memPayment,
                      member_name: memPayment.member_name || member?.full_name,
                      member_phone: memPayment.member_phone || member?.phone,
                      member_plan: typeof memPayment.membership_plan_name === 'string'
                        ? memPayment.membership_plan_name
                        : (typeof memPayment.member_plan === 'string'
                          ? memPayment.member_plan
                          : (currentMembership?.plan?.name || 'N/A'))
                    });
                    setShowPaymentEditModal(true);
                  } else {
                    handleEditPaymentClick();
                  }
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-[10px] font-medium"
              >
                <Pencil className="h-3 w-3" />
                Payment
              </button>
            )}

            {currentMembership && !isEditingMembership && !isEditingPayment && !isEditing && (
              <button
                onClick={handleEditMembershipClick}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-[10px] font-medium"
              >
                <Calendar className="h-3 w-3" />
                Membership
              </button>
            )}

            {currentMembership && !isEditingMembership && !isEditingPayment && !isEditing && (
              <button
                onClick={() => {
                  if (!guardProfileAction('edit_member')) return;
                  if (!plans || plans.length === 0) fetchPlans();
                  setShowUpgradeModal(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-[10px] font-medium shadow-sm"
                title="Upgrade plan with previous payment credit"
              >
                <TrendingUp className="h-3 w-3" />
                Upgrade Plan
              </button>
            )}
          </div>

          {/* Freeze Modal - Smaller */}
          {showFreezeModal && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50 rounded-t-2xl">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <Snowflake className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Freeze Membership</h3>
                      <p className="text-[10px] text-gray-500">
                        {member.full_name} • {member.membership || 'No Plan'}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setShowFreezeModal(false);
                      setFreezeStartDate('');
                      setFreezeEndDate('');
                      setFreezeNotes('');
                      setFreezeType('regular');
                    }}
                    className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <X className="h-4 w-4 text-gray-500" />
                  </button>
                </div>

                <form onSubmit={handleFreezeSubmit} className="p-4 space-y-4">
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-3">
                    <img 
                      src={thumbnailImageUrl}
                      alt={member.full_name}
                      className="h-10 w-10 rounded-full object-cover border-2 border-white shadow"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.full_name)}&background=0D9488&color=fff&size=128`;
                      }}
                    />
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{member.full_name}</p>
                      <p className="text-[10px] text-gray-500">{member.phone}</p>
                      <p className="text-[10px] text-gray-400">
                        Membership: {currentMembership?.plan?.name || 'N/A'} • 
                        Expires: {currentMembership?.end_date ? formatDate(currentMembership.end_date) : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-1.5">
                      Freeze Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFreezeType('regular')}
                        className={`p-2 rounded-lg border-2 text-center transition-all text-xs ${
                          freezeType === 'regular'
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300 text-gray-600'
                        }`}
                      >
                        <Calendar className="h-4 w-4 mx-auto mb-0.5" />
                        <span className="text-[10px] font-medium">Regular</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFreezeType('medical')}
                        className={`p-2 rounded-lg border-2 text-center transition-all text-xs ${
                          freezeType === 'medical'
                            ? 'border-red-500 bg-red-50 text-red-700'
                            : 'border-gray-200 hover:border-gray-300 text-gray-600'
                        }`}
                      >
                        <Heart className="h-4 w-4 mx-auto mb-0.5" />
                        <span className="text-[10px] font-medium">Medical</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-medium text-gray-700 mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={freezeStartDate}
                        onChange={(e) => setFreezeStartDate(e.target.value)}
                        min={getIstTodayKey()}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-gray-700 mb-1">
                        End Date
                      </label>
                      <input
                        type="date"
                        value={freezeEndDate}
                        onChange={(e) => setFreezeEndDate(e.target.value)}
                        min={freezeStartDate || getIstTodayKey()}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>

                  {freezeStartDate && freezeEndDate && new Date(freezeEndDate) > new Date(freezeStartDate) && (
                    <div className="bg-blue-50 rounded-lg p-2 border border-blue-200">
                      <div className="flex items-center gap-1.5 text-blue-700">
                        <AlertTriangle className="h-3 w-3" />
                        <span className="text-[10px] font-medium">
                          Duration: {(new Date(freezeEndDate) - new Date(freezeStartDate)) / (1000 * 60 * 60 * 24)} days
                        </span>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-1">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={freezeNotes}
                      onChange={(e) => setFreezeNotes(e.target.value)}
                      placeholder="Reason for freeze..."
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={2}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t">
                    <button
                      type="button"
                      onClick={() => {
                        setShowFreezeModal(false);
                        setFreezeStartDate('');
                        setFreezeEndDate('');
                        setFreezeNotes('');
                        setFreezeType('regular');
                      }}
                      disabled={freezing}
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-[10px] text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={freezing || !freezeStartDate || !freezeEndDate}
                      className="px-4 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-1.5 text-[10px] font-medium"
                    >
                      {freezing ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Snowflake className="h-3 w-3" />
                          Freeze
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Payment Edit Modal - Smaller */}
          {isEditingPayment && currentMembership && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-purple-900 text-xs flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-purple-600" />
                  Edit Payment
                </h3>
                <button
                  onClick={handlePaymentEditCancel}
                  className="text-purple-400 hover:text-purple-600 p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              
              <form onSubmit={handlePaymentEditSubmit} className="space-y-3">
                <div className="bg-white rounded-lg p-2 border border-purple-200">
                  <div className="grid grid-cols-2 gap-1 text-[10px]">
                    <div>
                      <span className="text-gray-500">Plan:</span>
                      <span className="font-medium ml-1">{currentMembership.plan?.name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Price:</span>
                      <span className="font-medium ml-1">{formatCurrency(currentMembership.plan?.price || 0)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Discount (₹)
                    </label>
                    <input
                      type="number"
                      name="discount_applied"
                      min="0"
                      step="1"
                      value={paymentEditData.discount_applied}
                      onChange={handlePaymentEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      name="amount_paid"
                      min="0"
                      step="1"
                      value={paymentEditData.amount_paid}
                      onChange={handlePaymentEditChange}
                      className={`w-full px-2 py-1.5 border rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none bg-white ${
                        paymentError ? 'border-red-500 ring-2 ring-red-100' : 'border-gray-300'
                      }`}
                      placeholder="0"
                    />
                    {paymentError && (
                      <p className="text-[10px] text-red-500 mt-0.5 flex items-center gap-0.5">
                        <AlertCircle className="h-2.5 w-2.5" />
                        {paymentError}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Payment Method
                    </label>
                    <select
                      name="payment_method"
                      value={paymentEditData.payment_method}
                      onChange={handlePaymentEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="online">Online</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Payment Date
                    </label>
                    <input
                      type="date"
                      name="payment_date"
                      value={paymentEditData.payment_date}
                      onChange={handlePaymentEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Notes
                    </label>
                    <input
                      type="text"
                      name="notes"
                      value={paymentEditData.notes}
                      onChange={handlePaymentEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                      placeholder="Payment notes"
                    />
                  </div>
                </div>
                
                {(() => {
                  const planPrice = currentMembership.plan?.price || 0;
                  const discount = parseFloat(paymentEditData.discount_applied) || 0;
                  const paid = parseFloat(paymentEditData.amount_paid) || 0;
                  const finalPrice = Math.max(0, planPrice - discount);
                  const balance = Math.max(0, finalPrice - paid);
                  const discountPercent = planPrice > 0 && discount > 0 ? Math.round((discount / planPrice) * 100) : 0;
                  
                  return (
                    <div className="bg-white rounded-lg p-2 border border-gray-200">
                      <p className="text-[10px] font-semibold text-gray-600 mb-1">Payment Summary</p>
                      <div className="space-y-0.5 text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Plan Price:</span>
                          <span className="font-medium">{formatCurrency(planPrice)}</span>
                        </div>
                        {discount > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-500">Discount ({discountPercent}%):</span>
                            <span className="font-medium text-red-600">- {formatCurrency(discount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-0.5 border-t border-gray-200">
                          <span className="text-gray-600 font-medium">Final Price:</span>
                          <span className="font-medium text-green-600">{formatCurrency(finalPrice)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Paid:</span>
                          <span className="font-medium text-blue-600">{formatCurrency(paid)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Payment Date:</span>
                          <span className="font-semibold text-purple-700">{formatDate(paymentEditData.payment_date)}</span>
                        </div>
                        <div className="flex justify-between pt-0.5 border-t border-gray-200">
                          <span className="text-gray-700 font-semibold">Balance:</span>
                          <span className={`font-bold ${balance > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                            {formatCurrency(balance)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
                
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handlePaymentEditCancel}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-[10px] text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPayment || !!paymentError}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-[10px] font-medium disabled:opacity-50"
                  >
                    {savingPayment ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    {savingPayment ? 'Saving...' : 'Update'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Membership Edit Modal - Smaller WITH AUTO-CALCULATE END DATE */}
          {isEditingMembership && currentMembership && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-indigo-900 text-xs flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  Edit Membership
                </h3>
                <button
                  onClick={handleMembershipEditCancel}
                  className="text-indigo-400 hover:text-indigo-600 p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              
              <form onSubmit={handleMembershipEditSubmit} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Plan *
                    </label>
                    <select
                      name="plan_id"
                      value={membershipEditData.plan_id}
                      onChange={handleMembershipEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                      disabled={loadingPlans}
                    >
                      <option value="">Select a plan</option>
                      {plans.map((plan) => (
                        <option key={plan.id} value={plan.id.toString()}>
                          {plan.name} - {formatCurrency(plan.price)} ({plan.duration_days}d)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Status
                    </label>
                    <select
                      name="status"
                      value={membershipEditData.status}
                      onChange={handleMembershipEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    >
                      {['active', 'expired', 'pending', 'cancelled'].map((option) => (
                        <option key={option} value={option}>
                          {option.charAt(0).toUpperCase() + option.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      name="start_date"
                      value={membershipEditData.start_date}
                      onChange={handleMembershipEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      End Date *
                    </label>
                    <input
                      type="date"
                      name="end_date"
                      value={membershipEditData.end_date}
                      onChange={handleMembershipEditChange}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    />
                    {membershipEditData.plan_id && membershipEditData.start_date && (
                      <p className="text-[10px] text-indigo-600 mt-0.5 flex items-center gap-0.5">
                        <Clock className="h-2.5 w-2.5" />
                        Auto-calculated from plan duration
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      name="amount_paid"
                      step="any"
                      min="0"
                      value={membershipEditData.amount_paid}
                      onChange={handleMembershipEditChange}
                      placeholder="0"
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-700 mb-0.5">
                      Discount Applied (₹)
                    </label>
                    <input
                      type="number"
                      name="discount_applied"
                      step="any"
                      min="0"
                      value={membershipEditData.discount_applied}
                      onChange={handleMembershipEditChange}
                      placeholder="0"
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    />
                  </div>
                </div>

                {membershipEditData.plan_id && (
                  <div className="bg-white rounded-lg p-2 border border-indigo-200">
                    <p className="text-[10px] font-semibold text-gray-600 mb-1">Plan Details</p>
                    {(() => {
                      const selectedPlan = plans.find(p => p.id.toString() === membershipEditData.plan_id);
                      if (!selectedPlan) return <p className="text-xs text-gray-400">Plan not found</p>;
                      return (
                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          <div>
                            <span className="text-gray-500">Name:</span>
                            <span className="font-medium ml-1">{selectedPlan.name}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Price:</span>
                            <span className="font-medium ml-1 text-green-600">{formatCurrency(selectedPlan.price)}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Duration:</span>
                            <span className="font-medium ml-1">{selectedPlan.duration_days}d</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2">
                  <p className="text-[10px] text-yellow-700 flex items-center gap-0.5">
                    <AlertCircle className="h-2.5 w-2.5" />
                    End date is automatically calculated based on the selected plan's duration.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleMembershipEditCancel}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-[10px] text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingMembership}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-[10px] font-medium disabled:opacity-50"
                  >
                    {savingMembership ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    {savingMembership ? 'Saving...' : 'Update'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Freeze History Section - Smaller */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <Snowflake className="h-4 w-4 text-blue-600" />
              Freeze History
            </h3>
            
            {loadingFreezes ? (
              <div className="text-center py-3">
                <Loader2 className="h-5 w-5 animate-spin text-gray-400 mx-auto" />
              </div>
            ) : freezeHistory.length > 0 ? (
              <div className="space-y-2">
                {freezeHistory.map((freeze) => {
                  const effectiveStatus = getEffectiveFreezeStatus(freeze);
                  return (
                  <div key={freeze.id} className={`rounded-lg p-3 border ${
                    effectiveStatus === 'active' 
                      ? 'bg-blue-50 border-blue-200' 
                      : effectiveStatus === 'cancelled'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          freeze.freeze_type === 'medical' 
                            ? 'bg-red-100 text-red-700' 
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {freeze.freeze_type === 'medical' ? '🏥 Medical' : '📅 Regular'}
                        </span>
                        {getFreezeStatusBadge(effectiveStatus)}
                        <span className="text-[10px] text-gray-400">
                          {freeze.freeze_days}d
                        </span>
                      </div>
                      {effectiveStatus === 'active' && (
                        <button
                          onClick={() => handleCancelFreeze(freeze.id)}
                          disabled={cancellingFreeze === freeze.id}
                          className="text-red-500 hover:text-red-700 text-[10px] font-medium flex items-center gap-0.5"
                        >
                          {cancellingFreeze === freeze.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          Cancel
                        </button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-1 text-[10px]">
                      <div>
                        <span className="text-gray-500">Start:</span>
                        <span className="ml-1 font-medium text-gray-900">{formatDate(freeze.start_date)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">End:</span>
                        <span className="ml-1 font-medium text-gray-900">{formatDate(freeze.end_date)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Original:</span>
                        <span className="ml-1 font-medium text-gray-900">{formatDate(freeze.original_end_date)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">New:</span>
                        <span className="ml-1 font-medium text-blue-600">{formatDate(freeze.new_end_date)}</span>
                      </div>
                    </div>
                    
                    {freeze.notes && (
                      <p className="text-[10px] text-gray-500 mt-1">{freeze.notes}</p>
                    )}
                    
                    <div className="text-[10px] text-gray-400 mt-1">
                      Created: {formatDateTime(freeze.created_at)}
                      {freeze.created_by_name && ` by ${freeze.created_by_name}`}
                    </div>
                  </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-xs text-gray-400">No freeze history</p>
              </div>
            )}
          </div>

          {/* Membership Transfer History */}
          {(transfers.length > 0 || loadingTransfers) && (
            <div className="border-t border-gray-100 pt-4">
              <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
                <ArrowLeftRight className="h-4 w-4 text-indigo-600" />
                Membership Transfers
              </h3>
              {loadingTransfers ? (
                <div className="text-center py-3">
                  <Loader2 className="h-5 w-5 animate-spin text-gray-400 mx-auto" />
                </div>
              ) : (
                <div className="space-y-2">
                  {transfers.map((t) => {
                    const isSender = String(t.from_member_id) === String(member.id);
                    return (
                      <div
                        key={t.id}
                        className={`rounded-lg p-3 border ${
                          isSender
                            ? 'bg-orange-50 border-orange-200'
                            : 'bg-green-50 border-green-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              isSender
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {isSender ? (
                              <>
                                <ArrowRight className="h-2.5 w-2.5" />
                                Sent to {t.to_member_name}
                              </>
                            ) : (
                              <>
                                <ArrowLeftRight className="h-2.5 w-2.5" />
                                Received from {t.from_member_name}
                              </>
                            )}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {formatDate(t.transfer_date)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-1 text-[10px]">
                          <div>
                            <span className="text-gray-500">Plan:</span>
                            <span className="ml-1 font-medium">{t.plan_name || '—'}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Days:</span>
                            <span className="ml-1 font-medium">{t.remaining_days}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Value:</span>
                            <span className="ml-1 font-medium text-green-600">
                              {formatCurrency(t.prorated_value)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">End:</span>
                            <span className="ml-1 font-medium">{formatDate(t.original_end_date)}</span>
                          </div>
                        </div>
                        {t.reason && (
                          <p className="text-[10px] text-gray-500 mt-1">
                            Reason: {t.reason}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Member Information Grid - Smaller text */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Personal Info */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                Personal Info
                {isEditing && <span className="text-[10px] text-blue-600 ml-1">(Editing)</span>}
              </h3>
              {isEditing ? (
                <form className="space-y-2">
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Full Name *</label>
                    <input
                      type="text"
                      name="full_name"
                      value={editFormData.full_name}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Phone *</label>
                    <input
                      type="tel"
                      name="phone"
                      value={editFormData.phone}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={editFormData.email}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Member App ID</label>
                    <input
                      type="text"
                      name="member_app_id"
                      value={editFormData.member_app_id}
                      onChange={handleEditChange}
                      placeholder="e.g. GM-1002"
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs font-mono uppercase focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">DOB</label>
                    <input
                      type="date"
                      name="date_of_birth"
                      value={editFormData.date_of_birth}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Gender</label>
                    <select
                      name="gender"
                      value={editFormData.gender}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Address</label>
                    <textarea
                      name="address"
                      value={editFormData.address}
                      onChange={handleEditChange}
                      rows="1"
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    />
                  </div>
                </form>
              ) : (
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Name:</span>
                    <span className="font-medium text-gray-900">{member.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">ID:</span>
                    <span className="font-medium text-gray-900 font-mono">#{member.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Phone:</span>
                    <span className="font-medium text-gray-900">{member.phone}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Member App:</span>
                    {member.member_app_id ? (
                      <span className="font-semibold text-teal-700 font-mono bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 text-[10px]">
                        {member.member_app_id}
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          if (!guardProfileAction('edit_member')) return;
                          setAppIdInput('');
                          setShowConnectAppModal(true);
                        }}
                        className="text-[10px] text-teal-600 hover:text-teal-700 underline font-medium"
                      >
                        Connect App
                      </button>
                    )}
                  </div>
                  {member.email && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Email:</span>
                      <span className="font-medium text-gray-900 truncate max-w-[120px]">{member.email}</span>
                    </div>
                  )}
                  {member.date_of_birth && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">DOB:</span>
                      <span className="font-medium text-gray-900">{formatDate(member.date_of_birth)}</span>
                    </div>
                  )}
                  {member.gender && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Gender:</span>
                      <span className="font-medium text-gray-900 capitalize">{member.gender}</span>
                    </div>
                  )}
                  {member.address && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Address:</span>
                      <span className="font-medium text-gray-900 truncate max-w-[120px]">{member.address}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Current Membership - Smaller */}
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900 text-xs flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5" />
                  Current Membership
                </h3>
                {isEditingMembership && <span className="text-[10px] text-indigo-600">(Editing)</span>}
              </div>
              {currentMembership ? (
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Plan:</span>
                    <span className="font-medium text-gray-900">{currentMembership.plan?.name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Start:</span>
                    <span className="font-medium text-gray-900">{formatDate(currentMembership.start_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">End:</span>
                    <span className="font-medium text-gray-900">{formatDate(currentMembership.end_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status:</span>
                    {getStatusBadge(currentMembership.status)}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Payment:</span>
                    {getPaymentStatusBadge(currentMembership.payment_status)}
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-500">Plan Cost:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(currentMembership.plan?.price || 0)}</span>
                  </div>
                  
                  {paymentSummary && paymentSummary.discountApplied > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Discount:</span>
                      <span className="font-medium text-red-600">- {formatCurrency(paymentSummary.discountApplied)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between">
                    <span className="text-gray-500">Paid:</span>
                    <span className="font-medium text-green-600">{formatCurrency(currentMembership.amount_paid || 0)}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 px-1.5 bg-purple-50/70 rounded border border-purple-100">
                    <span className="text-purple-800 font-medium">Payment Date:</span>
                    <span className="font-bold text-purple-900">
                      {formatDate(
                        currentMembership.payment_date ||
                        currentMembership.last_payment_date ||
                        (payments?.find(p => p.membership_id === currentMembership.id)?.payment_date) ||
                        payments?.[0]?.payment_date
                      ) || 'N/A'}
                    </span>
                  </div>
                  {paymentSummary && paymentSummary.balanceDue > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Balance:</span>
                      <span className="font-medium text-orange-600">{formatCurrency(paymentSummary.balanceDue)}</span>
                    </div>
                  )}
                  {currentMembership.next_payment_date && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Next Payment:</span>
                      <span className="font-medium text-blue-600">{formatDate(currentMembership.next_payment_date)}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!guardProfileAction('edit_member')) return;
                      if (!plans || plans.length === 0) fetchPlans();
                      setShowUpgradeModal(true);
                    }}
                    className="w-full mt-2.5 py-1.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center justify-center gap-1.5 transition-all"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    Upgrade Plan
                  </button>
                </div>
              ) : (
                <p className="text-xs text-gray-500 text-center py-2">No active membership</p>
              )}
            </div>

            {/* Emergency Contact - Smaller */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5" />
                Emergency Contact
                {isEditing && <span className="text-[10px] text-blue-600 ml-1">(Editing)</span>}
              </h3>
              {isEditing ? (
                <form className="space-y-2">
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Contact Name</label>
                    <input
                      type="text"
                      name="emergency_contact_name"
                      value={editFormData.emergency_contact_name}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Contact Phone</label>
                    <input
                      type="tel"
                      name="emergency_contact_phone"
                      value={editFormData.emergency_contact_phone}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </form>
              ) : (
                <div className="space-y-1 text-[11px]">
                  {member.emergency_contact_name && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Name:</span>
                      <span className="font-medium text-gray-900">{member.emergency_contact_name}</span>
                    </div>
                  )}
                  {member.emergency_contact_phone && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Phone:</span>
                      <span className="font-medium text-gray-900">{member.emergency_contact_phone}</span>
                    </div>
                  )}
                  {!member.emergency_contact_name && !member.emergency_contact_phone && (
                    <p className="text-xs text-gray-400 text-center py-1">No emergency contact</p>
                  )}
                </div>
              )}
            </div>

            {/* Medical Info - Smaller */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5" />
                Medical Info
                {isEditing && <span className="text-[10px] text-blue-600 ml-1">(Editing)</span>}
              </h3>
              {isEditing ? (
                <form className="space-y-2">
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Medical Conditions</label>
                    <textarea
                      name="medical_conditions"
                      value={editFormData.medical_conditions}
                      onChange={handleEditChange}
                      rows="1"
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                      placeholder="e.g. Diabetes"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Allergies</label>
                    <textarea
                      name="allergies"
                      value={editFormData.allergies}
                      onChange={handleEditChange}
                      rows="1"
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                      placeholder="e.g. Peanuts"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Medications</label>
                    <textarea
                      name="medications"
                      value={editFormData.medications}
                      onChange={handleEditChange}
                      rows="1"
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                      placeholder="List medications"
                    />
                  </div>
                </form>
              ) : (
                <div className="space-y-1 text-[11px]">
                  {member.medical_conditions && (
                    <div>
                      <span className="text-gray-500 block">Conditions:</span>
                      <p className="text-gray-900 mt-0.5">{member.medical_conditions}</p>
                    </div>
                  )}
                  {member.allergies && (
                    <div>
                      <span className="text-gray-500 block">Allergies:</span>
                      <p className="text-gray-900 mt-0.5">{member.allergies}</p>
                    </div>
                  )}
                  {member.medications && (
                    <div>
                      <span className="text-gray-500 block">Medications:</span>
                      <p className="text-gray-900 mt-0.5">{member.medications}</p>
                    </div>
                  )}
                  {!member.medical_conditions && !member.allergies && !member.medications && (
                    <p className="text-xs text-gray-400 text-center py-1">No medical info</p>
                  )}
                </div>
              )}
            </div>

            {/* ID Proof & Documents */}
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900 text-xs flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" />
                  ID Proof & Documents
                  {isEditing && <span className="text-[10px] text-blue-600 ml-1">(Editing)</span>}
                </h3>
                <input
                  type="file"
                  ref={idProofInputRef}
                  onChange={handleIdProofUpload}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!guardProfileAction()) return;
                    idProofInputRef.current?.click();
                  }}
                  disabled={uploadingIdProof}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 hover:underline disabled:opacity-50"
                >
                  <Upload className="h-3 w-3" />
                  {member.id_proof_image ? 'Update Doc' : 'Upload Doc'}
                </button>
              </div>

              {isEditing ? (
                <form className="space-y-2">
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">Document Type</label>
                    <select
                      name="id_proof_type"
                      value={editFormData.id_proof_type || 'aadhar'}
                      onChange={handleEditChange}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                    >
                      <option value="aadhar">Aadhar Card</option>
                      <option value="pan">PAN Card</option>
                      <option value="dl">Driving License</option>
                      <option value="passport">Passport</option>
                      <option value="voter">Voter ID</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-gray-600">
                      ID Proof Number {editFormData.id_proof_type === 'aadhar' ? '(Aadhar Card)' : ''}
                    </label>
                    <input
                      type="text"
                      name="id_proof_number"
                      value={editFormData.id_proof_number}
                      onChange={handleEditChange}
                      placeholder={editFormData.id_proof_type === 'aadhar' ? '1234 5678 9012' : 'Enter ID number'}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </form>
              ) : (
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Document Type:</span>
                    <span className="font-medium text-gray-900 capitalize">
                      {member.id_proof_type === 'aadhar' ? 'Aadhar Card' :
                       member.id_proof_type === 'pan' ? 'PAN Card' :
                       member.id_proof_type === 'dl' ? 'Driving License' :
                       member.id_proof_type === 'passport' ? 'Passport' :
                       member.id_proof_type === 'voter' ? 'Voter ID' :
                       member.id_proof_type || 'Aadhar Card'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">ID Number:</span>
                    <span className="font-medium text-gray-900 font-mono">
                      {member.id_proof_number || <span className="text-gray-400 italic font-sans">Not provided</span>}
                    </span>
                  </div>

                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <span className="text-gray-500 block mb-1">Document File:</span>
                    {member.id_proof_image ? (
                      <div className="flex items-center justify-between p-1.5 bg-white rounded border border-gray-200">
                        <div className="flex items-center gap-2">
                          {member.id_proof_image.endsWith('.pdf') ? (
                            <div className="w-8 h-8 bg-red-50 text-red-600 rounded flex items-center justify-center border border-red-200">
                              <FileText className="h-4 w-4" />
                            </div>
                          ) : (
                            <img
                              src={member.id_proof_image.startsWith('http') ? member.id_proof_image : `${API_BASE_URL}${member.id_proof_image}`}
                              alt="ID Proof"
                              className="w-8 h-8 object-cover rounded border border-gray-200 cursor-pointer"
                              onClick={() => setIdProofModalOpen(true)}
                            />
                          )}
                          <span className="text-[11px] font-medium text-gray-700 truncate max-w-[120px]">
                            {member.id_proof_type ? `${member.id_proof_type.toUpperCase()} File` : 'ID File'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <a
                            href={member.id_proof_image.startsWith('http') ? member.id_proof_image : `${API_BASE_URL}${member.id_proof_image}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 hover:bg-gray-100 rounded text-blue-600 transition-colors"
                            title="Open full document"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-gray-400 italic">No document image uploaded</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Personal Training Section - Smaller */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <Dumbbell className="h-4 w-4 text-purple-600" />
              Personal Training
            </h3>
            
            {loadingPt ? (
              <div className="text-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400 mx-auto" />
              </div>
            ) : ptSessions.length > 0 ? (
              <div className="space-y-3">
                {ptSessions.map((session) => {
                  const daysArray = parseSessionDays(session.session_days);
                  const daysDisplay = daysArray.length > 0 
                    ? daysArray.map(d => d.charAt(0).toUpperCase() + d.slice(1)).join(', ')
                    : '—';
                  const ptStatus = getPtStatus(session);
                  const remainingDays = getPtRemainingDays(session);
                  
                  return (
                    <div key={session.id} className={`border rounded-lg p-3 ${
                      ptStatus.status === 'active' ? 'bg-green-50 border-green-200' :
                      ptStatus.status === 'upcoming' ? 'bg-purple-50 border-purple-200' :
                      'bg-gray-50 border-gray-200'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          <Dumbbell className={`h-4 w-4 ${
                            ptStatus.status === 'active' ? 'text-green-600' :
                            ptStatus.status === 'upcoming' ? 'text-purple-600' :
                            'text-gray-400'
                          }`} />
                          <span className="font-semibold text-gray-900 text-xs">
                            Trainer: {session.trainer_name || 'Unknown'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <PtStatusBadge session={session} />
                          {ptStatus.status === 'active' && remainingDays !== null && remainingDays > 0 && (
                            <span className="text-[10px] text-green-600 font-medium">
                              {remainingDays}d left
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px]">
                        <div>
                          <span className="text-gray-500">Start:</span>
                          <span className="ml-1 font-medium text-gray-900">{formatDate(session.start_date)}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">End:</span>
                          <span className="ml-1 font-medium text-gray-900">{formatDate(session.end_date)}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Time:</span>
                          <span className="ml-1 font-medium text-gray-900">{session.session_time || '—'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Days:</span>
                          <span className="ml-1 font-medium text-gray-900">{daysDisplay}</span>
                        </div>
                      </div>
                      
                      <div className={`mt-2 grid gap-2 pt-2 border-t border-gray-200 ${
                        session.discount_applied > 0 ? 'grid-cols-2 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-4'
                      }`}>
                        <div>
                          <span className="text-gray-500 text-[10px]">Total:</span>
                          <p className="font-semibold text-purple-700 text-xs">{formatCurrency(session.total_amount || 0)}</p>
                        </div>
                        {session.discount_applied > 0 && (
                          <>
                            <div>
                              <span className="text-gray-500 text-[10px]">Discount:</span>
                              <p className="font-semibold text-rose-600 text-xs">
                                -{formatCurrency(session.discount_applied)}
                                {session.total_amount > 0 && (
                                  <span className="text-[9px] text-gray-400 ml-1">
                                    ({Math.round((session.discount_applied / session.total_amount) * 100)}%)
                                  </span>
                                )}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500 text-[10px]">Net Payable:</span>
                              <p className="font-semibold text-gray-900 text-xs">
                                {formatCurrency(Math.max(0, (session.total_amount || 0) - (session.discount_applied || 0)))}
                              </p>
                            </div>
                          </>
                        )}
                        <div>
                          <span className="text-gray-500 text-[10px]">Paid:</span>
                          <p className="font-semibold text-green-600 text-xs">{formatCurrency(session.amount_paid || 0)}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 text-[10px]">Balance:</span>
                          <p className={`font-semibold text-xs ${(session.balance_due || 0) > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                            {formatCurrency(session.balance_due || 0)}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500 text-[10px]">Status:</span>
                          <p className={`font-medium text-[10px] ${ptStatus.status === 'active' ? 'text-green-600' : ptStatus.status === 'expired' ? 'text-gray-500' : 'text-gray-900'} capitalize`}>
                            {ptStatus.label}
                          </p>
                        </div>
                      </div>
                      
                      {session.notes && (
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <span className="text-gray-500 text-[10px]">Notes:</span>
                          <p className="text-xs text-gray-700 mt-0.5">{session.notes}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-xs text-gray-400">No personal training sessions</p>
              </div>
            )}
          </div>

          {/* Add-Ons Section - Smaller */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <Tag className="h-4 w-4 text-purple-600" />
              Add-Ons
            </h3>
            
            {loadingAddons ? (
              <div className="text-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400 mx-auto" />
              </div>
            ) : memberAddons.length > 0 ? (
              <div className="space-y-2">
                {memberAddons.map((addon) => (
                  <div key={addon.id} className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Tag className="h-4 w-4 text-purple-600" />
                        <span className="font-semibold text-gray-900 text-xs">{addon.addon_name}</span>
                      </div>
                      {getAddonStatusBadge(addon.status)}
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px]">
                      <div>
                        <span className="text-gray-500">Category:</span>
                        <span className="ml-1 font-medium text-gray-900 capitalize">{addon.addon_category}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Price:</span>
                        <span className="ml-1 font-medium text-purple-700">{formatCurrency(addon.price)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Start:</span>
                        <span className="ml-1 font-medium text-gray-900">{formatDate(addon.start_date)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">End:</span>
                        <span className="ml-1 font-medium text-gray-900">{addon.end_date ? formatDate(addon.end_date) : '—'}</span>
                      </div>
                    </div>
                    
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-purple-200">
                      <div>
                        <span className="text-gray-500 text-[10px]">Paid:</span>
                        <p className="font-semibold text-green-600 text-xs">{formatCurrency(addon.amount_paid || 0)}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 text-[10px]">Balance:</span>
                        <p className={`font-semibold text-xs ${(addon.balance_due || 0) > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                          {formatCurrency(addon.balance_due || 0)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handlePayAddon(addon)}
                          disabled={addon.balance_due <= 0}
                          className={`flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium ${
                            addon.balance_due > 0
                              ? 'bg-purple-600 text-white hover:bg-purple-700'
                              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          <CreditCard className="h-3 w-3" />
                          Pay
                        </button>
                      </div>
                    </div>
                    
                    {addon.notes && (
                      <div className="mt-2 pt-2 border-t border-purple-200">
                        <span className="text-gray-500 text-[10px]">Notes:</span>
                        <p className="text-xs text-gray-700 mt-0.5">{addon.notes}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-xs text-gray-400">No add-ons assigned</p>
              </div>
            )}
          </div>

          {/* Payment History - Smaller */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <CreditCard className="h-4 w-4" />
              Payment History
            </h3>
            {loadingPayments ? (
              <div className="text-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400 mx-auto" />
              </div>
            ) : (() => {
              const visiblePayments = (payments || []).filter(p => p && p.status !== 'cancelled' && (Number(p.amount) !== 0 || p.status === 'paid'));
              return visiblePayments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px]">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-2 py-1.5">Date</th>
                        <th className="text-left px-2 py-1.5">Amount</th>
                        <th className="text-left px-2 py-1.5">Method</th>
                        <th className="text-left px-2 py-1.5">Status</th>
                        <th className="text-right px-2 py-1.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {visiblePayments.map((payment) => {
                        const isPtPayment = payment.transaction_id?.toUpperCase().startsWith('PT-') ||
                          payment.transaction_id?.toUpperCase().startsWith('PT_') ||
                          (payment.notes && /pt[\s\-_]payment|personal[\s\-_]training|\bpt\b/i.test(payment.notes));

                        return (
                          <tr key={payment.id} className="hover:bg-gray-50">
                            <td className="px-2 py-1.5 font-medium text-gray-900">{formatDate(payment.payment_date)}</td>
                            <td className="px-2 py-1.5 font-medium text-green-600">
                              {formatCurrency(payment.amount)}
                              {isPtPayment && (
                                <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-blue-100 text-blue-700 border border-blue-200">
                                  PT
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-1.5 capitalize">{payment.payment_method}</td>
                            <td className="px-2 py-1.5">{getPaymentStatusBadge(payment.status)}</td>
                            <td className="px-2 py-1.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                if (!guardProfileAction('edit_member', 'create_payment')) return;
                                setSelectedPaymentForEdit({
                                  ...payment,
                                  member_name: payment.member_name || member?.full_name,
                                  member_phone: payment.member_phone || member?.phone,
                                  member_plan: typeof payment.membership_plan_name === 'string'
                                    ? payment.membership_plan_name
                                    : (typeof payment.member_plan === 'string'
                                      ? payment.member_plan
                                      : (currentMembership?.plan?.name || 'N/A'))
                                });
                                setShowPaymentEditModal(true);
                              }}
                              className="text-purple-600 hover:text-purple-800 p-0.5 rounded hover:bg-purple-50 transition-colors"
                              title="Edit this payment"
                            >
                              <Pencil className="h-3 w-3 inline" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePayment(payment.id, payment.amount)}
                              className="text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50 transition-colors ml-1.5"
                              title="Delete this payment"
                            >
                              <Trash2 className="h-3 w-3 inline" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    </tbody>
                  </table>
                  <div className="mt-2 p-2 bg-gray-50 rounded-lg flex justify-between">
                    <span className="font-medium text-gray-600 text-[10px]">Total Paid (All Time):</span>
                    <span className="font-bold text-green-600 text-xs">{formatCurrency(visiblePayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0))}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-xs text-gray-400">No payment records</p>
                </div>
              );
            })()}
          </div>

          {/* Membership History */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <History className="h-4 w-4 text-blue-600" />
                Previous Plans & Membership History
              </span>
              <span className="text-[10px] text-gray-400">
                {membershipHistory.length} {membershipHistory.length === 1 ? 'record' : 'records'}
              </span>
            </h3>
            {membershipHistory.length > 0 ? (
              <div className="space-y-2">
                {membershipHistory.map((membership) => {
                  const todayKey = getIstTodayKey();
                  const endKey = getIstDateKey(membership.end_date);
                  const canActivate = membership.status !== 'active' && (!endKey || endKey >= todayKey);
                  const isDeletingThis = deletingMembershipId === membership.id;
                  const isActivatingThis = activatingMembershipId === membership.id;

                  return (
                  <div key={membership.id} className="bg-gray-50 border border-gray-200/80 rounded-lg p-3 hover:border-gray-300 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-gray-900 text-xs">{membership.plan?.name || 'Unknown Plan'}</span>
                        {membership.plan?.duration_days && (
                          <span className="text-[9px] bg-blue-50 text-blue-600 font-medium px-1.5 py-0.5 rounded">
                            {membership.plan.duration_days}d
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {getStatusBadge(membership.status)}
                        {canActivate && (
                          <button
                            type="button"
                            onClick={() => handleActivateMembership(membership)}
                            disabled={isActivatingThis || isDeletingThis}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors disabled:opacity-50"
                            title="Make this plan Active"
                          >
                            {isActivatingThis ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle className="h-3 w-3" />
                            )}
                            Make Active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteMembership(membership)}
                          disabled={isDeletingThis || isActivatingThis}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors disabled:opacity-50"
                          title="Remove this plan entry"
                        >
                          {isDeletingThis ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[10px]">
                      <div>
                        <span className="text-gray-500">Start:</span>
                        <span className="ml-1 text-gray-900 font-medium">{formatDate(membership.start_date)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">End:</span>
                        <span className="ml-1 text-gray-900 font-medium">{formatDate(membership.end_date)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Paid:</span>
                        <span className="ml-1 text-green-600 font-semibold">{formatCurrency(membership.amount_paid || 0)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Balance:</span>
                        <span className={`ml-1 font-semibold ${(membership.balance_due || 0) > 0 ? 'text-red-600' : 'text-gray-500'}`}>
                          {formatCurrency(membership.balance_due || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-2">No previous membership records</p>
            )}
          </div>

          {/* Attendance History - Smaller */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <CalendarIcon className="h-4 w-4" />
              Recent Attendance
            </h3>
            {loadingAttendance ? (
              <div className="text-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400 mx-auto" />
              </div>
            ) : attendanceHistory.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[10px]">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-2 py-1.5">Date</th>
                      <th className="text-left px-2 py-1.5">Check In</th>
                      <th className="text-left px-2 py-1.5">Check Out</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {attendanceHistory.slice(0, 10).map((attendance) => (
                      <tr key={attendance.id} className="hover:bg-gray-50">
                        <td className="px-2 py-1.5">{formatDate(attendance.check_in_time)}</td>
                        <td className="px-2 py-1.5">{formatDateTime(attendance.check_in_time)}</td>
                        <td className="px-2 py-1.5">{attendance.check_out_time ? formatDateTime(attendance.check_out_time) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-2">No attendance records</p>
            )}
          </div>

          {/* Comments Section - Smaller */}
          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900 text-xs flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4" />
                Comments
                <span className="text-[10px] font-normal text-gray-400 ml-1">
                  ({comments.length})
                </span>
              </h3>
              {commentFilter && (
                <button
                  onClick={() => setCommentFilter(null)}
                  className="text-[10px] text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
                >
                  <X className="h-2.5 w-2.5" />
                  Clear
                </button>
              )}
            </div>

            <CategoryFilter 
              selectedCategory={commentFilter}
              onSelect={(categoryKey) => {
                setCommentFilter(categoryKey);
                if (categoryKey) {
                  setSelectedCategory(categoryKey);
                }
              }}
              countMap={commentCounts}
            />

            <div className="flex flex-col gap-2 mb-4">
              <div className="flex gap-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={`Add a comment in ${COMMENT_CATEGORIES[selectedCategory]?.label || 'General'} category...`}
                  rows={2}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                />
                <button
                  onClick={handleAddComment}
                  disabled={submitting || !newComment.trim()}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 h-fit flex items-center gap-1.5 text-[10px] font-medium"
                >
                  {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                  Send
                </button>
              </div>
              
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-gray-500">Post in:</span>
                {Object.entries(COMMENT_CATEGORIES).map(([key, config]) => {
                  const Icon = config.icon;
                  const isSelected = selectedCategory === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCategory(key)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium transition-all ${
                        isSelected
                          ? `${config.color} ring-2 ring-blue-500 ring-offset-1 font-bold shadow-xs`
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-transparent'
                      }`}
                    >
                      <Icon className="h-2.5 w-2.5" />
                      {config.label}
                      {isSelected && <CheckCircle className="h-2.5 w-2.5 ml-0.5 text-blue-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {loadingComments ? (
                <div className="text-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400 mx-auto" />
                </div>
              ) : filteredComments.length > 0 ? (
                filteredComments.map((comment) => {
                  const category = detectCategoryFromComment(comment.comment);
                  const cleanComment = cleanCommentText(comment.comment);
                  const config = COMMENT_CATEGORIES[category] || COMMENT_CATEGORIES.general;
                  const Icon = config.icon;
                  
                  return (
                    <div key={comment.id} className="bg-gray-50 rounded-lg p-2.5 group">
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <div className="h-6 w-6 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                            {comment.user_name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-gray-900">{comment.user_name || 'Unknown'}</p>
                            <p className="text-[10px] text-gray-400">{formatDateTime(comment.created_at)}</p>
                          </div>
                          <CommentCategoryBadge category={category} size="sm" />
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-gray-400 capitalize">{comment.user_role?.replace('_', ' ')}</span>
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            disabled={deletingComment === comment.id}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-red-100 text-red-500 disabled:opacity-50"
                            title="Delete"
                          >
                            {deletingComment === comment.id ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-2.5 w-2.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-700 ml-7">{cleanComment}</p>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-4 text-gray-400">
                  <MessageCircle className="h-8 w-8 mx-auto mb-1 opacity-50" />
                  <p className="text-xs">
                    {commentFilter 
                      ? `No comments in "${COMMENT_CATEGORIES[commentFilter]?.label}"` 
                      : 'No comments yet'}
                  </p>
                  {commentFilter && (
                    <button
                      onClick={() => setCommentFilter(null)}
                      className="text-[10px] text-blue-500 hover:text-blue-700 mt-1"
                    >
                      Show all
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer - Smaller */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-100 px-4 py-3 flex justify-end gap-2 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-[10px] font-medium text-gray-600 hover:bg-gray-100"
          >
            Close
          </button>
        </div>

        {/* Membership Transfer Modal */}
        <MembershipTransferModal
          isOpen={showTransferModal}
          onClose={() => setShowTransferModal(false)}
          member={{
            id: member.id,
            fullName: member.full_name,
            full_name: member.full_name,
            phone: member.phone,
            email: member.email,
            membership: currentMembership?.plan?.name,
          }}
          onTransferComplete={() => {
            // Refresh everything since BOTH members changed
            fetchMemberDetails();
            fetchMembershipHistory();
            fetchTransfers();
            fetchBalanceDetails();
            if (onUpdate) onUpdate();
          }}
        />

        {/* Upgrade Plan Modal */}
        {showUpgradeModal && (
          <UpgradePlanModal
            isOpen={showUpgradeModal}
            onClose={() => setShowUpgradeModal(false)}
            member={member}
            plans={plans}
            onSuccess={async () => {
              await Promise.all([
                fetchMemberDetails(),
                fetchPayments(),
                fetchBalanceDetails(),
                fetchMembershipHistory(),
              ]);
              if (onUpdate) onUpdate();
            }}
          />
        )}

        {/* Edit Individual Payment Modal */}
        {showPaymentEditModal && selectedPaymentForEdit && (
          <EditPaymentModal
            isOpen={showPaymentEditModal}
            onClose={() => {
              setShowPaymentEditModal(false);
              setSelectedPaymentForEdit(null);
            }}
            payment={selectedPaymentForEdit}
            currencySymbol={effectiveCurrencySymbol}
            onPaymentUpdated={async () => {
              await Promise.all([
                fetchMemberDetails(),
                fetchPayments(),
                fetchBalanceDetails(),
              ]);
              if (onUpdate) onUpdate();
            }}
          />
        )}

        {/* Addon Payment Modal - Smaller */}
        {showAddonPaymentModal && selectedAddonForPayment && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-purple-50 to-pink-50 rounded-t-2xl">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                    <Tag className="h-4 w-4 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">Pay for Add-On</h3>
                    <p className="text-[10px] text-gray-500">{selectedAddonForPayment.addon_name}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowAddonPaymentModal(false);
                    setSelectedAddonForPayment(null);
                  }}
                  className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleAddonPaymentSubmit} className="p-4 space-y-4">
                <div className="bg-gray-50 rounded-lg p-3 space-y-1 text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Price:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(selectedAddonForPayment.price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Paid:</span>
                    <span className="font-medium text-green-600">{formatCurrency(selectedAddonForPayment.amount_paid || 0)}</span>
                  </div>
                  <div className="flex justify-between font-bold pt-1 border-t border-gray-200">
                    <span className="text-gray-700">Balance:</span>
                    <span className="text-orange-600">{formatCurrency(selectedAddonForPayment.balance_due)}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-gray-700 mb-1">
                    Payment Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedAddonForPayment.balance_due}
                    value={addonPaymentAmount}
                    onChange={(e) => setAddonPaymentAmount(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none"
                    placeholder="Enter amount"
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Max: {formatCurrency(selectedAddonForPayment.balance_due)}
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={addonPaymentMethod}
                    onChange={(e) => setAddonPaymentMethod(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="online">Online</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-gray-700 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={addonPaymentNotes}
                    onChange={(e) => setAddonPaymentNotes(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none"
                    placeholder="Payment notes"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddonPaymentModal(false);
                      setSelectedAddonForPayment(null);
                    }}
                    disabled={payingAddon}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-[10px] text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={payingAddon || !addonPaymentAmount || parseFloat(addonPaymentAmount) <= 0}
                    className="px-4 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center gap-1.5 text-[10px] font-medium"
                  >
                    {payingAddon ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-3 w-3" />
                        Pay
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* ID Proof Full View Modal */}
        {idProofModalOpen && member?.id_proof_image && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-4 max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b mb-3">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                  {member.full_name}'s ID Proof ({member.id_proof_type ? member.id_proof_type.toUpperCase() : 'Document'})
                </h3>
                <button
                  onClick={() => setIdProofModalOpen(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-auto flex items-center justify-center bg-gray-100 rounded-xl p-2 min-h-[300px]">
                {member.id_proof_image.endsWith('.pdf') ? (
                  <iframe
                    src={member.id_proof_image.startsWith('http') ? member.id_proof_image : `${API_BASE_URL}${member.id_proof_image}`}
                    className="w-full h-[500px] rounded-lg border-0"
                    title="ID Document PDF"
                  />
                ) : (
                  <img
                    src={member.id_proof_image.startsWith('http') ? member.id_proof_image : `${API_BASE_URL}${member.id_proof_image}`}
                    alt="ID Proof Document"
                    className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-sm"
                  />
                )}
              </div>
              <div className="pt-3 mt-3 border-t flex justify-between items-center text-xs text-gray-500">
                <span>Number: <strong className="text-gray-800">{member.id_proof_number || 'N/A'}</strong></span>
                <a
                  href={member.id_proof_image.startsWith('http') ? member.id_proof_image : `${API_BASE_URL}${member.id_proof_image}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 transition-colors"
                >
                  Open in New Tab
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Connect Member App Modal */}
        {showConnectAppModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-teal-50 rounded-xl text-teal-600">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">Connect Member App</h3>
                    <p className="text-xs text-gray-500">Link member's GymMonitor Member App account</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowConnectAppModal(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleConnectApp} className="p-4 space-y-3">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
                    Automatic Gym Switching
                  </p>
                  <p className="text-amber-700 leading-relaxed text-[11px]">
                    Ask the member for their Member App ID shown on their dashboard (e.g. <strong>GM-1002</strong> or <strong>1002</strong>). If they were linked to a previous gym, connecting them will automatically unlink them from that gym and connect them to yours.
                  </p>
                </div>

                {member.member_app_id && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-emerald-600 block">Current Linked App ID</span>
                      <span className="font-mono font-bold text-emerald-800 text-xs">{member.member_app_id}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectApp}
                      disabled={disconnectingApp}
                      className="px-2 py-1 text-[11px] font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded border border-red-200 transition-colors"
                    >
                      {disconnectingApp ? 'Disconnecting...' : 'Disconnect'}
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Member App ID *
                  </label>
                  <div className="relative">
                    <Key className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={appIdInput}
                      onChange={(e) => setAppIdInput(e.target.value.toUpperCase())}
                      placeholder="e.g. GM-1002"
                      required
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-xl text-xs font-mono font-bold tracking-wider uppercase focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t mt-4">
                  <button
                    type="button"
                    onClick={() => setShowConnectAppModal(false)}
                    className="flex-1 py-2 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={connectingApp || !appIdInput.trim()}
                    className="flex-1 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                  >
                    {connectingApp ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      'Save & Connect'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MemberProfileModal;