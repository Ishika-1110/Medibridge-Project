import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/admin';
import toast from 'react-hot-toast';

const AdminChatbotLogs = () => {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [filters, setFilters] = useState({
    is_emergency: '',
    matched_intent: '',
    start_date: '',
    end_date: '',
  });

  const fetchLogs = async (targetPage = 1, currentFilters = filters) => {
    setLoading(true);
    try {
      const params = { page: targetPage };
      Object.entries(currentFilters).forEach(([k, v]) => {
        if (v !== '') params[k] = v;
      });
      const { data } = await adminApi.getChatbotLogs(params);
      const payload = data.data;
      setLogs(payload.items || []);
      setPage(payload.page || 1);
      setPages(payload.pages || 1);
      setTotal(payload.total || 0);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load chatbot logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, []);

  const summary = useMemo(() => {
    const totalConversations = total;
    const emergencyTriggers = logs.filter((l) => l.is_emergency).length;
    const uniqueSessions = new Set(logs.map((l) => l.session_id)).size;
    const unmatched = logs.filter((l) => l.matched_intent === 'FALLBACK').length;
    return { totalConversations, emergencyTriggers, uniqueSessions, unmatched };
  }, [logs, total]);

  const intentOptions = useMemo(() => {
    const intents = new Set(logs.map((l) => l.matched_intent).filter(Boolean));
    return Array.from(intents).sort();
  }, [logs]);

  const applyFilters = () => fetchLogs(1, filters);
  const resetFilters = () => {
    const next = { is_emergency: '', matched_intent: '', start_date: '', end_date: '' };
    setFilters(next);
    fetchLogs(1, next);
  };

  return (
    <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-6">
        <header>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Chatbot Logs</h1>
          <p className="text-sm text-gray-500 mt-1">Monitor assistant conversations and emergency triggers.</p>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs font-black uppercase tracking-wider text-gray-500">Total Conversations</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">{summary.totalConversations}</p>
          </div>
          <div className="bg-white border border-red-200 rounded-xl p-4">
            <p className="text-xs font-black uppercase tracking-wider text-red-600">Emergency Triggers</p>
            <p className="text-2xl font-extrabold text-red-700 mt-1">{summary.emergencyTriggers}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs font-black uppercase tracking-wider text-gray-500">Unique Sessions</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">{summary.uniqueSessions}</p>
          </div>
          <div className="bg-white border border-amber-200 rounded-xl p-4">
            <p className="text-xs font-black uppercase tracking-wider text-amber-600">Unmatched (Fallback)</p>
            <p className="text-2xl font-extrabold text-amber-700 mt-1">{summary.unmatched}</p>
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          <select
            value={filters.is_emergency}
            onChange={(e) => setFilters((f) => ({ ...f, is_emergency: e.target.value }))}
            className="input-field"
          >
            <option value="">All Messages</option>
            <option value="true">Emergency Only</option>
            <option value="false">Non-Emergency</option>
          </select>
          <select
            value={filters.matched_intent}
            onChange={(e) => setFilters((f) => ({ ...f, matched_intent: e.target.value }))}
            className="input-field"
          >
            <option value="">All Intents</option>
            {intentOptions.map((intent) => (
              <option key={intent} value={intent}>{intent}</option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={filters.start_date}
            onChange={(e) => setFilters((f) => ({ ...f, start_date: e.target.value }))}
            className="input-field"
          />
          <input
            type="datetime-local"
            value={filters.end_date}
            onChange={(e) => setFilters((f) => ({ ...f, end_date: e.target.value }))}
            className="input-field"
          />
          <div className="flex gap-2">
            <button onClick={applyFilters} className="btn-primary w-full justify-center">Apply</button>
            <button onClick={resetFilters} className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-bold text-gray-600">Reset</button>
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-gray-500 animate-pulse">Loading chatbot logs...</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['User', 'Session', 'Message', 'Intent', 'Emergency', 'Timestamp'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => {
                  const expanded = expandedId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => setExpandedId(expanded ? null : log.id)}
                        className={`cursor-pointer hover:bg-gray-50 ${log.is_emergency ? 'bg-red-50/40' : ''}`}
                      >
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">{log.user_name}</td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-600">{log.session_id?.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{(log.user_message || '').slice(0, 60)}</td>
                        <td className="px-4 py-3 text-xs font-bold text-gray-700">{log.matched_intent || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${log.is_emergency ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
                            {log.is_emergency ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{new Date(log.created_at).toLocaleString()}</td>
                      </tr>
                      {expanded && (
                        <tr>
                          <td colSpan={6} className="px-4 py-4 bg-gray-50 border-t border-gray-100">
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-1">User Message</p>
                            <p className="text-sm text-gray-800 mb-3 whitespace-pre-wrap">{log.user_message}</p>
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-1">Bot Response</p>
                            <p className="text-sm text-gray-800 whitespace-pre-wrap">{log.bot_response}</p>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">Page {page} of {pages}</p>
          <div className="flex gap-2">
            <button
              onClick={() => fetchLogs(page - 1)}
              disabled={page <= 1}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-bold text-gray-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => fetchLogs(page + 1)}
              disabled={page >= pages}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-bold text-gray-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminChatbotLogs;
