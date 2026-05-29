import React from 'react';

/**
 * OrderStatusBadge
 * A reusable badge for displaying order payment and delivery statuses
 * with consistent Medibridge styling.
 */
const OrderStatusBadge = ({ type = 'payment', status }) => {
  const getStyles = () => {
    if (type === 'payment') {
      switch (status) {
        case 'paid':
          return 'bg-secondary-fixed text-on-secondary-container';
        case 'pending':
          return 'bg-surface-container-high text-on-surface-variant';
        case 'failed':
          return 'bg-error-container text-rose-900';
        default:
          return 'bg-surface-container-high text-on-surface-variant';
      }
    } else {
      // Delivery status
      switch (status) {
        case 'delivered':
          return 'bg-secondary-fixed text-on-secondary-container';
        case 'dispatched':
        case 'out_for_delivery':
          return 'bg-surface-container-highest text-tertiary';
        case 'pending':
          return 'bg-surface-container-high text-on-surface-variant';
        default:
          return 'bg-surface-container-high text-on-surface-variant';
      }
    }
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-semibold tracking-clinical-label uppercase ${getStyles()}`}>
      {(status || '').replace(/_/g, ' ')}
    </span>
  );
};

export default OrderStatusBadge;
