import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/admin';
import toast from 'react-hot-toast';

const ITEM_TYPES = [
    { value: 'medicine', label: 'Medicine', desc: 'Rules applied to individual medicine requests' },
    { value: 'kit', label: 'Kit', desc: 'Rules applied to kit purchase requests' },
    { value: 'all', label: 'All Items (Fallback)', desc: 'Applied when no specific rule exists for the item type' },
];

const RuleForm = ({ initial, onSubmit, onCancel, isNew }) => {
    const [form, setForm] = useState(initial || {
        item_type: 'medicine', max_quantity_per_request: 50,
        max_quantity_per_month: 200, max_quantity_per_buyer_total: '', note: ''
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(f => ({ ...f, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            ...form,
            max_quantity_per_request: parseInt(form.max_quantity_per_request),
            max_quantity_per_month: parseInt(form.max_quantity_per_month),
            max_quantity_per_buyer_total: form.max_quantity_per_buyer_total ? parseInt(form.max_quantity_per_buyer_total) : null,
        };
        onSubmit(payload);
    };

    return (
        <form onSubmit={handleSubmit} className="p-6 bg-blue-50 border border-blue-200 rounded-xl space-y-4">
            <h3 className="font-extrabold text-blue-900 text-lg">{isNew ? 'New Allocation Rule' : 'Edit Rule'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Item Type</label>
                    <select name="item_type" value={form.item_type} onChange={handleChange} className="input-field" disabled={!isNew}>
                        {ITEM_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    <p className="text-xs text-gray-400 mt-1 font-medium">{ITEM_TYPES.find(t => t.value === form.item_type)?.desc}</p>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Max Per Request</label>
                    <input type="number" name="max_quantity_per_request" value={form.max_quantity_per_request} onChange={handleChange} min="1" className="input-field" required />
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Max Per Month (30-day rolling)</label>
                    <input type="number" name="max_quantity_per_month" value={form.max_quantity_per_month} onChange={handleChange} min="1" className="input-field" required />
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Lifetime Cap <span className="text-gray-400 font-medium">(optional)</span></label>
                    <input type="number" name="max_quantity_per_buyer_total" value={form.max_quantity_per_buyer_total} onChange={handleChange} min="1" className="input-field" placeholder="No cap" />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Internal Note</label>
                    <input type="text" name="note" value={form.note} onChange={handleChange} className="input-field" placeholder="e.g. Default medicine allocation rule" />
                </div>
            </div>
            <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary px-8 py-2">{isNew ? 'Create Rule' : 'Save Changes'}</button>
                <button type="button" onClick={onCancel} className="px-6 py-2 rounded-lg border border-gray-300 text-gray-600 font-bold hover:bg-gray-50 transition">Cancel</button>
            </div>
        </form>
    );
};

const AllocationRules = () => {
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showNew, setShowNew] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const fetchRules = async () => {
        setLoading(true);
        try {
            const { data } = await adminApi.getAllocationRules();
            setRules(data.data || []);
        } catch { toast.error('Failed to load rules.'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchRules(); }, []);

    const handleCreate = async (payload) => {
        try {
            await adminApi.createAllocationRule(payload);
            toast.success('Rule created successfully.');
            setShowNew(false);
            fetchRules();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed to create rule.'); }
    };

    const handleUpdate = async (id, payload) => {
        try {
            await adminApi.updateAllocationRule(id, payload);
            toast.success('Rule updated.');
            setEditingId(null);
            fetchRules();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed to update.'); }
    };

    const handleDeactivate = async (id) => {
        if (!window.confirm('Deactivate this rule? It will no longer be applied to new requests.')) return;
        try {
            await adminApi.deactivateAllocationRule(id);
            toast.success('Rule deactivated.');
            fetchRules();
        } catch { toast.error('Failed to deactivate.'); }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-5xl mx-auto space-y-6">
                <header className="flex justify-between items-end">
                    <div>
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Allocation Rules</h1>
                        <p className="text-gray-500 font-medium mt-1">Configure purchase limits for anti-black-market enforcement.</p>
                    </div>
                    {!showNew && (
                        <button onClick={() => setShowNew(true)} className="btn-primary">+ New Rule</button>
                    )}
                </header>

                {/* Info callout */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 font-medium">
                    <strong>How rules work:</strong> The engine checks item-specific rules first, then falls back to the "All Items" rule. All 6 checks run on every request — failed checks are logged but only hard failures block approval.
                </div>

                {showNew && (
                    <RuleForm
                        isNew
                        onSubmit={handleCreate}
                        onCancel={() => setShowNew(false)}
                    />
                )}

                {loading ? (
                    <div className="text-center py-20 animate-pulse text-gray-400 font-medium">Loading rules...</div>
                ) : rules.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-xl border-2 border-dashed border-gray-300">
                        <p className="text-xl font-bold text-gray-400">No rules configured</p>
                        <p className="text-gray-400 italic mt-1">All checks will be skipped without rules.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {rules.map(rule => (
                            <div key={rule.id} className={`bg-white rounded-xl shadow-sm border overflow-hidden ${!rule.is_active ? 'opacity-50 border-gray-200' : 'border-gray-200 hover:shadow-md transition'}`}>
                                {editingId === rule.id ? (
                                    <RuleForm
                                        initial={rule}
                                        onSubmit={(p) => handleUpdate(rule.id, p)}
                                        onCancel={() => setEditingId(null)}
                                    />
                                ) : (
                                    <div className="p-6">
                                        <div className="flex justify-between items-start flex-wrap gap-4">
                                            <div>
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className={`text-xs font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                                                        rule.item_type === 'medicine' ? 'bg-blue-100 text-blue-700' :
                                                        rule.item_type === 'kit' ? 'bg-teal-100 text-teal-700' :
                                                        'bg-gray-100 text-gray-700'
                                                    }`}>{rule.item_type}</span>
                                                    {!rule.is_active && <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Inactive</span>}
                                                </div>
                                                {rule.note && <p className="text-sm text-gray-500 font-medium">{rule.note}</p>}
                                            </div>

                                            {rule.is_active && (
                                                <div className="flex gap-2">
                                                    <button onClick={() => setEditingId(rule.id)} className="text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-1.5 rounded-lg hover:bg-indigo-100 transition">Edit</button>
                                                    <button onClick={() => handleDeactivate(rule.id)} className="text-sm font-bold text-red-600 bg-red-50 px-4 py-1.5 rounded-lg hover:bg-red-100 transition">Deactivate</button>
                                                </div>
                                            )}
                                        </div>

                                        <div className="mt-4 grid grid-cols-3 gap-4">
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Max / Request</p>
                                                <p className="text-2xl font-black text-gray-900 mt-1">{rule.max_quantity_per_request}</p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Max / Month</p>
                                                <p className="text-2xl font-black text-gray-900 mt-1">{rule.max_quantity_per_month}</p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Lifetime Cap</p>
                                                <p className="text-2xl font-black text-gray-900 mt-1">{rule.max_quantity_per_buyer_total || <span className="text-base font-medium text-gray-400">None</span>}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AllocationRules;
