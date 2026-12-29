// Keep in sync with StreamPlatformBackend/Services/NicknameRules.cs
// and the file-extension location in deploy/ubuntu/frontend-cache.conf.

export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 50;
export const INVALID_NICKNAME_MESSAGE = 'Недопустимый ник';
export const TAKEN_NICKNAME_MESSAGE = 'Данный ник уже используется';

const ALLOWED = /^[a-zа-я0-9_.-]+$/;

export const RESERVED_NICKNAMES = new Set([
  'api',
  'hubs',
  'media',
  'hls',
  'static',
  'img',
  'video',
  'emotes',
  'staff',
  'staff-assets',
  'staff-preview',
  'swagger',
  'dashboard',
  'settings',
  'support',
  'rtmp',
  'mediamtx',
  'privacy-policy',
  'auth',
  'login',
  'register',
  'logout',
  'studio',
  'browse',
  'directory',
  'following',
  'subscriptions',
  'wallet',
  'search',
  'chat',
  'embed',
  'player',
  'health',
  'metrics',
  'admin',
  'moderator',
  'help',
  'about',
  'terms',
  'privacy',
  'assets',
  'css',
  'js',
  'images',
  'avatars',
  'chunks',
]);

export const FILE_EXTENSIONS = new Set([
  'css',
  'html',
  'ico',
  'jpg',
  'js',
  'json',
  'map',
  'mp4',
  'png',
  'svg',
  'ttf',
  'txt',
  'woff2',
  'xml',
  'htm',
  'mjs',
  'jpeg',
  'gif',
  'webp',
  'avif',
  'bmp',
  'woff',
  'otf',
  'eot',
  'webm',
  'mp3',
  'pdf',
  'zip',
  'gz',
  'tar',
  'rar',
  '7z',
  'webmanifest',
  'wasm',
  'csv',
  'php',
  'asp',
  'aspx',
  'jsp',
  'cgi',
  'env',
  'ini',
  'conf',
  'cfg',
  'yml',
  'yaml',
  'bak',
  'sql',
  'log',
  'sh',
  'm3u8',
  'ts',
  'aac',
  'exe',
  'apk',
]);

export const normalizeNickname = (value?: string | null) => (value ?? '').trim().toLowerCase();

export const validateNickname = (input?: string | null): string | null => {
  const value = normalizeNickname(input);
  if (value.length < NICKNAME_MIN_LENGTH) return `Минимум ${NICKNAME_MIN_LENGTH} символа`;
  if (value.length > NICKNAME_MAX_LENGTH) return `Максимум ${NICKNAME_MAX_LENGTH} символов`;
  if (!ALLOWED.test(value)) return INVALID_NICKNAME_MESSAGE;
  if (value.startsWith('.') || value.endsWith('.') || value.includes('..')) return INVALID_NICKNAME_MESSAGE;
  if (RESERVED_NICKNAMES.has(value)) return TAKEN_NICKNAME_MESSAGE;
  const dot = value.lastIndexOf('.');
  if (dot >= 0 && FILE_EXTENSIONS.has(value.slice(dot + 1))) return INVALID_NICKNAME_MESSAGE;
  return null;
};
