import { COOKIE_NOTICE_STORAGE_KEY, dismissCookieNotice, isCookieNoticeDismissed } from './cookieNoticeStorage';

describe('cookieNoticeStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('starts visible for this version', () => {
    expect(isCookieNoticeDismissed()).toBe(false);
  });

  test('dismiss writes only this version key', () => {
    dismissCookieNotice();
    expect(window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY)).toBe('1');
    expect(isCookieNoticeDismissed()).toBe(true);
  });
});
