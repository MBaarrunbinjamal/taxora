import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import './workspace.css';
import { Card, DataTable, EmptyState, PageHeader, StatCard, DisclaimerBanner, Button, Field } from '../ui';

const configs = {
  income: { title: 'Income management', desc: 'Record payments from clients, platforms and independent work.', endpoint: '/income', columns: [['source', 'Source / payer'], ['description', 'Description'], ['date', 'Date'], ['amount', 'Amount'], ['currency', 'Currency']], fields: [['source', 'Source / payer', 'text'], ['amount', 'Amount', 'number'], ['date', 'Payment date', 'date'], ['currency', 'Currency code', 'text'], ['description', 'Description', 'text']] },
  withholding: { title: 'Withholding tracker', desc: 'Organize tax deductions, payer details and certificate references.', endpoint: '/withholding', columns: [['source', 'Payer'], ['certificateNumber', 'Certificate reference'], ['date', 'Date'], ['amount', 'Amount'], ['currency', 'Currency']], fields: [['source', 'Payer', 'text'], ['amount', 'Amount withheld', 'number'], ['date', 'Date', 'date'], ['certificateNumber', 'Certificate reference', 'text'], ['currency', 'Currency code', 'text']] },
  expenses: { title: 'Expense management', desc: 'Keep business-related costs and supporting evidence organized.', endpoint: '/expenses', columns: [['vendor', 'Vendor'], ['category', 'Category'], ['date', 'Date'], ['amount', 'Amount'], ['currency', 'Currency']], fields: [['vendor', 'Vendor', 'text'], ['category', 'Category', 'text'], ['amount', 'Amount', 'number'], ['date', 'Date', 'date'], ['currency', 'Currency code', 'text'], ['description', 'Description', 'text']] },
  documents: { title: 'Document vault', desc: 'A private place for invoices, receipts and supporting statements.', endpoint: '/documents', columns: [['filename', 'File name'], ['mimeType', 'File type'], ['size', 'Size (bytes)'], ['createdAt', 'Uploaded']] },
  reports: { title: 'Reports & statements', desc: 'Review financial summaries and export your own records.', endpoint: '/reports/summary', columns: [['name', 'Report'], ['incomeTotal', 'Income total'], ['expenseTotal', 'Expense total'], ['withholdingTotal', 'Withholding total'], ['periodLabel', 'Period']] },
  notifications: { title: 'Notifications', desc: 'Account reminders and updates related to your workspace.', endpoint: '/notifications', columns: [['title', 'Notification'], ['message', 'Details'], ['createdAt', 'Date'], ['read', 'Read']], fields: [['title', 'Notification title', 'text'], ['message', 'Message', 'text'], ['type', 'Type', 'text']] },
  users: { title: 'User management', desc: 'Review platform accounts and account status.', endpoint: '/admin/users', columns: [['username', 'Username'], ['email', 'Email'], ['role', 'Role'], ['status', 'Status'], ['createdAt', 'Created']] },
  roles: { title: 'Roles & permissions', desc: 'Manage approved permission sets. The super_admin role is reserved.', endpoint: '/admin/rbac/roles', columns: [['name', 'Role'], ['permissionsLabel', 'Permissions']], fields: [['name', 'Role key', 'text'], ['permissions', 'Permission keys (comma-separated)', 'textarea']] },
  'tax-rules': { title: 'Tax rule management', desc: 'Manage versioned tax-year rule sets with review and approval controls.', endpoint: '/admin/tax-rules', columns: [['name', 'Rule set'], ['taxYear', 'Tax year'], ['version', 'Version'], ['status', 'Workflow status']], fields: [['name', 'Rule set name', 'text'], ['taxYear', 'Tax year', 'text'], ['version', 'Version', 'number'], ['regime', 'Regime', 'text'], ['sourceUrl', 'Source URL', 'url'], ['notes', 'Notes', 'text']] },
  content: { title: 'Content & knowledge base', desc: 'Maintain product guidance and help articles through review workflows.', endpoint: '/admin/content', columns: [['title', 'Title'], ['category', 'Category'], ['status', 'Workflow status'], ['updatedAt', 'Updated']], fields: [['title', 'Title', 'text'], ['category', 'Category', 'text'], ['summary', 'Summary', 'text'], ['body', 'Content', 'textarea'], ['sourceUrl', 'Source URL', 'url']] },
  support: { title: 'Support inbox', desc: 'Review customer support requests and update ticket status.', endpoint: '/admin/support-tickets', columns: [['subject', 'Subject'], ['email', 'Email'], ['priority', 'Priority'], ['status', 'Status'], ['createdAt', 'Created']] },
  'support-center': { title: 'Support center', desc: 'Create and track support requests linked to your account.', endpoint: '/support-tickets', columns: [['subject', 'Subject'], ['priority', 'Priority'], ['status', 'Status'], ['createdAt', 'Created']], fields: [['subject', 'Subject', 'text'], ['message', 'Message', 'textarea'], ['priority', 'Priority', 'text'], ['category', 'Category', 'text']] },
  'privacy-requests': { title: 'Privacy requests', desc: 'Review user requests for data export, correction or deletion.', endpoint: '/admin/privacy-requests', columns: [['type', 'Request'], ['userId', 'User ID'], ['status', 'Status'], ['createdAt', 'Submitted'], ['adminNote', 'Staff note']] },
  announcements: { title: 'Announcements', desc: 'Prepare platform-wide notices for authorized publication.', endpoint: '/admin/announcements', columns: [['title', 'Title'], ['audience', 'Audience'], ['publishAt', 'Publish date'], ['status', 'Status']], fields: [['title', 'Title', 'text'], ['audience', 'Audience', 'text'], ['message', 'Message', 'textarea'], ['publishAt', 'Publish date', 'date']] },
  'audit-logs': { title: 'Audit logs', desc: 'Review recorded administrative and security events.', endpoint: '/admin/audit-logs', columns: [['action', 'Action'], ['target', 'Target'], ['actorId', 'Actor ID'], ['createdAt', 'Timestamp']] },
  analytics: { title: 'Admin analytics', desc: 'Platform-wide operational counts returned by the server.', endpoint: '/admin/analytics', columns: [['metric', 'Metric'], ['value', 'Value']] },
  settings: { title: 'System settings', desc: 'Review and manage platform configuration records.', endpoint: '/admin/settings', columns: [['key', 'Setting'], ['value', 'Value'], ['description', 'Description'], ['updatedAt', 'Updated']], fields: [['key', 'Setting key', 'text'], ['value', 'Setting value', 'text'], ['description', 'Description', 'text']] },
  'currency-rates': { title: 'Manual currency rates', desc: 'Maintain indicative currency rates relative to PKR.', endpoint: '/admin/currency-rates', columns: [['code', 'Code'], ['name', 'Currency'], ['rateToPKR', '1 unit in PKR'], ['activeLabel', 'Status'], ['updatedAt', 'Updated']], fields: [['code', 'Currency code', 'text'], ['name', 'Currency name', 'text'], ['rateToPKR', 'Rate to PKR', 'number'], ['active', 'Active (true / false)', 'text']] }
};

function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default function ResourceModule({ resource }) {
  const cfg = configs[resource] || configs.analytics;
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [availablePermissions, setAvailablePermissions] = useState([]);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const response = await api.get(cfg.endpoint);
      const data = response?.data ?? response?.items ?? response;
      if (resource === 'roles') {
        const custom = Array.isArray(data) ? data : [];
        setAvailablePermissions(response?.availablePermissions || []);
        const roleMap = new Map(Object.entries(response?.defaults || {}).filter(([name]) => name !== 'super_admin').map(([name, permissions]) => [name, { name, permissions, permissionsLabel: permissions.join(', '), isDefault: true }]));
        custom.forEach(item => roleMap.set(item.name, { ...item, permissionsLabel: (item.permissions || []).join(', '), isDefault: false }));
        setItems([...roleMap.values()]);
      } else if (Array.isArray(data)) {
        setItems(data.map(item => resource === 'currency-rates' ? { ...item, activeLabel: item.active ? 'Active' : 'Inactive' } : item));
      } else if (resource === 'reports' && data && typeof data === 'object') {
        setItems([{ name: 'Financial summary', ...data, periodLabel: `${data.period?.from || 'Beginning'} → ${data.period?.to || 'Present'}` }]);
      } else if (resource === 'analytics' && data && typeof data === 'object') {
        setItems(Object.entries(data).map(([metric, value]) => ({ metric, value: typeof value === 'object' ? JSON.stringify(value) : String(value) })));
      } else if (data && typeof data === 'object' && data._id) setItems([data]);
      else setItems([]);
    } catch (loadError) {
      setItems([]);
      setError(loadError.message || 'Could not load records from the API.');
    } finally {
      setBusy(false);
    }
  }, [cfg.endpoint, resource]);

  useEffect(() => { load(); }, [load]);

  const save = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (resource === 'roles') {
        const name = String(form.name || '').trim().toLowerCase();
        const permissions = String(form.permissions || '').split(',').map(value => value.trim()).filter(Boolean);
        await api.put(`/admin/rbac/roles/${encodeURIComponent(name)}`, { name, permissions });
      } else if (resource === 'currency-rates') {
        await api.put('/admin/currency-rates', { ...form, rateToPKR: Number(form.rateToPKR), active: String(form.active ?? 'true').toLowerCase() !== 'false' });
      } else {
        const payload = { ...form };
        if (['income', 'expenses', 'withholding'].includes(resource)) payload.amount = Number(payload.amount);
        if (resource === 'tax-rules') payload.version = Number(payload.version || 1);
        await api.post(cfg.endpoint, payload);
      }
      setForm({});
      setShowForm(false);
      await load();
      setError('Record saved successfully.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save record.');
    } finally {
      setBusy(false);
    }
  };

  const exportReport = async format => {
    setBusy(true);
    setError('');
    try {
      const blob = await api.download(`/reports/export.${format}`);
      downloadBlob(blob, `taxora-financial-report.${format}`);
    } catch (exportError) {
      setError(exportError.message || `Could not export ${format.toUpperCase()} report.`);
    } finally { setBusy(false); }
  };

  const upload = async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      for (const file of files) {
        const body = new FormData();
        body.append('file', file);
        await api.post('/documents/upload', body);
      }
      await load();
      setError(`${files.length} document(s) uploaded successfully.`);
    } catch (uploadError) {
      setError(uploadError.message || 'Document upload failed.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  const downloadDocument = async item => {
    try {
      const blob = await api.download(`/documents/${encodeURIComponent(item._id)}/download`);
      downloadBlob(blob, item.filename || 'taxora-document');
    } catch (downloadError) { setError(downloadError.message || 'Document download failed.'); }
  };

  const deleteDocument = async item => {
    if (!window.confirm(`Delete ${item.filename || 'this document'}?`)) return;
    try {
      await api.delete(`/documents/${encodeURIComponent(item._id)}`);
      await load();
      setError('Document deleted.');
    } catch (deleteError) { setError(deleteError.message || 'Document deletion failed.'); }
  };

  const editRecord = async item => {
    const field = ({ income: 'amount', expenses: 'amount', withholding: 'amount', notifications: 'message', 'support-center': 'message', announcements: 'title', settings: 'value' })[resource];
    if (!field) return;
    const nextValue = window.prompt(`Update ${field}:`, String(item[field] ?? ''));
    if (nextValue === null) return;
    const payload = { [field]: ['income', 'expenses', 'withholding'].includes(resource) ? Number(nextValue) : nextValue };
    if (['income', 'expenses', 'withholding'].includes(resource) && (!Number.isFinite(payload[field]) || payload[field] < 0)) {
      setError('Enter a valid non-negative amount.');
      return;
    }
    try {
      await api.put(`${cfg.endpoint}/${encodeURIComponent(item._id)}`, payload);
      await load();
      setError('Record updated.');
    } catch (editError) { setError(editError.message || 'Could not update record.'); }
  };

  const deleteRecord = async item => {
    if (!window.confirm('Delete this record? This action cannot be undone.')) return;
    try {
      await api.delete(`${cfg.endpoint}/${encodeURIComponent(item._id)}`);
      await load();
      setError('Record deleted.');
    } catch (deleteError) { setError(deleteError.message || 'Could not delete record.'); }
  };

  const updateUserStatus = async (item, status) => {
    try {
      await api.patch(`/admin/users/${encodeURIComponent(item._id)}/status`, { status });
      await load();
      setError(`Account status changed to ${status}.`);
    } catch (actionError) { setError(actionError.message || 'Could not update user status.'); }
  };

  const updateUserRole = async item => {
    const role = window.prompt('Set role to user or admin (super_admin is reserved):', item.role || 'user');
    if (!role) return;
    try {
      await api.patch(`/admin/users/${encodeURIComponent(item._id)}/role`, { role: role.trim() });
      await load();
      setError('User role updated.');
    } catch (actionError) { setError(actionError.message || 'Could not update user role.'); }
  };

  const updateWorkflow = async (item, action, decision) => {
    const endpoint = resource === 'tax-rules' ? 'tax-rules' : 'content';
    const suffix = action === 'submit' ? '/submit-review' : action === 'review' ? '/review' : '/publish';
    try {
      if (action === 'review') await api.patch(`/admin/${endpoint}/${encodeURIComponent(item._id)}${suffix}`, { decision, note: '' });
      else await api.post(`/admin/${endpoint}/${encodeURIComponent(item._id)}${suffix}`, {});
      await load();
      setError(`${endpoint} workflow updated.`);
    } catch (actionError) { setError(actionError.message || 'Workflow action failed.'); }
  };

  const updatePrivacyRequest = async item => {
    const status = window.prompt('Enter request status: pending, in-progress, completed, rejected', item.status || 'in-progress');
    if (!status) return;
    const adminNote = window.prompt('Optional staff note:', item.adminNote || '');
    try {
      await api.patch(`/admin/privacy-requests/${encodeURIComponent(item._id)}`, { status, adminNote: adminNote || '' });
      await load();
      setError('Privacy request updated.');
    } catch (actionError) { setError(actionError.message || 'Could not update privacy request.'); }
  };

  const updateSupport = async item => {
    const status = window.prompt('Enter ticket status: new, in-progress, waiting-for-user, escalated, resolved, closed', item.status || 'in-progress');
    if (!status) return;
    const internalNote = window.prompt('Optional internal note (staff only):', '');
    try {
      await api.patch(`/admin/support-tickets/${encodeURIComponent(item._id)}/workflow`, { status, internalNote: internalNote || '' });
      await load();
      setError('Support ticket updated.');
    } catch (actionError) { setError(actionError.message || 'Could not update support ticket.'); }
  };

  const actionCell = item => {
    if (resource === 'documents') return <div className="tx-row-actions"><button type="button" onClick={() => downloadDocument(item)}>Download</button><button type="button" onClick={() => deleteDocument(item)}>Delete</button></div>;
    if (resource === 'users') return <div className="tx-row-actions"><button type="button" onClick={() => updateUserStatus(item, item.status === 'active' ? 'suspended' : 'active')}>{item.status === 'active' ? 'Suspend' : 'Activate'}</button><button type="button" onClick={() => updateUserRole(item)}>Change role</button></div>;
    if (resource === 'tax-rules' || resource === 'content') {
      if (item.status === 'draft' || item.status === 'rejected') return <button type="button" onClick={() => updateWorkflow(item, 'submit')}>Submit for review</button>;
      if (item.status === 'pending-review') return <div className="tx-row-actions"><button type="button" onClick={() => updateWorkflow(item, 'review', 'approved')}>Approve</button><button type="button" onClick={() => updateWorkflow(item, 'review', 'rejected')}>Reject</button></div>;
      if (item.status === 'approved') return <button type="button" onClick={() => updateWorkflow(item, 'publish')}>Publish</button>;
    }
    if (resource === 'support') return <button type="button" onClick={() => updateSupport(item)}>Update ticket</button>;
    if (['income', 'expenses', 'withholding', 'notifications', 'support-center', 'announcements', 'settings'].includes(resource)) return <div className="tx-row-actions"><button type="button" onClick={() => editRecord(item)}>Edit</button><button type="button" onClick={() => deleteRecord(item)}>Delete</button></div>;
    if (resource === 'privacy-requests') return <button type="button" onClick={() => updatePrivacyRequest(item)}>Review request</button>;
    return '—';
  };

  const columns = cfg.columns.map(([key, label]) => ({ key, label }));
  const rows = items.map(item => ({ ...item, __actions: actionCell(item) }));
  if (['documents', 'users', 'tax-rules', 'content', 'support', 'privacy-requests', 'income', 'expenses', 'withholding', 'notifications', 'support-center', 'announcements', 'settings'].includes(resource)) columns.push({ key: '__actions', label: 'Actions' });

  const headerAction = resource === 'reports' ? <div className="tx-header-actions"><Button onClick={() => exportReport('csv')} disabled={busy}>CSV</Button><Button onClick={() => exportReport('pdf')} disabled={busy}>PDF</Button><Button onClick={() => exportReport('xlsx')} disabled={busy}>Excel</Button></div>
    : resource === 'documents' ? <Button onClick={() => document.getElementById('tx-file-upload')?.click()} disabled={busy}>Add documents</Button>
      : cfg.fields ? <Button onClick={() => setShowForm(value => !value)} disabled={busy}>{showForm ? 'Close form' : '＋ Add record'}</Button>
        : <Button variant="secondary" onClick={load} disabled={busy}>Refresh</Button>;

  return (
    <div className="tx-module">
      <PageHeader eyebrow={resource.startsWith('currency') ? 'CURRENCY MANAGEMENT' : 'TAXORA WORKSPACE'} title={cfg.title} description={cfg.desc} action={headerAction} />
      {error && <div className="tx-module-message" role="status">{error}</div>}

      {showForm && cfg.fields && (
        <Card title="New record" description="The form submits validated fields to the matching backend endpoint.">
          {resource === 'roles' && <p className="tx-muted">Available permissions: {availablePermissions.join(', ')}</p>}
          <form className="tx-module-form" onSubmit={save}>
            {cfg.fields.map(([key, label, type]) => <Field key={key} label={label}>
              {type === 'textarea' ? <textarea required={key !== 'permissions'} rows="3" value={form[key] || ''} onChange={event => setForm({ ...form, [key]: event.target.value })} />
                : <input required={key !== 'description' && key !== 'notes'} type={type} step={type === 'number' ? 'any' : undefined} value={form[key] ?? (key === 'active' ? 'true' : '')} onChange={event => setForm({ ...form, [key]: event.target.value })} />}
            </Field>)}
            <Button disabled={busy}>{busy ? 'Saving…' : 'Save record'}</Button>
          </form>
        </Card>
      )}

      {resource === 'documents' && <input id="tx-file-upload" type="file" multiple hidden onChange={upload} />}

      <div className="tx-module-stats">
        <StatCard label="Records loaded" value={items.length} detail={busy ? 'Refreshing…' : 'Current API response'} />
        <StatCard label="Data connection" value={error && !items.length ? 'Check status' : 'API connected'} detail="Server remains the source of truth" />
        <StatCard label="Workspace status" value="Active" detail="Authenticated session" />
      </div>

      <Card title="Records" description="Only records returned by the authenticated API are displayed." action={<Button variant="secondary" onClick={load} disabled={busy}>Refresh</Button>}>
        {rows.length ? <DataTable columns={columns} rows={rows} /> : <EmptyState title={busy ? 'Loading records' : 'No records to display'} description={error || 'No records have been returned for this section yet.'} />}
      </Card>

      {(resource === 'tax-rules' || resource === 'content') && <DisclaimerBanner>Workflow actions are permission-controlled. Authors cannot approve their own submissions, and only approved records can be published.</DisclaimerBanner>}
      {resource === 'reports' && <DisclaimerBanner>Amounts remain in their original currencies. The summary is based on user-entered records and is not an official tax assessment.</DisclaimerBanner>}
      {resource === 'currency-rates' && <DisclaimerBanner>Rates are manually maintained with PKR as the base. They are indicative only and are not live bank or official settlement rates.</DisclaimerBanner>}
    </div>
  );
}
