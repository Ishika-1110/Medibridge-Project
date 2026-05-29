import React from 'react';

const StatusBadge = ({ status }) => {
    const baseClasses = "px-3 py-1 text-xs font-semibold uppercase rounded-full tracking-clinical-label";
    switch(status) {
        case 'pending':
            return <span className={`${baseClasses} bg-surface-container-high text-on-surface-variant`}>Pending</span>;
        case 'approved':
            return <span className={`${baseClasses} bg-secondary-fixed text-on-secondary-container`}>Approved</span>;
        case 'rejected':
            return <span className={`${baseClasses} bg-error-container text-rose-900`}>Rejected</span>;
        default:
            return <span className={`${baseClasses} bg-surface-container-high text-on-surface-variant`}>{status}</span>;
    }
};

export default StatusBadge;
