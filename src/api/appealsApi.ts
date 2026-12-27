import { authHeaders } from './httpClient';
import { handleApiRequest } from '../utils/handleApiRequest';
import { getApiBase } from '../utils/apiBase';

const apiLocal = () => getApiBase();

export type MySanction = {
  id: number;
  type: string;
  status: string;
  reason: string;
  createdAt: string;
  expiresAt?: string | null;
};

export type PlatformAppeal = {
  id: number;
  sanctionId: number;
  sanctionType: string;
  sanctionStatus: string;
  sanctionReason: string;
  sanctionExpiresAt?: string | null;
  userId: number;
  userNickname?: string | null;
  message: string;
  status: string;
  staffNote?: string | null;
  reviewedByUserId?: number | null;
  reviewedByNickname?: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
};

const normalizeSanction = (raw: Record<string, unknown>): MySanction => ({
  id: Number(raw.id ?? raw.Id ?? 0),
  type: String(raw.type ?? raw.Type ?? ''),
  status: String(raw.status ?? raw.Status ?? ''),
  reason: String(raw.reason ?? raw.Reason ?? ''),
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ''),
  expiresAt: (raw.expiresAt ?? raw.ExpiresAt ?? null) as string | null,
});

export const normalizeAppeal = (raw: Record<string, unknown>): PlatformAppeal => ({
  id: Number(raw.id ?? raw.Id ?? 0),
  sanctionId: Number(raw.sanctionId ?? raw.SanctionId ?? 0),
  sanctionType: String(raw.sanctionType ?? raw.SanctionType ?? ''),
  sanctionStatus: String(raw.sanctionStatus ?? raw.SanctionStatus ?? ''),
  sanctionReason: String(raw.sanctionReason ?? raw.SanctionReason ?? ''),
  sanctionExpiresAt: (raw.sanctionExpiresAt ?? raw.SanctionExpiresAt ?? null) as string | null,
  userId: Number(raw.userId ?? raw.UserId ?? 0),
  userNickname: (raw.userNickname ?? raw.UserNickname ?? null) as string | null,
  message: String(raw.message ?? raw.Message ?? ''),
  status: String(raw.status ?? raw.Status ?? ''),
  staffNote: (raw.staffNote ?? raw.StaffNote ?? null) as string | null,
  reviewedByUserId: (raw.reviewedByUserId ?? raw.ReviewedByUserId ?? null) as number | null,
  reviewedByNickname: (raw.reviewedByNickname ?? raw.ReviewedByNickname ?? null) as string | null,
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ''),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ''),
  resolvedAt: (raw.resolvedAt ?? raw.ResolvedAt ?? null) as string | null,
});

export const fetchMySanctions = async (activeOnly = false) => {
  const qs = new URLSearchParams({ activeOnly: String(activeOnly) });
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/me/sanctions?${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, sanctions: rows.map(normalizeSanction) };
};

export const fetchMyAppeals = async () => {
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/me/appeals`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, appeals: rows.map(normalizeAppeal) };
};

export const createMyAppeal = async (sanctionId: number, message: string) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/me/appeals`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ sanctionId, message }),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const, appeal: normalizeAppeal(result.data) };
};

export const sanctionTypeLabel = (type: string) => {
  const map: Record<string, string> = {
    warning: 'Предупреждение',
    chat_mute: 'Мут чата',
    stream_ban: 'Бан стрима',
    login_ban: 'Бан входа',
    full_ban: 'Полный бан',
  };
  return map[type] || type;
};

export const sanctionStatusLabel = (status: string) => {
  const map: Record<string, string> = {
    active: 'Активно',
    expired: 'Истекло',
    revoked: 'Снято',
  };
  return map[status] || status;
};

export const appealStatusLabel = (status: string) => {
  const map: Record<string, string> = {
    open: 'Ждёт ответа',
    in_review: 'Смотрят',
    approved: 'Одобрена (сняли)',
    rejected: 'Отклонена',
  };
  return map[status] || status;
};
