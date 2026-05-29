import React from 'react';
import { FileText, FileSpreadsheet } from 'lucide-react';

const ReportFormatSelector = ({ value, onChange }) => {
    return (
        <div className="bg-white p-4 rounded-xl border border-gray-200 mt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Select Format</h3>
            <div className="flex gap-4">
                <button
                    onClick={() => onChange('pdf')}
                    className={`flex-1 flex flex-col items-center justify-center p-4 rounded-lg border-2 transition ${
                        value === 'pdf' ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-red-300'
                    }`}
                >
                    <FileText className={`w-8 h-8 mb-2 ${value === 'pdf' ? 'text-red-500' : 'text-gray-400'}`} />
                    <span className={`font-semibold ${value === 'pdf' ? 'text-red-700' : 'text-gray-600'}`}>PDF Document</span>
                    <span className="text-xs text-gray-500 mt-1">~200KB</span>
                </button>
                <button
                    onClick={() => onChange('excel')}
                    className={`flex-1 flex flex-col items-center justify-center p-4 rounded-lg border-2 transition ${
                        value === 'excel' ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-green-300'
                    }`}
                >
                    <FileSpreadsheet className={`w-8 h-8 mb-2 ${value === 'excel' ? 'text-green-500' : 'text-gray-400'}`} />
                    <span className={`font-semibold ${value === 'excel' ? 'text-green-700' : 'text-gray-600'}`}>Excel Spreadsheet</span>
                    <span className="text-xs text-gray-500 mt-1">~50KB</span>
                </button>
            </div>
        </div>
    );
};

export default ReportFormatSelector;
