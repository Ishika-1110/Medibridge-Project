import React, { useState, useEffect } from 'react';
import { ShieldAlert, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ReportDateRangePicker from '../../components/ReportDateRangePicker';
import ReportFormatSelector from '../../components/ReportFormatSelector';
import ReportPreviewCard from '../../components/ReportPreviewCard';
import ReportDownloadButton from '../../components/ReportDownloadButton';

const AdminReports = () => {
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [format, setFormat] = useState('pdf');
    
    // Preview states
    const [previewing, setPreviewing] = useState(false);
    const [previewData, setPreviewData] = useState(null);
    const [showPreview, setShowPreview] = useState(false);

    // Initial Quick Stats state
    const [quickStatsLoading, setQuickStatsLoading] = useState(true);
    const [quickStats, setQuickStats] = useState(null);

    const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);

    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
    const startOfPrevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString().split('T')[0];
    const endOfPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0];
    const startOfYear = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
    const todayStr = today.toISOString().split('T')[0];

    useEffect(() => {
        const fetchQuickStats = async () => {
            try {
                const { data } = await api.get(`/admin/reports/platform/preview?date_from=${startOfMonth}&date_to=${todayStr}`);
                setQuickStats(data.data);
            } catch (err) {
                console.error("Failed to load quick stats.", err);
            } finally {
                setQuickStatsLoading(false);
            }
        };
        fetchQuickStats();
    }, []);

    const handleGeneratePreview = async () => {
        if (!dateFrom || !dateTo) {
            toast.error('Please select both start and end dates.');
            return;
        }
        if (new Date(dateFrom) > new Date(dateTo)) {
            toast.error('Start date cannot be after end date.');
            return;
        }

        setPreviewing(true);
        try {
            const { data } = await api.get(`/admin/reports/platform/preview?date_from=${dateFrom}&date_to=${dateTo}`);
            setPreviewData(data.data);
            setShowPreview(true);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to generate preview.');
        } finally {
            setPreviewing(false);
        }
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                        <ShieldAlert className="w-6 h-6 mr-2 text-primary" />
                        Platform Health Reports
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">Generate comprehensive platform reports — Confidential.</p>
                </div>
            </div>

            {/* Quick Stats Section */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500">Orders This Month</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">
                        {quickStatsLoading ? '...' : quickStats?.order_summary?.total_orders || 0}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500">Revenue This Month</p>
                    <p className="text-lg font-bold text-green-600 mt-1">
                        {quickStatsLoading ? '...' : formatCurrency(quickStats?.order_summary?.total_revenue || 0)}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500">New Users</p>
                    <p className="text-lg font-bold text-blue-600 mt-1">
                        {quickStatsLoading ? '...' : quickStats?.user_summary?.new_registrations || 0}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500">Returns This Month</p>
                    <p className="text-lg font-bold text-orange-600 mt-1">
                        {quickStatsLoading ? '...' : quickStats?.return_summary?.total_returns || 0}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500">Refunds Issued</p>
                    <p className="text-lg font-bold text-red-600 mt-1">
                        {quickStatsLoading ? '...' : formatCurrency(quickStats?.return_summary?.total_refunded || 0)}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm bg-red-50 border-red-100">
                    <p className="text-xs font-medium text-red-800">Emergency</p>
                    <p className="text-lg font-bold text-red-900 mt-1">
                        {quickStatsLoading ? '...' : quickStats?.chatbot_summary?.emergency_triggers || 0}
                    </p>
                </div>
            </div>

            {/* Quick Export Presets */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm mt-6">
                <h3 className="text-sm font-bold text-gray-700 mb-3">Quick Export (Without Preview)</h3>
                <div className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                        <ReportDownloadButton 
                            className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 py-3 rounded border border-blue-200"
                            apiEndpoint="/admin/reports/platform"
                            params={{ date_from: startOfMonth, date_to: todayStr }}
                            filename={`Platform_Health_ThisMonth`}
                            format="pdf"
                            label="This Month Report (PDF)"
                        />
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <ReportDownloadButton 
                            className="w-full bg-green-50 text-green-700 hover:bg-green-100 py-3 rounded border border-green-200"
                            apiEndpoint="/admin/reports/platform"
                            params={{ date_from: startOfPrevMonth, date_to: endOfPrevMonth }}
                            filename={`Platform_Health_LastMonth`}
                            format="excel"
                            label="Last Month Report (Excel)"
                        />
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <ReportDownloadButton 
                            className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 py-3 rounded border border-blue-200"
                            apiEndpoint="/admin/reports/platform"
                            params={{ date_from: startOfYear, date_to: todayStr }}
                            filename={`Platform_Health_ThisYear`}
                            format="pdf"
                            label="This Year Report (PDF)"
                        />
                    </div>
                </div>
            </div>

            {/* Generation Section */}
            {!showPreview ? (
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mt-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Generate Custom Report</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            <ReportDateRangePicker 
                                dateFrom={dateFrom} 
                                dateTo={dateTo} 
                                onFromChange={setDateFrom} 
                                onToChange={setDateTo} 
                            />
                        </div>
                        <div>
                            <ReportFormatSelector value={format} onChange={setFormat} />
                        </div>
                    </div>
                    <div className="mt-8 border-t border-gray-100 pt-6">
                        <button 
                            onClick={handleGeneratePreview}
                            disabled={previewing || !dateFrom || !dateTo}
                            className="bg-primary text-white w-full md:w-auto py-3 px-8 text-lg disabled:opacity-50 flex items-center justify-center font-bold rounded-lg hover:bg-primary/90 transition"
                        >
                            {previewing ? (
                                <>
                                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                                    Compiling Analytics...
                                </>
                            ) : "Preview Report Data"}
                        </button>
                    </div>
                </div>
            ) : (
                <ReportPreviewCard 
                    previewData={previewData} 
                    reportType="admin" 
                    onChangeRange={() => setShowPreview(false)}
                >
                    <ReportDownloadButton 
                        apiEndpoint="/admin/reports/platform"
                        params={{ date_from: dateFrom, date_to: dateTo }}
                        filename={`Platform_Health_${dateFrom}_to_${dateTo}`}
                        format={format}
                        className="flex-1 py-3 px-4 bg-primary text-white font-bold rounded-lg hover:bg-primary-hover transition flex items-center justify-center disabled:opacity-50"
                        onSuccess={() => setShowPreview(false)}
                    />
                </ReportPreviewCard>
            )}
        </div>
    );
};

export default AdminReports;
