import { crud } from './client';

/**
 * GET /suppliers, GET /suppliers/{id}, POST /suppliers, PUT /suppliers/{id}.
 * There is deliberately no delete: a supplier that has purchase orders cannot be removed.
 */
const { list, get, create, update } = crud('/suppliers');
export const suppliersApi = { list, get, create, update };
