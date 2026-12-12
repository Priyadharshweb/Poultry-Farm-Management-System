import { crud } from './client';
/** GET /bird-sales?flockId=&from=&to=  ·  POST/PUT/DELETE /bird-sales */
export const birdSalesApi = crud('/bird-sales');
