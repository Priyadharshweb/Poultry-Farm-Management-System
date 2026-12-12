import { crud } from './client';
/** GET /feed-pos?farmId=&supplierId=&status=&from=&to=  ·  POST/PUT/DELETE /feed-pos */
export const purchaseOrdersApi = crud('/feed-pos');
