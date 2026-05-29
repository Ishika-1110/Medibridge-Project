import api from './axios';

export const inventoryApi = {
    getMedicines: (params) => api.get('/inventory/medicines', { params }),
    getMedicineDetail: (id, params) => api.get(`/inventory/medicines/${id}`, { params }),
};
