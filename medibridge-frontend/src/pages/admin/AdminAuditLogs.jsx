import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/admin';
import toast from 'react-hot-toast';

const TARGET_TYPES = ['user', 'medicine', 'kit', 'order', 'delivery', 'purchase_request', 'system'];

const actionColor = (action = '') => {
  const a = action.toUpperCase();
  if (a.includes('APPROVED') || a.includes('SUCCESS') || a.includes('CONFIRMED')) return 'bg-emerald-100 text-emerald-700';
  if (a.includes('REJECTED') || a.includes('FAILED') || a.includes('EXPIRED') || a.includes('DELETED')) return 'bg-red-100 text-red-700';
  if (a.includes('SYSTEM') || a.includes('SCHEDULED')) return 'bg-blue-100 text-blue-700';
  if (a.includes('PENDING') || a.includes('FLAGGED')) return 'bg-amber-100 text-amber-700';
  return 'bg-gray-100 text-gray-700';
};

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [stats, setStats] = useState({
    total_logs: 0,
    logs_today: 0,
    logs_this_week: 0,
    system_events_today: 0,
  });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    action: '',
    target_type: '',
    actor: '',
    date_from: '',
    date_to: '',
    is_system: false,
  });

  const fetchMeta = async () => {
    try {
      const [statsRes, actionsRes] = await Promise.all([adminApi.getAuditLogStats(), adminApi.getAuditLogActions()]);
      setStats(statsRes.data.data || stats);
      setActions(actionsRes.data.data?.actions || []);
    } catch {
      toast.error('Failed to load audit log metadata');
    }
  };

  const fetchLogs = async (targetPage = 1, nextFilters = filters) => {
    setLoading(true);
    try {
      const params = { page: targetPage };
      if (nextFilters.action) params.action = nextFilters.action;
      if (nextFilters.target_type) params.target_type = nextFilters.target_type;
      if (nextFilters.date_from) params.date_from = nextFilters.date_from;
      if (nextFilters.date_to) params.date_to = nextFilters.date_to;
      if (nextFilters.is_system) params.is_system = true;
      if (nextFilters.actor && /^\d+$/.test(nextFilters.actor.trim())) {
        params.actor_id = Number(nextFilters.actor.trim());
      }

      const { data } = await adminApi.getAuditLogs(params);
      const payload = data.data || {};
      setLogs(payload.items || []);
      setPage(payload.page || 1);
      setPages(payload.pages || 1);
      setTotal(payload.total || 0);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeta();
    fetchLogs(1);
  }, []);

  const visibleLogs = useMemo(() => {
    const actor = filters.actor.trim().toLowerCase();
    if (!actor || /^\d+$/.test(actor)) return logs;
    return logs.filter((l) => (l.actor_name || '').toLowerCase().includes(actor));
  }, [logs, filters.actor]);

  const clearFilters = () => {
    const next = { action: '', target_type: '', actor: '', date_from: '', date_to: '', is_system: false };
    setFilters(next);
    fetchLogs(1, next);
  };

  const exportCsv = () => {
    const rows = visibleLogs.map((l) => ({
      timestamp: l.timestamp,
      actor: l.actor_name,
      action: l.action,
      target_type: l.target_type,
      target_id: l.target_id,
      metadata: JSON.stringify(l.metadata || {}),
    }));
    const headers = ['timestamp', 'actor', 'action', 'target_type', 'target_id', 'metadata'];
    const csv = [headers.join(',')]
      .concat(
        rows.map((r) =>
          headers
            .map((h) => `"${String(r[h] ?? '').replaceAll('"', '""')}"`)
            .join(',')
        )
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Audit Logs</h1>
            <p className="text-sm text-gray-500 mt-1">Security and operational events across the platform.</p>
          </div>
          <button onClick={exportCsv} className="btn-primary">Export CSV</button>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4"><p className="text-xs font-black text-gray-500 uppercase">Total Logs</p><p className="text-2xl font-extrabold mt-1">{stats.total_logs}</p></div>
          <div className="bg-white border border-gray-200 rounded-xl p-4"><p className="text-xs font-black text-gray-500 uppercase">Logs Today</p><p className="text-2xl font-extrabold mt-1">{stats.logs_today}</p></div>
          <div className="bg-white border border-gray-200 rounded-xl p-4"><p className="text-xs font-black text-gray-500 uppercase">Logs This Week</p><p className="text-2xl font-extrabold mt-1">{stats.logs_this_week}</p></div>
          <div className="bg-white border border-gray-200 rounded-xl p-4"><p className="text-xs font-black text-gray-500 uppercase">System Events Today</p><p className="text-2xl font-extrabold mt-1">{stats.system_events_today}</p></div>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3">
          <select value={filters.action} onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))} className="input-field">
            <option value="">All Actions</option>
            {actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={filters.target_type} onChange={(e) => setFilters((f) => ({ ...f, target_type: e.target.value }))} className="input-field">
            <option value="">All Target Types</option>
            {TARGET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="input-field" placeholder="Actor ID or Name" value={filters.actor} onChange={(e) => setFilters((f) => ({ ...f, actor: e.target.value }))} />
          <input type="date" className="input-field" value={filters.date_from} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))} />
          <input type="date" className="input-field" value={filters.date_to} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))} />
          <div className="flex items-center gap-3">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2"><input type="checkbox" checked={filters.is_system} onChange={(e) => setFilters((f) => ({ ...f, is_system: e.target.checked }))} /> System Events Only</label>
          </div>
          <div className="md:col-span-6 flex gap-2">
            <button className="btn-primary" onClick={() => fetchLogs(1)}>Apply Filters</button>
            <button className="px-4 py-2 border border-gray-300 rounded-lg font-bold text-gray-700" onClick={clearFilters}>Clear Filters</button>
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-gray-500 animate-pulse">Loading logs...</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Timestamp', 'Actor', 'Action', 'Target Type', 'Target ID', 'Details'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] uppercase tracking-widest text-gray-500 font-black">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visibleLogs.map((log) => (
                  <React.Fragment key={log.id}>
                    <tr onClick={() => setExpandedId(expandedId === log.id ? null : log.id)} className="cursor-pointer hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs text-gray-600">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className={`px-4 py-3 text-sm ${log.actor_name === 'System' ? 'italic text-gray-500' : 'font-semibold text-gray-900'}`}>{log.actor_name}</td>
                      <td className="px-4 py-3"><span className={`text-[10px] font-black px-2 py-1 rounded-full ${actionColor(log.action)}`}>{log.action}</span></td>
                      <td className="px-4 py-3 text-xs font-semibold text-gray-700">{log.target_type || '—'}</td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-600">{log.target_id ?? '—'}</td>
                      <td className="px-4 py-3 text-xs text-primary-600 font-bold">{expandedId === log.id ? 'Hide' : 'Expand'}</td>
                    </tr>
                    {expandedId === log.id && (
                      <tr>
                        <td colSpan={6} className="px-4 py-4 bg-gray-50">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            {Object.entries(log.metadata || {}).map(([k, v]) => (
                              <div key={k} className="bg-white border border-gray-200 rounded-lg p-3">
                                <p className="text-xs uppercase tracking-widest text-gray-500 font-black">{k}</p>
                                <p className="text-gray-800 mt-1 break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</p>
                              </div>
                            ))}
                            {!Object.keys(log.metadata || {}).length && <p className="text-gray-500 italic">No metadata</p>}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">Showing {visibleLogs.length} of {total} records</p>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => fetchLogs(page - 1)} className="px-3 py-2 border rounded-lg disabled:opacity-50">Previous</button>
            <button disabled={page >= pages} onClick={() => fetchLogs(page + 1)} className="px-3 py-2 border rounded-lg disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAuditLogs;
