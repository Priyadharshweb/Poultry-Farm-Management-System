import client from './client';
/** GET /health/db */
export const healthApi = { db: () => client.get('/health/db').then((r) => r.data) };
