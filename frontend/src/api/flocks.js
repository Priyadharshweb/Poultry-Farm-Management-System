import { crud } from './client';
/** GET /flocks?status=&shedId=&farmId=  ·  POST/PUT/DELETE /flocks */
export const flocksApi = crud('/flocks');
