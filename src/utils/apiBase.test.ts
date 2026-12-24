import { apiUrl, getApiBase } from './apiBase';

describe('apiBase', () => {
  const originalEnv = process.env.REACT_APP_API_LOCAL;

  afterEach(() => {
    process.env.REACT_APP_API_LOCAL = originalEnv;
  });

  test('uses REACT_APP_API_LOCAL when it is set', () => {
    process.env.REACT_APP_API_LOCAL = 'https://192.168.1.167/';
    expect(getApiBase()).toBe('https://192.168.1.167');
    expect(apiUrl('/api/users')).toBe('https://192.168.1.167/api/users');
  });

  test('falls back to the page origin when env is empty', () => {
    process.env.REACT_APP_API_LOCAL = '';
    expect(getApiBase()).toBe(window.location.origin);
    expect(apiUrl('hubs/streamHub')).toBe(`${window.location.origin}/hubs/streamHub`);
  });
});
