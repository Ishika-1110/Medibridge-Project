import React from 'react';

const QuantitySelector = ({ value, onChange, min = 1, max, label = 'Quantity', availableStock }) => {
    const handleChange = (e) => {
        const v = parseInt(e.target.value) || min;
        onChange(Math.max(min, Math.min(max !== undefined ? max : v, v)));
    };

    const decrement = () => onChange(Math.max(min, value - 1));
    const increment = () => onChange(Math.min(max !== undefined ? max : value + 1, value + 1));

    const isAtMax = max !== undefined && value >= max;
    const isAtMin = value <= min;

    return (
        <div className="w-full">
            {label && (
                <label className="block text-sm font-bold text-gray-700 mb-2">
                    {label}
                    {availableStock !== undefined && (
                        <span className="ml-2 font-medium text-gray-400 text-xs">
                            ({availableStock} available)
                        </span>
                    )}
                </label>
            )}
            <div className="flex items-center gap-0">
                <button
                    type="button"
                    onClick={decrement}
                    disabled={isAtMin}
                    className="w-10 h-10 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center text-gray-700 font-bold text-lg"
                >
                    −
                </button>
                <input
                    type="number"
                    value={value}
                    onChange={handleChange}
                    min={min}
                    max={max}
                    className="w-16 h-10 border border-gray-300 text-center font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
                <button
                    type="button"
                    onClick={increment}
                    disabled={isAtMax}
                    className="w-10 h-10 rounded-r-lg border border-l-0 border-gray-300 bg-gray-50 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center text-gray-700 font-bold text-lg"
                >
                    +
                </button>
            </div>
            {isAtMax && (
                <p className="text-xs text-amber-600 font-bold mt-1.5 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Maximum available quantity selected
                </p>
            )}
        </div>
    );
};

export default QuantitySelector;
