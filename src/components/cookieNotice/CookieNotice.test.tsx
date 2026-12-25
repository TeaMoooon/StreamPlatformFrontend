import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CookieNotice } from './CookieNotice';
import { COOKIE_NOTICE_STORAGE_KEY } from './cookieNoticeStorage';

describe('CookieNotice', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('shows the notice and the privacy link', () => {
    render(<CookieNotice />);
    expect(screen.getByRole('complementary', { name: 'Уведомление о cookie' })).toBeInTheDocument();
    expect(screen.getByText('Cookie в кадре')).toBeInTheDocument();
    expect(screen.getByText(/Продолжая пользоваться сайтом/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'политикой конфиденциальности' })).toHaveAttribute(
      'href',
      '/privacy-policy'
    );
  });

  test('Принять hides the notice and remembers this version', async () => {
    render(<CookieNotice />);
    await userEvent.click(screen.getByRole('button', { name: 'Принять' }));
    expect(screen.queryByText('Cookie в кадре')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY)).toBe('1');
  });

  test('stays hidden after this version was dismissed', () => {
    window.localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, '1');
    render(<CookieNotice />);
    expect(screen.queryByText('Cookie в кадре')).not.toBeInTheDocument();
  });
});
