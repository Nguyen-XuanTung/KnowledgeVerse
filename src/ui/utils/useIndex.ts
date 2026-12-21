import { useCallback, useEffect, useState } from 'react';

/** Loads one published index. `load` must be a stable, module-level function. */
export function useIndex<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (value) => { if (active) setData(value); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [load, attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((value) => value + 1);
  }, []);

  return { data, failed, retry };
}
