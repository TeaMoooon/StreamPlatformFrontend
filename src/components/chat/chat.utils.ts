import { IChatMessage } from '../../types/share';
import { ChatEmoteDef, ChatMode } from './chat.constants';
import { getEmoteByName, isEmoteOnlyContent } from './chat.emoteUtils';

const ROLE_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  Streamer: { label: 'Стример', color: '#ff6b6b', bg: 'rgba(255,59,59,0.15)' },
  Moderator: { label: 'MOD', color: '#6fff79', bg: 'rgba(111,255,121,0.12)' },
  Assistant: { label: 'ASST', color: '#8e7bff', bg: 'rgba(142,123,255,0.12)' },
  Admin: { label: 'ADMIN', color: '#8e7bff', bg: 'rgba(142,123,255,0.15)' },
};

const ERROR_MESSAGES: Record<string, string> = {
  ChatUnauthorized: 'Войдите, чтобы писать в чат',
  ChatNotJoined: 'Вы не подключены к чату стрима',
  ChatStreamOffline: 'Стрим оффлайн — чат недоступен',
  ChatMessageEmpty: 'Сообщение не может быть пустым',
  ChatMessageTooLong: 'Слишком длинное сообщение (макс. 500 символов)',
  ChatForbidden: 'Недостаточно прав',
  ChatSlowModeFailed: 'Не удалось изменить slow mode',
  ChatTimedOut: 'Вы в timeout и не можете писать',
  ChatMessageNotFound: 'Сообщение не найдено',
  ChatUserNotFound: 'Пользователь не найден',
  ChatDeleteFailed: 'Не удалось удалить сообщение',
  ChatTimeoutFailed: 'Не удалось выдать timeout',
  ChatBanFailed: 'Не удалось забанить пользователя',
  ChatUnbanFailed: 'Не удалось разбанить пользователя',
  ChatUserNotBanned: 'Пользователь не забанен',
  ChatBanned: 'Вы забанены в этом чате',
  ChatEmoteOnly: 'В этом чате разрешены только эмодзи и эмоуты',
  ChatSubscribersOnly: 'Чат только для подписчиков канала',
  ChatSendFailed: 'Не удалось отправить сообщение',
  JoinStreamFailed: 'Не удалось открыть эфир',
  Unauthorized: 'Войдите, чтобы писать в чат',
  NotJoinedToStream: 'Вы не подключены к чату стрима',
};

export const getRoleBadge = (role: string) => ROLE_LABELS[role] ?? null;

export const formatChatTime = (timestamp: string) => {
  if (!timestamp) return '';
  try {
    return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp));
  } catch {
    return '';
  }
};

const toSafeNumber = (value: unknown, fallback = 0) => {
  try {
    const normalized = Number(value ?? fallback);
    return Number.isFinite(normalized) ? normalized : fallback;
  } catch {
    return fallback;
  }
};

export const normalizeChatMessage = (raw: Record<string, unknown>): IChatMessage => {
  const isDeleted = Boolean(raw.isDeleted ?? raw.IsDeleted);
  const deletedTextRaw = raw.deletedText ?? raw.DeletedText;
  const deletedText = deletedTextRaw != null && String(deletedTextRaw).length > 0 ? String(deletedTextRaw) : undefined;

  return {
    id: String(raw.id ?? raw.Id ?? ''),
    userId: toSafeNumber(raw.userId ?? raw.UserId, 0),
    username: String(raw.username ?? raw.Username ?? ''),
    text: isDeleted ? '' : String(raw.text ?? raw.Text ?? ''),
    role: String(raw.role ?? raw.Role ?? 'User'),
    timestamp: String(raw.timestamp ?? raw.Timestamp ?? new Date().toISOString()),
    offsetSeconds: toSafeNumber(raw.offsetSeconds ?? raw.OffsetSeconds, 0),
    isDeleted,
    deletedText,
  };
};

export const getMessageKey = (msg: IChatMessage, index: number) => msg.id || `${msg.userId}-${msg.timestamp}-${index}`;

export const mapChatError = (code: string): string => {
  if (code.startsWith('ChatSlowMode:')) {
    const seconds = code.split(':')[1];
    return `Подождите ${seconds} сек. перед следующим сообщением`;
  }
  if (code.startsWith('ChatTimedOut:')) {
    const seconds = code.split(':')[1];
    return `Timeout: подождите ${seconds} сек.`;
  }
  return ERROR_MESSAGES[code] ?? 'Не удалось отправить сообщение';
};

export const normalizeChatMode = (value: unknown): ChatMode => {
  const mode = String(value ?? 'normal');
  if (mode === 'emote_only' || mode === 'subscribers_only') return mode;
  return 'normal';
};

export const getChatModeLabel = (mode: ChatMode) => {
  if (mode === 'emote_only') return 'Только эмодзи и эмоуты';
  if (mode === 'subscribers_only') return 'Только подписчики';
  return 'Обычный чат';
};

export const getChatModeChangeNotice = (mode: ChatMode) => {
  if (mode === 'normal') return 'Режим чата: обычный — все могут писать';
  return `Режим чата изменён: ${getChatModeLabel(mode)}`;
};

export const isSystemChatMessage = (msg: IChatMessage) => msg.role === 'System';

export const createChatSystemMessage = (text: string): IChatMessage => ({
  id: `system-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  userId: 0,
  username: '',
  text,
  role: 'System',
  timestamp: new Date().toISOString(),
  offsetSeconds: 0,
});

export const dedupeSystemChatMessages = (messages: IChatMessage[]): IChatMessage[] => {
  const seen = new Set<string>();

  return messages.filter((msg) => {
    if (!isSystemChatMessage(msg)) return true;
    if (seen.has(msg.text)) return false;
    seen.add(msg.text);
    return true;
  });
};

export const appendSystemChatNotice = (messages: IChatMessage[], text: string): IChatMessage[] => {
  if (messages.some((msg) => isSystemChatMessage(msg) && msg.text === text)) {
    return messages;
  }

  return [...messages, createChatSystemMessage(text)];
};

export const isEmoteOnlyMessage = (text: string) => isEmoteOnlyContent(text);

export const canReplyToMessage = (msg: IChatMessage, currentUserId?: number, isAuth?: boolean) =>
  Boolean(isAuth && currentUserId && msg.userId !== currentUserId);

export const canModerateMessage = (
  msg: IChatMessage,
  opts: {
    canManageChat: boolean;
    currentUserId?: number;
    streamerId?: number;
    isStreamer?: boolean;
  }
) => {
  const { canManageChat, currentUserId, streamerId, isStreamer } = opts;
  if (!canManageChat || !currentUserId) return false;
  if (msg.isDeleted) return false;
  if (msg.userId === currentUserId) return false;
  if (streamerId && msg.userId === streamerId) return false;
  if (msg.role === 'Streamer' || msg.role === 'Admin') return false;
  if (msg.role === 'Moderator' && !isStreamer) return false;
  return true;
};

export const getChatPopoverContainer = (): HTMLElement =>
  (document.fullscreenElement ??
    (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement ??
    document.body) as HTMLElement;

export type ChatMessagePart =
  | { type: 'text'; value: string }
  | { type: 'mention'; value: string }
  | {
      type: 'emote';
      name: string;
      id: string;
      ext?: ChatEmoteDef['ext'];
      fit?: ChatEmoteDef['fit'];
    };

/** Parse chat text into plain text, @mentions, and known :emote: tokens. */
export const parseMessageParts = (text: string): ChatMessagePart[] => {
  if (!text) return [{ type: 'text', value: '' }];

  const parts: ChatMessagePart[] = [];
  let i = 0;

  while (i < text.length) {
    if (text[i] === '@') {
      const rest = text.slice(i + 1);
      const mentionMatch = rest.match(/^\S+/);
      if (mentionMatch) {
        parts.push({ type: 'mention', value: mentionMatch[0] });
        i += 1 + mentionMatch[0].length;
        continue;
      }
    }

    if (text[i] === ':') {
      const tokenMatch = text.slice(i).match(/^:([a-z0-9_]+):/i);
      if (tokenMatch) {
        const emote = getEmoteByName(tokenMatch[1]);
        if (emote) {
          parts.push({
            type: 'emote',
            name: emote.name,
            id: emote.id,
            ext: emote.ext,
            fit: emote.fit,
          });
          i += tokenMatch[0].length;
          continue;
        }
      }
    }

    let next = i + 1;
    while (next < text.length && text[next] !== '@' && text[next] !== ':') next += 1;
    // Include a lone ':' that didn't match a known emote into text, then retry from next special.
    if (text[i] === ':' || text[i] === '@') {
      parts.push({ type: 'text', value: text[i] });
      i += 1;
      continue;
    }
    parts.push({ type: 'text', value: text.slice(i, next) });
    i = next;
  }

  return parts.length > 0 ? parts : [{ type: 'text', value: text }];
};

/** @deprecated Prefer parseMessageParts */
export const parseMessageMentions = (text: string): ChatMessagePart[] => parseMessageParts(text);

export const messageMentionsNickname = (text: string, nickname?: string) => {
  if (!text || !nickname) return false;

  const normalized = nickname.toLowerCase();
  return parseMessageParts(text).some((part) => part.type === 'mention' && part.value.toLowerCase() === normalized);
};
