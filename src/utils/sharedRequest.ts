/**
 * Wraps a list request so every caller shares one API call and its result until
 * the page is reloaded. Failed or empty results are not kept, so the next call retries.
 */
export const sharedRequest = <T>(request: () => Promise<T[]>) => {
  let pending: Promise<T[]> | null = null;

  return (): Promise<T[]> => {
    if (!pending) {
      const current = request();
      pending = current;
      const forget = () => {
        if (pending === current) pending = null;
      };
      current.then((list) => {
        if (list.length === 0) forget();
      }, forget);
    }
    return pending;
  };
};
