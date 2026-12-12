import { crud } from './client';
/** GET/POST/PUT/DELETE /feed-types */
export const feedTypesApi = crud('/feed-types');
/** GET /feed-issues?flockId=&from=&to=  ·  POST/PUT/DELETE /feed-issues */
export const feedIssuesApi = crud('/feed-issues');
