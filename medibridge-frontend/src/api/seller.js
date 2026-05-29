import api from './axios';

export const sellerApi = {
    // Medicines (Phase 2)
    getMedicines: (params) => api.get('/seller/medicines/', { params }),
    getMedicineById: (id) => api.get(`/seller/medicines/${id}`),
    createMedicine: (data) => api.post('/seller/medicines/', data),
    updateMedicine: (id, data) => api.put(`/seller/medicines/${id}`, data),
    deleteMedicine: (id) => api.delete(`/seller/medicines/${id}`),

    // Kits (Phase 3)
    getEligibleMedicines: () => api.get('/seller/kits/eligible-medicines'),
    createKit: (data) => api.post('/seller/kits/', data),
    getKits: (params) => api.get('/seller/kits/', { params }),
    getKitById: (id) => api.get(`/seller/kits/${id}`),
    updateKit: (id, data) => api.put(`/seller/kits/${id}`, data),
    deleteKit: (id) => api.delete(`/seller/kits/${id}`),

    // Returns (Phase 9)
    getReturns: (params) => api.get('/seller/returns', { params }),
    getReturnById: (id) => api.get(`/seller/returns/${id}`),
    acceptReturn: (id, data) => api.post(`/seller/returns/${id}/accept`, data),
    rejectReturn: (id, data) => api.post(`/seller/returns/${id}/reject`, data),
};
