import client, { crud } from './client';
const base = crud('/vaccinations');
/** GET /vaccinations?flockId=&status= · GET /vaccinations/upcoming?days= · GET /vaccinations/overdue · POST/PUT/DELETE */
export const vaccinationsApi = {
  ...base,
  upcoming: (days = 7) => client.get('/vaccinations/upcoming', { params: { days } }).then((r) => r.data),
  overdue: () => client.get('/vaccinations/overdue').then((r) => r.data),
};
