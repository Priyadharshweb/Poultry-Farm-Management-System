import { useMulti } from './useApi';
import { farmsApi, shedsApi, flocksApi, breedsApi, feedTypesApi, suppliersApi } from '../api';

const SOURCES = {
  farms: () => farmsApi.list(),
  sheds: () => shedsApi.list(),
  flocks: () => flocksApi.list(),
  breeds: () => breedsApi.list(),
  feedTypes: () => feedTypesApi.list(),
  suppliers: () => suppliersApi.list(),
};

/** Loads reference lists used for filters and form dropdowns, e.g. useLookups(['farms','flocks']). */
export function useLookups(keys) {
  const fetchers = {};
  keys.forEach((k) => (fetchers[k] = SOURCES[k]));
  const { data, errors, loading, reload } = useMulti(fetchers, []);
  const out = {};
  keys.forEach((k) => (out[k] = data[k] || []));
  return { ...out, loading, errors, reload };
}

export const opts = (list, valueKey, labelFn) =>
  (list || []).map((x) => ({ value: x[valueKey], label: labelFn(x) }));
