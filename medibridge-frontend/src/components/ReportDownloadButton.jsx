import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

const ReportDownloadButton = ({ 
    apiEndpoint, 
    params, 
    filename, 
    format, 
    onSuccess, 
    onError,
    className = "",
    label = "Download Report",
    showIcon = true
}) => {
    const [downloading, setDownloading] = useState(false);

    const handleDownload = async () => {
        setDownloading(true);
        const toastId = toast.loading('Generating report...');
        
        try {
            const queryParams = new URLSearchParams({ ...params, format }).toString();
            const response = await api.get(`${apiEndpoint}?${queryParams}`, {
                responseType: 'blob'
            });

            const blob = new Blob([response.data]);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${filename}.${format}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            toast.success('Report downloaded successfully!', { id: toastId });
            if (onSuccess) onSuccess();
        } catch (error) {
            console.error('Download failed:', error);
            
            let errMsg = 'Failed to download report.';
            if (error.response && error.response.data instanceof Blob) {
                try {
                    const text = await error.response.data.text();
                    const data = JSON.parse(text);
                    if (data.message) errMsg = data.message;
                } catch (e) {
                    // Blob parsing failed, keep default msg
                }
            } else if (error.response?.data?.message) {
                errMsg = error.response.data.message;
            }

            toast.error(errMsg, { id: toastId });
            if (onError) onError(errMsg);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <button
            onClick={handleDownload}
            disabled={downloading}
            className={`flex items-center justify-center font-bold transition disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        >
            {downloading ? (
                <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating...
                </>
            ) : (
                <>
                    {showIcon && <Download className="w-5 h-5 mr-2" />}
                    {label}
                </>
            )}
        </button>
    );
};

export default ReportDownloadButton;
