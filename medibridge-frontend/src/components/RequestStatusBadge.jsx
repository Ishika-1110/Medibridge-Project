import React from 'react';

const RequestStatusBadge = ({ status }) => {
    const config = {
        pending:   { label: 'Pending',   cls: 'bg-amber-100 text-amber-700 border-amber-200' },
        approved:  { label: 'Approved',  cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
        rejected:  { label: 'Rejected',  cls: 'bg-red-100 text-red-700 border-red-200' },
        cancelled: { label: 'Cancelled', cls: 'bg-gray-100 text-gray-500 border-gray-200' },
    };
    const { label, cls } = config[status] || config.pending;
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${cls}`}>
            {label}
        </span>
    );
};

export default RequestStatusBadge;
