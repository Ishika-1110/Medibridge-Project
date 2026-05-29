import api from './axios';

export const adminApi = {
    // Entities Phase 1
    getPendingEntities: () => api.get('/admin/entities/pending'),
    getAllEntities: (params) => api.get('/admin/entities/all', { params }),
    getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
    getAuditLogActions: () => api.get('/admin/audit-logs/actions'),
    getAuditLogStats: () => api.get('/admin/audit-logs/stats'),
    approveEntity: (id) => api.post(`/admin/entities/${id}/approve`),
    rejectEntity: (id, reason) => api.post(`/admin/entities/${id}/reject`, { rejection_reason: reason }),
    getOrganizations: (params) => api.get('/admin/organizations', { params }),
    verifyOrganization: (id, payload) => api.patch(`/admin/organizations/${id}/verify`, payload),
    rejectOrganization: (id, payload) => api.patch(`/admin/organizations/${id}/reject`, payload),
    reviewOrganization: (id, payload) => api.patch(`/admin/organizations/${id}/review`, payload),

    // Medicines Phase 2
    getPendingMedicines: () => api.get('/admin/medicines/pending'),
    getAllMedicines: (params) => api.get('/admin/medicines/all', { params }),
    getMedicineById: (id) => api.get(`/admin/medicines/${id}`),
    approveMedicine: (id) => api.post(`/admin/medicines/${id}/approve`),
    rejectMedicine: (id, reason) => api.post(`/admin/medicines/${id}/reject`, { rejection_reason: reason }),

    // Kits Phase 3
    getPendingKits: (params) => api.get('/admin/kits/pending', { params }),
    getAllKits: (params) => api.get('/admin/kits/all', { params }),
    getKitById: (id) => api.get(`/admin/kits/${id}`),
    approveKit: (id) => api.post(`/admin/kits/${id}/approve`),
    rejectKit: (id, reason) => api.post(`/admin/kits/${id}/reject`, { rejection_reason: reason }),

    // Purchase Requests Phase 4
    getAllRequests: (params) => api.get('/admin/requests', { params }),
    getRequestById: (id) => api.get(`/admin/requests/${id}`),
    overrideApprove: (id, reason) => api.post(`/admin/requests/${id}/override/approve`, { override_reason: reason }),
    overrideReject: (id, reason) => api.post(`/admin/requests/${id}/override/reject`, { rejection_reason: reason }),

    // Allocation Rules Phase 4
    getAllocationRules: () => api.get('/admin/allocation-rules'),
    createAllocationRule: (data) => api.post('/admin/allocation-rules', data),
    updateAllocationRule: (id, data) => api.put(`/admin/allocation-rules/${id}`, data),
    deactivateAllocationRule: (id) => api.delete(`/admin/allocation-rules/${id}`),

    // Chatbot Logs Phase 7
    getChatbotLogs: (params) => api.get('/admin/chatbot-logs', { params }),

    // Analytics Phase 8
    getAnalyticsOverview: () => api.get('/admin/analytics/overview'),
    getOrdersOverTime: (range = '30d') => api.get('/admin/analytics/orders-over-time', { params: { range } }),
    getTopMedicines: () => api.get('/admin/analytics/top-medicines'),
    getTopSellers: () => api.get('/admin/analytics/top-sellers'),
    getAllocationStats: () => api.get('/admin/analytics/allocation-stats'),
    getSellerMapData: () => api.get('/admin/analytics/seller-map-data'),
    getBuyerMapData: () => api.get('/admin/analytics/buyer-map-data'),
    geocodeEntities: (entity_id) => api.post('/admin/geocode-all-entities', entity_id ? { entity_id } : {}),

    // Returns & Refunds (Phase 9)
    getReturns: (params) => api.get('/admin/returns', { params }),
    getReturnById: (id) => api.get(`/admin/returns/${id}`),
    resolveReturn: (id, data) => api.post(`/admin/returns/${id}/resolve`, data),
    getRefunds: (params) => api.get('/admin/refunds', { params }),
};
