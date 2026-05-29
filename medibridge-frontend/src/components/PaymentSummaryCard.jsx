import React from 'react';

const PaymentSummaryCard = ({ 
    item, 
    quantity, 
    unitPrice, 
    logisticsCharge, 
    totalAmount,
    paymentMethod,
    setPaymentMethod,
    deliveryOption,
    setDeliveryOption
}) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50">
                <h3 className="text-lg font-bold text-gray-900">Order Summary</h3>
            </div>
            
            <div className="p-6 space-y-6">
                {/* Item Breakdown */}
                <div className="flex justify-between items-start pb-4 border-b border-gray-100">
                    <div>
                        <p className="font-bold text-gray-900">{item?.name || 'Item'}</p>
                        <p className="text-xs text-gray-500 mt-1">Quantity: {quantity} units</p>
                        <p className="text-xs text-gray-500">Unit Price: ₹{unitPrice}</p>
                    </div>
                    <p className="font-bold text-gray-900">₹{(quantity * unitPrice).toFixed(2)}</p>
                </div>

                {/* Logistics Charge */}
                <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600 font-medium">Logistics Charge</span>
                    <span className={`font-bold ${logisticsCharge === 0 ? 'text-emerald-600 uppercase italic' : 'text-gray-900'}`}>
                        {logisticsCharge === 0 ? 'Free' : `₹${logisticsCharge.toFixed(2)}`}
                    </span>
                </div>

                {/* Grand Total */}
                <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                    <span className="text-lg font-extrabold text-gray-900">Total Amount</span>
                    <span className="text-2xl font-black text-primary-700 font-mono italic">₹{totalAmount.toFixed(2)}</span>
                </div>

                {/* Delivery Options */}
                <div className="space-y-3 pt-4">
                    <p className="text-[10px] uppercase font-black tracking-widest text-gray-400">Delivery Option</p>
                    <div className="grid grid-cols-2 gap-3">
                        <label className={`flex flex-col p-3 border rounded-lg cursor-pointer transition-all ${deliveryOption === 'courier' ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500' : 'border-gray-200 hover:border-gray-300'}`}>
                            <input 
                                type="radio" 
                                name="delivery" 
                                value="courier" 
                                className="hidden"
                                checked={deliveryOption === 'courier'}
                                onChange={() => setDeliveryOption('courier')}
                            />
                            <span className="text-sm font-bold text-gray-900">Courier</span>
                            <span className="text-[10px] text-gray-500 mt-1">Standard delivery to your door</span>
                        </label>
                        <label className={`flex flex-col p-3 border rounded-lg cursor-pointer transition-all ${deliveryOption === 'self_pickup' ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500' : 'border-gray-200 hover:border-gray-300'}`}>
                            <input 
                                type="radio" 
                                name="delivery" 
                                value="self_pickup" 
                                className="hidden"
                                checked={deliveryOption === 'self_pickup'}
                                onChange={() => setDeliveryOption('self_pickup')}
                            />
                            <span className="text-sm font-bold text-gray-900">Self Pickup</span>
                            <span className="text-[10px] text-gray-500 mt-1">Pick up from the seller's location</span>
                        </label>
                    </div>
                </div>

                {/* Payment Options */}
                <div className="space-y-3 pt-2">
                    <p className="text-[10px] uppercase font-black tracking-widest text-gray-400">Payment Method</p>
                    <div className="space-y-2">
                        <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'online' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                            <input 
                                type="radio" 
                                name="payment" 
                                value="online" 
                                className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                                checked={paymentMethod === 'online'}
                                onChange={() => setPaymentMethod('online')}
                            />
                            <div className="ml-3">
                                <p className="text-sm font-bold text-gray-900">Online Payment</p>
                                <p className="text-xs text-gray-500">Pay via Razorpay (UPI, Card, NetBanking)</p>
                            </div>
                        </label>
                        <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${paymentMethod === 'cod' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                            <input 
                                type="radio" 
                                name="payment" 
                                value="cod" 
                                className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                                checked={paymentMethod === 'cod'}
                                onChange={() => setPaymentMethod('cod')}
                            />
                            <div className="ml-3">
                                <p className="text-sm font-bold text-gray-900">Cash on Delivery (COD)</p>
                                <p className="text-xs text-gray-500">Pay after you receive the supplies</p>
                            </div>
                        </label>
                    </div>
                </div>
            </div>

            <div className="p-4 bg-amber-50 border-t border-amber-100 flex items-start space-x-2">
                <svg className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="text-[10px] text-amber-700 leading-tight">
                    Payments are handled purely for the MediBridge platform. Ensure your entity details are correct for invoice generation.
                </p>
            </div>
        </div>
    );
};

export default PaymentSummaryCard;
