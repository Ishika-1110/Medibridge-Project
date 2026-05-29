import React from 'react';

const options = [
  { value: 'damaged', label: 'Damaged' },
  { value: 'wrong_medicine', label: 'Wrong Medicine' },
  { value: 'expired_on_delivery', label: 'Expired on Delivery' },
  { value: 'quantity_mismatch', label: 'Quantity Mismatch' },
  { value: 'other', label: 'Other' },
];

const ReturnReasonSelector = ({ value, onChange, detailValue, onDetailChange }) => (
  <div className="space-y-3">
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">Reason</label>
      <select
        className="w-full border border-gray-300 rounded-lg px-3 py-2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select reason</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
    {value === 'other' && (
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Reason Detail</label>
        <textarea
          className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-24"
          value={detailValue}
          onChange={(e) => onDetailChange(e.target.value)}
          placeholder="Provide details..."
        />
      </div>
    )}
  </div>
);

export default ReturnReasonSelector;
