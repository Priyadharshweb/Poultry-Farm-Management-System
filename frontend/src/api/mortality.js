import { crud } from './client';
/** GET /mortality?flockId=&from=&to=  ·  POST/PUT/DELETE /mortality */
export const mortalityApi = crud('/mortality');
