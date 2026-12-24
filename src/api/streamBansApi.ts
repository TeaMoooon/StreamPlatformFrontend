import { handleApiRequest } from '../utils/handleApiRequest';
import { authHeaders } from './httpClient';
import { apiUrl } from '../utils/apiBase';

export type StreamChatBan = {
  userId: number;
  username: string;
  profileImage?: string | null;
  bannedAt: string;
};

const bansApiBase = () => apiUrl('/api/streamers');

const normalizeBan = (raw: Record<string, unknown>): StreamChatBan => ({
  userId: Number(raw.userId ?? raw.UserId ?? 0),
  username: String(raw.username ?? raw.Username ?? ''),
  profileImage: (raw.profileImage ?? raw.ProfileImage ?? null) as string | null,
  bannedAt: String(raw.bannedAt ?? raw.BannedAt ?? ''),
});

export const fetchStreamBans = async (streamerId: number) => {
  const result = await handleApiRequest<{ bans: Record<string, unknown>[] }>(`${bansApiBase()}/${streamerId}/bans`, {
    credentials: 'include',
    headers: authHeaders(),
  });

  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }

  return {
    success: true as const,
    bans: (result.data.bans ?? []).map(normalizeBan),
  };
};

export const unbanStreamUser = async (streamerId: number, userId: number) => {
  const result = await handleApiRequest<{ bans: Record<string, unknown>[] }>(
    `${bansApiBase()}/${streamerId}/bans/${userId}`,
    {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders(),
    }
  );

  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }

  return {
    success: true as const,
    bans: (result.data.bans ?? []).map(normalizeBan),
  };
};
