import React from 'react';

const clsMap = {
  pending: 'bg-surface-container-high text-on-surface-variant',
  accepted: 'bg-secondary-fixed text-on-secondary-container',
  rejected: 'bg-error-container text-rose-900',
  disputed: 'bg-error-container text-rose-900',
  resolved: 'bg-secondary-fixed text-on-secondary-container',
};

const ReturnStatusBadge = ({ status }) => {
  const cls = clsMap[status] || 'bg-surface-container-high text-on-surface-variant';
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-clinical-label ${cls}`}>
      {status?.replace('_', ' ') || 'unknown'}
    </span>
  );
};

export default ReturnStatusBadge;
