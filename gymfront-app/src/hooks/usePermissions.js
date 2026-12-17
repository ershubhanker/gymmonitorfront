// src/hooks/usePermissions.js
import { useState, useEffect } from 'react';
import api from '../services/api';

export const usePermissions = () => {
  const [permissions, setPermissions] = useState(() => {
    try {
      const token = localStorage.getItem('access_token') || '';
      const cached = sessionStorage.getItem(`perms_${token.slice(-16)}`);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      const role = localStorage.getItem('user_role');
      if (role === 'gym_owner' || role === 'super_admin') return false;
      const token = localStorage.getItem('access_token') || '';
      return !sessionStorage.getItem(`perms_${token.slice(-16)}`);
    } catch {
      return true;
    }
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMyPermissions();
  }, []);

  const fetchMyPermissions = async () => {
    const token = localStorage.getItem('access_token') || '';
    const cacheKey = `perms_${token.slice(-16)}`;
    let hasCached = false;
    try {
      hasCached = Boolean(sessionStorage.getItem(cacheKey));
    } catch {}
    if (!hasCached) setLoading(true);
    setError(null);
    try {
      const response = await api.get('/gym/staff/my-permissions');
      const perms = response.data.permissions || [];
      setPermissions(perms);
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(perms));
      } catch {}
    } catch (error) {
      console.error('Error fetching permissions:', error);
      // If endpoint doesn't exist, default to empty permissions (no access)
      if (!hasCached) setPermissions([]);
      setError(error.response?.data?.detail || 'Failed to fetch permissions');
    } finally {
      setLoading(false);
    }
  };

  const hasPermission = (permission) => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (permissionList) => {
    return permissionList.some(p => permissions.includes(p));
  };

  const hasAllPermissions = (permissionList) => {
    return permissionList.every(p => permissions.includes(p));
  };

  return {
    permissions,
    loading,
    error,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    refresh: fetchMyPermissions,
  };
};