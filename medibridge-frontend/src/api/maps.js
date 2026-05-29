import api from './axios';

export const mapsApi = {
    getEntities: (params) => api.get('/maps/entities', { params }),
    getNearbyEntities: (params) => api.get('/maps/nearby', { params }),
    getRoute: (params) => api.get('/maps/route', { params }),
    getNearestSellers: (params) => api.get('/maps/nearest-sellers', { params }),
    getSellerLocation: (sellerId) => api.get(`/maps/seller-location/${sellerId}`),
    getBuyerLocation: () => api.get('/maps/buyer-location'),
    getMyLocation: () => api.get('/maps/my-location'),
    updateMyLocation: (data) => api.post('/maps/update-my-location', data),
    streamUrl: () => {
        const token = localStorage.getItem('access_token');
        const baseURL = (api.defaults.baseURL || '').replace(/\/$/, '');
        return `${baseURL}/maps/stream?access_token=${encodeURIComponent(token || '')}`;
    },
};
