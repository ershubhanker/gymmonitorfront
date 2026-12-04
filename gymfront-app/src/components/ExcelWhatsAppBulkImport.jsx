// src/components/ExcelWhatsAppBulkImport.jsx
import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Upload, FileSpreadsheet, Download, Eye, EyeOff, Search,
  CheckCircle, AlertCircle, X, Trash2, Send, Loader, Info,
  UserCheck, RefreshCw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../services/api';
import toast from 'react-hot-toast';

const NAME_HEADER_ALIASES = new Set([
  'name', 'full name', 'fullname', 'member name', 'recipient name', 'customer name'
]);

const PHONE_HEADER_ALIASES = new Set([
  'phone no', 'phone number', 'phone', 'mobile no', 'mobile number', 'mobile', 'contact', 'contact no', 'whatsapp', 'whatsapp no'
]);

const normalizeHeader = (header) =>
  String(header || '')
    .toLowerCase()
    .trim()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ');

const stringifyCell = (val) => {
  if (val === undefined || val === null) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return '';
    return val.toLocaleString('fullwide', { useGrouping: false }).trim();
  }
  return String(val).trim();
};

const normalizePhone = (raw) => {
  const cleaned = stringifyCell(raw);
  let digits = cleaned.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return { valid: true, formatted: `91${digits}`, display: digits };
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return { valid: true, formatted: digits, display: digits };
  }
  return { valid: false, formatted: '', display: cleaned };
};

const ExcelWhatsAppBulkImport = ({ onSent }) => {
  const fileInputRef = useRef(null);
  const selectAllRef = useRef(null);

  const [fileName, setFileName] = useState('');
  const [contacts, setContacts] = useState([]); // { id, rowNum, name, rawPhone, formattedPhone, isValid, error }
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [parseError, setParseError] = useState('');

  const [showUploadedData, setShowUploadedData] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [rowFilter, setRowFilter] = useState('all'); // 'all' | 'selected' | 'unselected' | 'valid' | 'invalid'

  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const validContacts = useMemo(() => contacts.filter((c) => c.isValid), [contacts]);
  const invalidContacts = useMemo(() => contacts.filter((c) => !c.isValid), [contacts]);

  const filteredContacts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return contacts.filter((c) => {
      if (rowFilter === 'selected' && !selectedIds.has(c.id)) return false;
      if (rowFilter === 'unselected' && (selectedIds.has(c.id) || !c.isValid)) return false;
      if (rowFilter === 'valid' && !c.isValid) return false;
      if (rowFilter === 'invalid' && c.isValid) return false;

      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.rawPhone.toLowerCase().includes(q) ||
        c.formattedPhone.includes(q)
      );
    });
  }, [contacts, rowFilter, searchTerm, selectedIds]);

  const filteredValidIds = useMemo(
    () => filteredContacts.filter((c) => c.isValid).map((c) => c.id),
    [filteredContacts]
  );

  const allFilteredValidSelected =
    filteredValidIds.length > 0 && filteredValidIds.every((id) => selectedIds.has(id));
  const someFilteredValidSelected =
    filteredValidIds.some((id) => selectedIds.has(id)) && !allFilteredValidSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someFilteredValidSelected;
    }
  }, [someFilteredValidSelected]);

  const downloadSampleTemplate = () => {
    const wsData = [
      ['Name', 'Phone No'],
      ['Rahul Sharma', '9876543210'],
      ['Priya Patel', '9811223344'],
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 24 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Contacts');
    XLSX.writeFile(wb, 'whatsapp_notification_template.xlsx');
    toast.success('Sample Excel downloaded with 2 headers: Name and Phone No');
  };

  const processFile = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      toast.error('Please upload a valid .xlsx, .xls, or .csv file');
      return;
    }

    setParseError('');
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buffer), {
        type: 'array',
        cellDates: false,
      });

      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        raw: true,
        defval: '',
      });

      const nonEmptyRows = matrix.filter(
        (row) => Array.isArray(row) && row.some((cell) => stringifyCell(cell) !== '')
      );

      if (nonEmptyRows.length < 2) {
        setParseError('The uploaded sheet has no data rows beneath the headers.');
        toast.error('Uploaded sheet is empty');
        return;
      }

      const rawHeaderRow = nonEmptyRows[0];
      // Trim trailing blank cells in the header row
      let lastNonEmptyCol = -1;
      rawHeaderRow.forEach((cell, idx) => {
        if (stringifyCell(cell) !== '') lastNonEmptyCol = idx;
      });
      const activeHeaders = rawHeaderRow
        .slice(0, lastNonEmptyCol + 1)
        .map((cell, idx) => ({ idx, raw: stringifyCell(cell), norm: normalizeHeader(cell) }))
        .filter((h) => h.raw !== '');

      if (activeHeaders.length !== 2) {
        const msg = `Sheet must contain exactly 2 headers: "Name" and "Phone No". Found ${activeHeaders.length} column(s)${
          activeHeaders.length ? ` (${activeHeaders.map((h) => h.raw).join(', ')})` : ''
        }.`;
        setParseError(msg);
        toast.error(msg);
        return;
      }

      const nameCol = activeHeaders.find((h) => NAME_HEADER_ALIASES.has(h.norm));
      const phoneCol = activeHeaders.find((h) => PHONE_HEADER_ALIASES.has(h.norm));

      if (!nameCol || !phoneCol || nameCol.idx === phoneCol.idx) {
        const msg = `Invalid headers (${activeHeaders.map((h) => h.raw).join(', ')}). Required 2 headers: "Name" and "Phone No".`;
        setParseError(msg);
        toast.error(msg);
        return;
      }

      const parsed = [];
      const seenPhones = new Set();
      let dupes = 0;

      for (let r = 1; r < nonEmptyRows.length; r++) {
        const row = nonEmptyRows[r];
        const rawName = stringifyCell(row[nameCol.idx]);
        const rawPhone = stringifyCell(row[phoneCol.idx]);

        if (!rawName && !rawPhone) continue;

        const phoneCheck = normalizePhone(rawPhone);
        if (phoneCheck.valid) {
          if (seenPhones.has(phoneCheck.formatted)) {
            dupes++;
            continue;
          }
          seenPhones.add(phoneCheck.formatted);
        }

        const cleanName = rawName || 'Member';
        let error = '';
        if (!rawPhone) {
          error = 'Missing phone number';
        } else if (!phoneCheck.valid) {
          error = 'Invalid phone number (need 10+ digits)';
        }

        parsed.push({
          id: `row_${r}_${phoneCheck.formatted || rawPhone || Math.random()}`,
          rowNum: r + 1,
          name: cleanName,
          rawPhone: rawPhone || '—',
          formattedPhone: phoneCheck.formatted,
          isValid: phoneCheck.valid,
          error,
        });
      }

      if (parsed.length === 0) {
        setParseError('No contacts found in the uploaded sheet.');
        toast.error('No contacts found in file');
        return;
      }

      const initialSelected = new Set(parsed.filter((c) => c.isValid).map((c) => c.id));
      setFileName(file.name);
      setContacts(parsed);
      setSelectedIds(initialSelected);
      setDuplicateCount(dupes);
      setShowUploadedData(true);
      setRowFilter('all');
      setSearchTerm('');

      toast.success(
        `Loaded ${parsed.length} contacts (${initialSelected.size} valid selected${dupes > 0 ? `, ${dupes} duplicates removed` : ''})`
      );
    } catch (err) {
      console.error('Excel parse error:', err);
      setParseError('Failed to read Excel file. Please check the file format.');
      toast.error('Failed to read Excel file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleOne = (contact) => {
    if (!contact.isValid) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(contact.id)) {
        next.delete(contact.id);
      } else {
        next.add(contact.id);
      }
      return next;
    });
  };

  const handleToggleFilteredValid = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredValidSelected) {
        filteredValidIds.forEach((id) => next.delete(id));
      } else {
        filteredValidIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleSelectAllValid = () => {
    setSelectedIds(new Set(validContacts.map((c) => c.id)));
  };

  const handleUnselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleRemoveRow = (id) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleClearFile = () => {
    setFileName('');
    setContacts([]);
    setSelectedIds(new Set());
    setDuplicateCount(0);
    setParseError('');
    setSearchTerm('');
    setRowFilter('all');
  };

  const selectedRecipients = useMemo(
    () => contacts.filter((c) => c.isValid && selectedIds.has(c.id)),
    [contacts, selectedIds]
  );

  const handleSendBulk = async () => {
    if (selectedRecipients.length === 0) {
      toast.error('Please select at least one valid contact');
      return;
    }
    if (!message.trim()) {
      toast.error('Please enter a notification message');
      return;
    }

    setSending(true);
    try {
      const response = await api.post('/whatsapp/send-custom-bulk-notification', {
        recipients: selectedRecipients.map((c) => ({
          name: c.name,
          phone: c.formattedPhone || c.rawPhone,
        })),
        message: message.trim(),
      });

      if (response.data?.success) {
        toast.success(
          `Queued ${response.data.total} WhatsApp messages from "${fileName}" — sending in background. Check Logs for live delivery status.`,
          { duration: 6000 }
        );
        setMessage('');
        if (onSent) onSent();
      }
    } catch (error) {
      console.error('Error sending Excel bulk notification:', error);
      toast.error(error.response?.data?.detail || 'Failed to send bulk notifications');
    } finally {
      setSending(false);
    }
  };

  const previewSampleName = selectedRecipients[0]?.name || validContacts[0]?.name || '[Name]';

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            Import Excel Sheet & Send Bulk WhatsApp
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Upload an Excel/CSV file with exactly 2 headers (<strong>Name</strong> and <strong>Phone No</strong>), review recipients, and send bulk messages.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSampleTemplate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-medium transition-colors self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Download Sample Excel (2 Columns)
        </button>
      </div>

      {/* Dropzone / Upload Box */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const droppedFile = e.dataTransfer?.files?.[0];
          if (droppedFile) processFile(droppedFile);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : contacts.length > 0
            ? 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50/70'
            : 'border-gray-300 bg-gray-50/70 hover:border-blue-400 hover:bg-blue-50/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={(e) => processFile(e.target.files?.[0])}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <div className="p-3 rounded-full bg-white shadow-sm border border-gray-200">
            <Upload className="h-6 w-6 text-blue-600" />
          </div>
          {fileName ? (
            <>
              <p className="text-sm font-semibold text-gray-800">
                Loaded: <span className="text-emerald-700">{fileName}</span>
              </p>
              <p className="text-xs text-gray-500">
                Click or drop another Excel/CSV file here to replace
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-gray-800">
                Click to upload or drag & drop your Excel / CSV file
              </p>
              <p className="text-xs text-gray-500">
                Supported formats: .xlsx, .xls, .csv • Required headers only: <code className="bg-white px-1.5 py-0.5 rounded border text-gray-700">Name</code> &amp; <code className="bg-white px-1.5 py-0.5 rounded border text-gray-700">Phone No</code>
              </p>
            </>
          )}
        </div>
      </div>

      {/* Parse Error Banner */}
      {parseError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-red-700">{parseError}</div>
        </div>
      )}

      {/* Uploaded Data Summary & Controls */}
      {contacts.length > 0 && (
        <>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-gray-200 text-gray-800">
                Total Rows: {contacts.length}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                <CheckCircle className="h-3.5 w-3.5" />
                Valid: {validContacts.length}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                <UserCheck className="h-3.5 w-3.5" />
                Selected: {selectedRecipients.length}
              </span>
              {invalidContacts.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Invalid: {invalidContacts.length}
                </span>
              )}
              {duplicateCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  Duplicates Skipped: {duplicateCount}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowUploadedData((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 rounded-lg text-xs font-semibold transition-colors shadow-sm"
              >
                {showUploadedData ? <EyeOff className="h-4 w-4 text-gray-600" /> : <Eye className="h-4 w-4 text-blue-600" />}
                {showUploadedData ? 'Hide Uploaded Data' : `Show Uploaded Data (${contacts.length})`}
              </button>

              <button
                type="button"
                onClick={handleSelectAllValid}
                className="inline-flex items-center gap-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition-colors"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Select All Valid
              </button>

              <button
                type="button"
                onClick={handleUnselectAll}
                className="inline-flex items-center gap-1 px-3 py-2 bg-white hover:bg-gray-100 text-gray-600 border border-gray-200 rounded-lg text-xs font-semibold transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Unselect All
              </button>

              <button
                type="button"
                onClick={handleClearFile}
                className="inline-flex items-center gap-1 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Clear File
              </button>
            </div>
          </div>

          {/* Toggleable Uploaded Data Table */}
          {showUploadedData && (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              {/* Filter Bar */}
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-1.5 flex-1 min-w-[220px] max-w-md">
                  <Search className="h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search uploaded name or phone..."
                    className="bg-transparent outline-none flex-1 text-sm"
                  />
                  {searchTerm && (
                    <button type="button" onClick={() => setSearchTerm('')} className="text-gray-400 hover:text-gray-600">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={rowFilter}
                    onChange={(e) => setRowFilter(e.target.value)}
                    className="bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Rows ({contacts.length})</option>
                    <option value="selected">Selected Only ({selectedRecipients.length})</option>
                    <option value="unselected">Unselected ({validContacts.length - selectedRecipients.length})</option>
                    <option value="valid">Valid Only ({validContacts.length})</option>
                    {invalidContacts.length > 0 && (
                      <option value="invalid">Invalid Only ({invalidContacts.length})</option>
                    )}
                  </select>
                </div>
              </div>

              {/* Contacts Table */}
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 sticky top-0 z-10 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left w-10">
                        <input
                          ref={selectAllRef}
                          type="checkbox"
                          checked={allFilteredValidSelected}
                          onChange={handleToggleFilteredValid}
                          disabled={filteredValidIds.length === 0}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          title="Select / unselect all visible valid contacts"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone No.</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {filteredContacts.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-8 text-sm text-gray-500">
                          No uploaded contacts match your current search/filter.
                        </td>
                      </tr>
                    ) : (
                      filteredContacts.map((contact, idx) => {
                        const isSelected = selectedIds.has(contact.id);
                        return (
                          <tr
                            key={contact.id}
                            onClick={() => handleToggleOne(contact)}
                            className={`transition-colors ${
                              contact.isValid ? 'cursor-pointer hover:bg-blue-50/40' : 'bg-red-50/40'
                            } ${isSelected ? 'bg-blue-50/20' : ''}`}
                          >
                            <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={!contact.isValid}
                                onChange={() => handleToggleOne(contact)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-40 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-2.5 text-xs text-gray-500 font-mono">{idx + 1}</td>
                            <td className="px-4 py-2.5 text-sm font-medium text-gray-900">{contact.name}</td>
                            <td className="px-4 py-2.5 text-sm text-gray-700 font-mono">
                              {contact.rawPhone}
                              {contact.isValid && contact.formattedPhone !== contact.rawPhone && (
                                <span className="ml-2 text-[11px] text-gray-400">(+{contact.formattedPhone})</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {contact.isValid ? (
                                isSelected ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                                    <CheckCircle className="h-3 w-3" />
                                    Selected
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                    Unselected
                                  </span>
                                )
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                  <AlertCircle className="h-3 w-3" />
                                  {contact.error}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(contact.id)}
                                className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                                title="Remove contact"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Message Composer & Send */}
          <div className="space-y-4 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notification Message <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter your bulk WhatsApp message here..."
                  rows="4"
                  className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                />
                <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                  {message.length} characters
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-2 flex items-center gap-2">
                <Info className="h-4 w-4" />
                This message will be sent to all {selectedRecipients.length} selected Excel contacts with their name in the header.
              </p>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <p className="text-sm text-blue-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>
                  <strong>Template Preview:</strong> &quot;Hi {previewSampleName}, *Gym Notification* {message || '[Your message here]'}&quot;
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleSendBulk}
              disabled={sending || selectedRecipients.length === 0 || !message.trim()}
              className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 text-white font-semibold py-3 rounded-xl hover:shadow-lg hover:scale-[1.01] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {sending ? (
                <>
                  <Loader className="h-5 w-5 animate-spin" />
                  Queuing {selectedRecipients.length} messages...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Send Bulk Message to {selectedRecipients.length} {selectedRecipients.length === 1 ? 'Contact' : 'Contacts'}
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ExcelWhatsAppBulkImport;
