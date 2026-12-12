import { crud, readOnly } from './client';
/** GET /eggs/production?flockId=&from=&to=  ·  POST/PUT/DELETE /eggs/production */
export const eggProductionApi = crud('/eggs/production');
/** GET /eggs/stock?farmId=   (read-only: stock is moved by egg production records) */
export const eggStockApi = readOnly('/eggs/stock');
/** GET/POST/PUT/DELETE /egg-grades */
export const eggGradesApi = crud('/egg-grades');
