import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// ── Auth ───────────────────────────────────────────────────────────────────
export const login = (username, org) =>
    API.post('/api/auth/login', { username, org }).then(r => r.data);

// ── Identity ───────────────────────────────────────────────────────────────
export const registerUser = (username, org) =>
    API.post('/api/asset/identity/register', { username, org }).then(r => r.data);

// ── Assets CRUD ────────────────────────────────────────────────────────────
export const getAllAssets = () =>
    API.get('/api/asset/assets').then(r => r.data);

export const getAsset = (id) =>
    API.get(`/api/asset/assets/${id}`).then(r => r.data);

export const createAsset = (data) =>
    API.post('/api/asset/assets', data).then(r => r.data);

export const updateAsset = (id, data) =>
    API.put(`/api/asset/assets/${id}`, data).then(r => r.data);

export const deleteAsset = (id) =>
    API.delete(`/api/asset/assets/${id}`).then(r => r.data);

export const getAssetHistory = (id) =>
    API.get(`/api/asset/assets/${id}/history`).then(r => r.data);

// ── Lifecycle ──────────────────────────────────────────────────────────────
export const dispatchAsset = (id) =>
    API.post(`/api/asset/assets/${id}/dispatch`, {}).then(r => r.data);

export const markInTransit = (id) =>
    API.post(`/api/asset/assets/${id}/in-transit`, {}).then(r => r.data);

export const markDelivered = (id) =>
    API.post(`/api/asset/assets/${id}/deliver`, {}).then(r => r.data);

export const rejectAsset = (id) =>
    API.post(`/api/asset/assets/${id}/reject`, {}).then(r => r.data);

export const returnAsset = (id) =>
    API.post(`/api/asset/assets/${id}/return`, {}).then(r => r.data);

// ── Queries ────────────────────────────────────────────────────────────────
export const queryByOwner = (ownerOrg) =>
    API.get(`/api/asset/assets/owner/${ownerOrg}`).then(r => r.data);

export const queryByStatus = (status) =>
    API.get(`/api/asset/assets/status/${status}`).then(r => r.data);

export default API;
