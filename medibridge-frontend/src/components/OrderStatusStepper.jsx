import React from 'react';

const OrderStatusStepper = ({ paymentStatus, deliveryStatus }) => {
    // Steps mapping
    const steps = [
        { id: 'placed', label: 'Order Placed', status: 'completed' },
        { id: 'payment', label: 'Payment Done', status: 'pending' },
        { id: 'dispatched', label: 'Dispatched', status: 'pending' },
        { id: 'out_for_delivery', label: 'Out for Delivery', status: 'pending' },
        { id: 'delivered', label: 'Delivered', status: 'pending' },
    ];

    // Determine current status of each step
    if (paymentStatus === 'paid') {
        steps[1].status = 'completed';
    } else if (paymentStatus === 'failed') {
        steps[1].status = 'failed';
        steps[1].label = 'Payment Failed';
    }

    const deliveryIndex = steps.findIndex(s => s.id === deliveryStatus);
    if (deliveryIndex !== -1) {
        for (let i = 0; i <= deliveryIndex; i++) {
            if (steps[i].id !== 'payment' || paymentStatus === 'paid') {
              steps[i].status = 'completed';
            }
        }
        if (deliveryIndex < steps.length - 1) {
            steps[deliveryIndex + 1].status = 'active';
        }
    }

    return (
        <div className="w-full py-8 px-4">
            <div className="flex items-center">
                {steps.map((step, index) => (
                    <React.Fragment key={step.id}>
                        <div className="relative flex flex-col items-center group flex-1">
                            {/* Circle */}
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                                step.status === 'completed' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200' :
                                step.status === 'active' ? 'bg-primary-600 text-white ring-4 ring-primary-100 animate-pulse' :
                                step.status === 'failed' ? 'bg-red-500 text-white' :
                                'bg-gray-200 text-gray-400'
                            }`}>
                                {step.status === 'completed' ? (
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                ) : step.status === 'failed' ? (
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                                ) : (
                                    <span className="text-sm font-black">{index + 1}</span>
                                )}
                            </div>
                            
                            {/* Label */}
                            <span className={`absolute -bottom-7 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-center whitespace-nowrap ${
                                step.status === 'completed' ? 'text-emerald-600' :
                                step.status === 'active' ? 'text-primary-700' :
                                step.status === 'failed' ? 'text-red-600' :
                                'text-gray-400'
                            }`}>
                                {step.label}
                            </span>
                        </div>
                        
                        {/* Connecting Line */}
                        {index < steps.length - 1 && (
                            <div className={`flex-1 h-1 mx-2 rounded-full ${
                                steps[index + 1].status === 'completed' ? 'bg-emerald-500' : 'bg-gray-200'
                            }`}></div>
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

export default OrderStatusStepper;
