export const CHAT_SLOW_MODE_COLOR = '#56cb27';
export const CHAT_SLOW_MODE_COLOR_RGB = '86, 203, 39';

export const CHAT_MAX_MESSAGE_LENGTH = 500;

export const CHAT_SLOW_MODE_PRESETS = [0, 3, 5, 10, 15, 30, 60, 120, 300] as const;

/** Display sizes (CSS px). Circle clip applied in ChatEmote. */
export const CHAT_EMOTE_SIZE_MESSAGE = 28;
export const CHAT_EMOTE_SIZE_INPUT = 26;
export const CHAT_EMOTE_SIZE_PICKER = 24;

/** Global platform emotes. Wire format: `:name:` — rendered as circular images. */
export type ChatEmoteDef = {
  id: string;
  name: string;
  /** File extension under /media/emotes. Default svg. */
  ext?: 'svg' | 'png' | 'webp' | 'jpg';
  /**
   * How the asset fills the circle.
   * contain — keep full emoji (Twemoji); cover — fill circle (photo/meme stickers).
   */
  fit?: 'contain' | 'cover';
};

/** Classic reactions (~2 rows) + a few meme stickers for form-factor check. */
export const CHAT_EMOTES: readonly ChatEmoteDef[] = [
  { id: 'joy', name: 'joy', fit: 'contain' },
  { id: 'fire', name: 'fire', fit: 'contain' },
  { id: 'heart', name: 'heart', fit: 'contain' },
  { id: 'thumbsup', name: 'thumbsup', fit: 'contain' },
  { id: 'clap', name: 'clap', fit: 'contain' },
  { id: 'sob', name: 'sob', fit: 'contain' },
  { id: 'pog', name: 'pog', fit: 'contain' },
  { id: 'kappa', name: 'kappa', fit: 'contain' },
  { id: 'gg', name: 'gg', fit: 'contain' },
  { id: 'skull', name: 'skull', fit: 'contain' },
  { id: 'eyes', name: 'eyes', fit: 'contain' },
  { id: 'tada', name: 'tada', fit: 'contain' },
  { id: '100', name: '100', fit: 'contain' },
  { id: 'pray', name: 'pray', fit: 'contain' },
  { id: 'rofl', name: 'rofl', fit: 'contain' },
  { id: 'thumbsdown', name: 'thumbsdown', fit: 'contain' },
  // Meme form-factor samples (64×64 PNG)
  { id: 'pepe_mad', name: 'pepe_mad', ext: 'png', fit: 'cover' },
  { id: 'copium', name: 'copium', ext: 'png', fit: 'cover' },
  { id: 'gigachad', name: 'gigachad', ext: 'png', fit: 'cover' },
  { id: 'based', name: 'based', ext: 'png', fit: 'cover' },
] as const;

export const CHAT_EMOTE_BY_NAME: ReadonlyMap<string, ChatEmoteDef> = new Map(
  CHAT_EMOTES.map((emote) => [emote.name.toLowerCase(), emote])
);

export const CHAT_EMOTE_TOKEN_RE = /:([a-z0-9_]+):/gi;

/** Served from /media/emotes — nginx /media/ already has expires 30d. */
export const getEmoteSrc = (id: string, ext: ChatEmoteDef['ext'] = 'svg') => `/media/emotes/${id}.${ext ?? 'svg'}`;

export const toEmoteToken = (name: string) => `:${name}:`;

export type ChatMode = 'normal' | 'emote_only' | 'subscribers_only';

export const CHAT_MODE_OPTIONS: ReadonlyArray<{
  value: ChatMode;
  label: string;
  hint: string;
}> = [
  { value: 'normal', label: 'Обычный чат', hint: 'Все зрители могут писать текст' },
  { value: 'emote_only', label: 'Только эмодзи и эмоуты', hint: 'Зрители могут отправлять только эмодзи и эмоуты' },
  {
    value: 'subscribers_only',
    label: 'Только подписчики',
    hint: 'Писать могут подписчики канала, стример и команда',
  },
];

export const CHAT_TIMEOUT_PRESETS = [
  { seconds: 60, label: '1 мин' },
  { seconds: 300, label: '5 мин' },
  { seconds: 600, label: '10 мин' },
  { seconds: 1800, label: '30 мин' },
  { seconds: 3600, label: '1 ч' },
] as const;
