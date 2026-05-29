import React, { useState, useEffect } from 'react';


const ReportDateRangePicker = ({
    dateFrom,
    dateTo,
    onFromChange,
    onToChange,
    maxRangeDays = 365
}) => {
    const [error, setError] = useState('');

    useEffect(() => {
        validateRange(dateFrom, dateTo);
    }, [dateFrom, dateTo]);

    const validateRange = (from, to) => {
        if (!from || !to) {
            setError('');
            return;
        }
        
        const start = new Date(from);
        const end = new Date(to);
        
        if (start > end) {
            setError('Start date cannot be after end date.');
            return;
        }
        
        const diffTime = Math.abs(end - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays > maxRangeDays) {
            setError(`Date range cannot exceed ${maxRangeDays} days.`);
            return;
        }
        
        setError('');
    };

    const handlePreset = (preset) => {
        const today = new Date();
        let start = new Date();
        let end = new Date();

        switch (preset) {
            case 'this_month':
                start = new Date(today.getFullYear(), today.getMonth(), 1);
                end = today;
                break;
            case 'last_month':
                start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                end = new Date(today.getFullYear(), today.getMonth(), 0);
                break;
            case 'last_3_months':
                start = new Date(today.getFullYear(), today.getMonth() - 3, 1);
                end = today;
                break;
            case 'last_6_months':
                start = new Date(today.getFullYear(), today.getMonth() - 6, 1);
                end = today;
                break;
            case 'this_year':
                start = new Date(today.getFullYear(), 0, 1);
                end = today;
                break;
            default:
                return;
        }

        const formatDt = (d) => d.toISOString().split('T')[0];
        onFromChange(formatDt(start));
        onToChange(formatDt(end));
    };

    return (
        <div className="bg-white p-4 rounded-xl border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Select Date Range</h3>
            
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">From</label>
                    <input 
                        type="date" 
                        value={dateFrom} 
                        onChange={(e) => onFromChange(e.target.value)}
                        className="input-field w-full"
                    />
                </div>
                <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">To</label>
                    <input 
                        type="date" 
                        value={dateTo} 
                        onChange={(e) => onToChange(e.target.value)}
                        className="input-field w-full"
                    />
                </div>
            </div>

            {error && <p className="text-red-500 text-xs mb-3">{error}</p>}

            <div className="flex flex-wrap gap-2">
                <button onClick={() => handlePreset('this_month')} className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition">This Month</button>
                <button onClick={() => handlePreset('last_month')} className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition">Last Month</button>
                <button onClick={() => handlePreset('last_3_months')} className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition">Last 3 Months</button>
                <button onClick={() => handlePreset('last_6_months')} className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition">Last 6 Months</button>
                <button onClick={() => handlePreset('this_year')} className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition">This Year</button>
            </div>
        </div>
    );
};

export default ReportDateRangePicker;
