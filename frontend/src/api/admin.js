import client from './client';
import { cleanParams } from './client';

/** /api/admin: ADMIN only. */
export const adminApi = {
  users: (params) => client.get('/admin/users', { params: cleanParams(params) }).then((r) => r.data),
  approve: (id) => client.post(`/admin/users/${id}/approve`).then((r) => r.data),
  reject: (id) => client.post(`/admin/users/${id}/reject`).then((r) => r.data),
  farms: () => client.get('/admin/farms').then((r) => r.data),
  assignFarm: (farmId, userId) => client.put(`/admin/farms/${farmId}/owner`, { userId }).then((r) => r.data),
  /** Moves a farm that already has an owner. body = { newOwnerId, expectedCurrentOwnerId, reason? } */
  transferFarm: (farmId, body) => client.post(`/admin/farms/${farmId}/transfer`, body).then((r) => r.data),
  farmHistory: (farmId) => client.get(`/admin/farms/${farmId}/ownership-history`).then((r) => r.data),
  suppliers: () => client.get('/admin/suppliers').then((r) => r.data),
  assignSupplier: (supplierId, userId) => client.put(`/admin/suppliers/${supplierId}/owner`, { userId }).then((r) => r.data),
};
