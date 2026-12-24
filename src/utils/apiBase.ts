const trimSlash = (value: string) => value.replace(/\/$/, '');

/** API origin: CRA env for `npm start`, otherwise the page origin (LAN IP or domain). */
export const getApiBase = (): string => {
  const fromEnv = process.env.REACT_APP_API_LOCAL?.trim();
  if (fromEnv) return trimSlash(fromEnv);

  if (typeof window !== 'undefined' && window.location?.origin) {
    return trimSlash(window.location.origin);
  }

  return '';
};

export const apiUrl = (path: string): string => {
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBase()}${suffix}`;
};
