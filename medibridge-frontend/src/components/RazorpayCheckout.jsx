import React, { useEffect } from 'react';
import toast from 'react-hot-toast';

const RazorpayCheckout = ({ 
    orderId, 
    razorpayOrderId, 
    amount, 
    razorpayKeyId, 
    buyerName, 
    buyerEmail, 
    onSuccess, 
    onFailure 
}) => {
    
    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const processPayment = async () => {
        const res = await loadRazorpayScript();

        if (!res) {
            toast.error('Razorpay SDK failed to load. Are you online?');
            onFailure('SDK_LOAD_FAILED');
            return;
        }

        const options = {
            key: razorpayKeyId,
            amount: Math.round(amount * 100), // In paise
            currency: 'INR',
            name: 'MediBridge',
            description: `Order #${orderId}`,
            image: '/logo192.png', // Optional
            order_id: razorpayOrderId,
            handler: function (response) {
                // response looks like: { razorpay_payment_id, razorpay_order_id, razorpay_signature }
                onSuccess(response);
            },
            prefill: {
                name: buyerName || '',
                email: buyerEmail || '',
            },
            notes: {
                medibridge_order_id: orderId,
            },
            theme: {
                color: '#0d9488', // Teal 600
            },
            modal: {
                ondismiss: function() {
                    onFailure('PAYMENT_DISMISSED');
                }
            }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response) {
            toast.error(response.error.description);
            onFailure(response.error);
        });
        rzp.open();
    };

    useEffect(() => {
        processPayment();
    }, []);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white p-8 rounded-xl shadow-2xl text-center max-w-sm w-full mx-4 animate-in fade-in zoom-in duration-300">
                <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Secure Checkout</h3>
                <p className="text-sm text-gray-500">Connecting to Razorpay secure payment gateway. Please do not refresh the page.</p>
            </div>
        </div>
    );
};

export default RazorpayCheckout;
