import React from 'react';

const CHECK_LABELS = {
    STOCK_AVAILABILITY:  'Stock Availability',
    PER_REQUEST_LIMIT:   'Per-Request Limit',
    MONTHLY_LIMIT:       '30-Day Rolling Limit',
    LIFETIME_CAP:        'Lifetime Buyer Cap',
    DUPLICATE_CHECK:     'Duplicate Request Check',
    HOARDING_DETECTION:  'Hoarding Pattern Detection',
};

const AllocationChecklist = ({ allocationNotes }) => {
    if (!allocationNotes) return null;

    // Accept both parsed object and raw JSON string
    let notes = allocationNotes;
    if (typeof notes === 'string') {
        try { notes = JSON.parse(notes); } catch { return null; }
    }

    const checks = notes?.checks || [];
    if (checks.length === 0) return null;

    return (
        <div className="space-y-2">
            {checks.map((check, i) => {
                const isSoftFlag = check.soft_flag;
                const passed = check.passed;
                const label = CHECK_LABELS[check.check] || check.check;

                return (
                    <div
                        key={i}
                        className={`flex items-start gap-3 p-3 rounded-lg border ${
                            passed
                                ? 'bg-emerald-50 border-emerald-100'
                                : isSoftFlag
                                ? 'bg-amber-50 border-amber-200'
                                : 'bg-red-50 border-red-100'
                        }`}
                    >
                        <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${
                            passed ? 'bg-emerald-500' : isSoftFlag ? 'bg-amber-500' : 'bg-red-500'
                        }`}>
                            {passed ? (
                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                            ) : isSoftFlag ? (
                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01" />
                                </svg>
                            ) : (
                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <p className={`text-xs font-black uppercase tracking-wider ${
                                    passed ? 'text-emerald-800' : isSoftFlag ? 'text-amber-800' : 'text-red-800'
                                }`}>
                                    {label}
                                </p>
                                {isSoftFlag && (
                                    <span className="text-[10px] font-bold bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                        Soft Flag
                                    </span>
                                )}
                            </div>
                            <p className={`text-xs mt-0.5 font-medium ${
                                passed ? 'text-emerald-700' : isSoftFlag ? 'text-amber-700' : 'text-red-700'
                            }`}>
                                {check.note}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default AllocationChecklist;
