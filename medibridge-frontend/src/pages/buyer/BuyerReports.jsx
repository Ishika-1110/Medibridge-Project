import React, { useState, useEffect } from 'react';
import { FileBarChart } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ReportDateRangePicker from '../../components/ReportDateRangePicker';
import ReportFormatSelector from '../../components/ReportFormatSelector';
import ReportPreviewCard from '../../components/ReportPreviewCard';
import ReportDownloadButton from '../../components/ReportDownloadButton';

const BuyerReports = () => {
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

    useEffect(() => {
        const fetchQuickStats = async () => {
            try {
                const today = new Date();
                const start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
                const end = today.toISOString().split('T')[0];
                
                const { data } = await api.get(`/buyer/reports/purchases/preview?date_from=${start}&date_to=${end}`);
                setQuickStats(data.data.summary);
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
            const { data } = await api.get(`/buyer/reports/purchases/preview?date_from=${dateFrom}&date_to=${dateTo}`);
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
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                        <FileBarChart className="w-6 h-6 mr-2 text-primary" />
                        Purchase Reports
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">Generate and download your purchase history reports.</p>
                </div>
            </div>

            {/* Quick Stats Section */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">This Month Orders</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">
                        {quickStatsLoading ? '...' : quickStats?.total_orders || 0}
                    </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">Total Spent</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">
                        {quickStatsLoading ? '...' : formatCurrency(quickStats?.total_spent || 0)}
                    </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">Refunds Received</p>
                    <p className="text-2xl font-bold text-green-600 mt-2">
                        {quickStatsLoading ? '...' : formatCurrency(quickStats?.total_refunds_received || 0)}
                    </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">Pending Deliveries</p>
                    <p className="text-2xl font-bold text-orange-600 mt-2">
                        {quickStatsLoading ? '...' : quickStats?.pending_deliveries || 0}
                    </p>
                </div>
            </div>

            {/* Generation Section */}
            {!showPreview ? (
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mt-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Generate Purchase History Report</h3>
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
                                    Aggregating Purchases...
                                </>
                            ) : "Preview Report Data"}
                        </button>
                    </div>
                </div>
            ) : (
                <ReportPreviewCard 
                    previewData={previewData} 
                    reportType="buyer" 
                    onChangeRange={() => setShowPreview(false)}
                >
                    <ReportDownloadButton 
                        apiEndpoint="/buyer/reports/purchases"
                        params={{ date_from: dateFrom, date_to: dateTo }}
                        filename={`Purchase_History_${dateFrom}_to_${dateTo}`}
                        format={format}
                        className="flex-1 py-3 px-4 bg-primary text-white font-bold rounded-lg hover:bg-primary-hover transition flex items-center justify-center disabled:opacity-50"
                        onSuccess={() => setShowPreview(false)}
                    />
                </ReportPreviewCard>
            )}
        </div>
    );
};

export default BuyerReports;
