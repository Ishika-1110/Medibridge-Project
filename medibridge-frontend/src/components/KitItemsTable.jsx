import React from 'react';
import ExpirySoonBadge from './ExpirySoonBadge';

const KitItemsTable = ({ items = [] }) => {
    if (!items || items.length === 0) {
        return <p className="text-sm text-gray-500 italic">No medicines listed in this kit.</p>;
    }

    return (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-5 py-3 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">Medicine</th>
                        <th className="px-5 py-3 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">Category</th>
                        <th className="px-5 py-3 text-center text-[10px] font-black text-gray-500 uppercase tracking-widest">Qty / Kit</th>
                        <th className="px-5 py-3 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">Expiry</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                    {items.map((item, i) => (
                        <tr key={item.id || i} className="hover:bg-gray-50 transition">
                            <td className="px-5 py-3 text-sm font-bold text-gray-900">{item.medicine_name || '—'}</td>
                            <td className="px-5 py-3">
                                <span className="capitalize text-xs font-medium text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                                    {item.medicine_category || '—'}
                                </span>
                            </td>
                            <td className="px-5 py-3 text-center text-sm font-black text-primary-700">
                                {item.quantity_per_kit}
                            </td>
                            <td className="px-5 py-3 text-sm text-gray-700 flex items-center gap-1">
                                {item.medicine_expiry || '—'}
                                <ExpirySoonBadge expiryDate={item.medicine_expiry} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default KitItemsTable;
