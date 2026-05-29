import api from './axios';

export const buyerApi = {
    // Purchase Requests (Phase 4)
    createRequest: (data) => api.post('/buyer/requests', data),
    getRequests: (params) => api.get('/buyer/requests', { params }),
    getRequestById: (id) => api.get(`/buyer/requests/${id}`),
    cancelRequest: (id) => api.delete(`/buyer/requests/${id}`),

    // Returns (Phase 9)
    raiseReturn: (data) => api.post('/buyer/returns', data),
    getReturns: (params) => api.get('/buyer/returns', { params }),
    getReturnById: (id) => api.get(`/buyer/returns/${id}`),
    disputeReturn: (id) => api.post(`/buyer/returns/${id}/dispute`),
};
