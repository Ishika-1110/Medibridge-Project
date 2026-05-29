import api from './axios';

export const kitInventoryApi = {
    getKits: (params) => api.get('/inventory/kits', { params }),
    getKitDetail: (id, params) => api.get(`/inventory/kits/${id}`, { params }),
};
