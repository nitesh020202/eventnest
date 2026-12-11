import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

// Loads a GET endpoint and tracks loading/error state. If the url changes
// while a request is still running, the older response is ignored.
export function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(url) });
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const requestId = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api.get(url);
      if (requestId === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (requestId === latest.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  const setData = useCallback((update) => {
    setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update }));
  }, []);

  return { ...state, reload: load, setData };
}
