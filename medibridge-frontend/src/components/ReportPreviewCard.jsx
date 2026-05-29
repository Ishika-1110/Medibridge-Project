import React from 'react';
import { Download, RefreshCcw, TrendingUp, DollarSign, Package, Users } from 'lucide-react';

const StatBox = ({ label, value, icon: Icon, colorClass }) => (
    <div className={`p-4 rounded-lg flex items-center justify-between border shadow-sm ${colorClass}`}>
        <div>
            <p className="text-sm text-gray-600 font-medium mb-1">{label}</p>
            <h4 className="text-2xl font-bold">{value}</h4>
        </div>
        <div className={`p-3 rounded-full bg-white opacity-80 backdrop-blur-md`}>
            <Icon className="w-6 h-6 text-gray-700" />
        </div>
    </div>
);

const ReportPreviewCard = ({ previewData, reportType, onChangeRange, children }) => {
    if (!previewData) return null;

    const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);

    const renderSellerStats = () => {
        const { summary } = previewData;
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <StatBox label="Total Orders" value={summary.total_orders} icon={Package} colorClass="bg-blue-50 border-blue-100 text-blue-900" />
                <StatBox label="Net Revenue" value={formatCurrency(summary.net_revenue)} icon={TrendingUp} colorClass="bg-green-50 border-green-100 text-green-900" />
                <StatBox label="Refunds Issued" value={formatCurrency(summary.total_refunds_issued)} icon={DollarSign} colorClass="bg-red-50 border-red-100 text-red-900" />
            </div>
        );
    };

    const renderBuyerStats = () => {
        const { summary } = previewData;
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <StatBox label="Total Orders" value={summary.total_orders} icon={Package} colorClass="bg-blue-50 border-blue-100 text-blue-900" />
                <StatBox label="Net Spent" value={formatCurrency(summary.net_spent)} icon={DollarSign} colorClass="bg-purple-50 border-purple-100 text-purple-900" />
                <StatBox label="Refunds Received" value={formatCurrency(summary.total_refunds_received)} icon={RefreshCcw} colorClass="bg-green-50 border-green-100 text-green-900" />
            </div>
        );
    };

    const renderAdminStats = () => {
        const { order_summary, user_summary, chatbot_summary } = previewData;
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatBox label="Total Orders" value={order_summary.total_orders} icon={Package} colorClass="bg-blue-50 border-blue-100 text-blue-900" />
                <StatBox label="Total Revenue" value={formatCurrency(order_summary.total_revenue)} icon={TrendingUp} colorClass="bg-green-50 border-green-100 text-green-900" />
                <StatBox label="Active Users" value={(user_summary.active_sellers || 0) + (user_summary.active_buyers || 0)} icon={Users} colorClass="bg-orange-50 border-orange-100 text-orange-900" />
                <StatBox label="Emergency Triggers" value={chatbot_summary.emergency_triggers || 0} icon={RefreshCcw} colorClass="bg-red-50 border-red-100 text-red-900" />
            </div>
        );
    };

    return (
        <div className="bg-white p-6 rounded-xl border border-gray-200 mt-6 shadow-sm">
            <div className="mb-6 border-b pb-4">
                <h3 className="text-xl font-bold text-gray-900">Report Preview Ready</h3>
                <p className="text-gray-500 text-sm mt-1">Review the top-level snapshot of your data below before committing to download.</p>
                <div className="bg-gray-100 inline-block px-3 py-1 rounded-md mt-2 text-xs font-semibold text-gray-600">
                    Period: {previewData.period.date_from} to {previewData.period.date_to}
                </div>
            </div>

            {reportType === 'seller' && renderSellerStats()}
            {reportType === 'buyer' && renderBuyerStats()}
            {reportType === 'admin' && renderAdminStats()}

            <div className="flex flex-col sm:flex-row gap-4 mt-8 pt-4 border-t border-gray-100">
                <button 
                    onClick={onChangeRange}
                    className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition"
                >
                    Change Date Range
                </button>
                {/* The Download Button gets injected here by parent */}
                {children}
            </div>
        </div>
    );
};

export default ReportPreviewCard;
