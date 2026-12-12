import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeError } from '../api/client';

/**
 * Loads data with loading / error state and a reload() function.
 * Stale responses (from an earlier filter) are ignored.
 */
export function useApi(fetcher, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const reqId = useRef(0);

  const run = useCallback(async () => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetcherRef.current();
      if (id === reqId.current) setState({ data, loading: false, error: null });
    } catch (e) {
      if (id === reqId.current) setState((s) => ({ data: s.data, loading: false, error: normalizeError(e) }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (enabled) run();
    else setState({ data: null, loading: false, error: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  return { ...state, reload: run };
}

/**
 * Runs several independent requests; one failing does not hide the others.
 * fetchers: { key: () => Promise }  ->  { data: {key: result|null}, errors: {key: error|null}, loading, reload }
 */
export function useMulti(fetchers, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: {}, errors: {}, loading: enabled });
  const ref = useRef(fetchers);
  ref.current = fetchers;
  const reqId = useRef(0);

  const run = useCallback(async () => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true }));
    const keys = Object.keys(ref.current);
    const results = await Promise.allSettled(keys.map((k) => ref.current[k]()));
    if (id !== reqId.current) return;
    const data = {};
    const errors = {};
    keys.forEach((k, i) => {
      if (results[i].status === 'fulfilled') {
        data[k] = results[i].value;
        errors[k] = null;
      } else {
        data[k] = null;
        errors[k] = normalizeError(results[i].reason);
      }
    });
    setState({ data, errors, loading: false });
  }, []);

  useEffect(() => {
    if (enabled) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  return { ...state, reload: run };
}

export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
