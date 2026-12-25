/** Informational notice. A later advertising consent must use a new key. */
export const COOKIE_NOTICE_STORAGE_KEY = 'cookie-notice-v9';

export const isCookieNoticeDismissed = () => {
  try {
    return window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

export const dismissCookieNotice = () => {
  window.localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, '1');
};
