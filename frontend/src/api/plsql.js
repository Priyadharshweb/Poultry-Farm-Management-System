import client from './client';

/**
 * Endpoints backed by Oracle PL/SQL objects (Phase 4).
 *   GET /plsql/fcr/{flockId}
 *   GET /plsql/mortality-alerts?weekStart=yyyy-MM-dd     (weekStart optional = current week)
 *   GET /plsql/vaccinations/upcoming?days=7
 */
export const plsqlApi = {
  fcr: (flockId) => client.get(`/plsql/fcr/${flockId}`).then((r) => r.data),
  mortalityAlerts: (weekStart) =>
    client.get('/plsql/mortality-alerts', { params: weekStart ? { weekStart } : {} }).then((r) => r.data),
  upcomingVaccinations: (days = 7) =>
    client.get('/plsql/vaccinations/upcoming', { params: { days } }).then((r) => r.data),
};
