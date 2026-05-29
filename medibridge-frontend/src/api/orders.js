import axios from './axios';

export const ordersApi = {
    initiateOrder: (data) => axios.post('/orders/initiate', data),
    verifyPayment: (data) => axios.post('/orders/verify-payment', data),
    getOrders: (params) => axios.get('/orders/my', { params }),
    getOrderDetail: (id) => axios.get(`/orders/${id}`),
    downloadInvoice: (id) => axios.get(`/orders/${id}/invoice`, { responseType: 'blob' }),
    
    // Admin routes
    adminGetOrders: (params) => axios.get('/admin/orders', { params }),
    adminGetOrderDetail: (id) => axios.get(`/admin/orders/${id}`),
    adminMarkasPaid: (id) => axios.post(`/admin/orders/${id}/mark-paid`),
    adminUpdateDeliveryStatus: (id, status) => axios.post(`/admin/orders/${id}/delivery-status`, { status })
};
