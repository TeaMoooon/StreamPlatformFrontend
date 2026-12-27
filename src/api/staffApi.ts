import { authHeaders } from './httpClient';
import { handleApiRequest } from '../utils/handleApiRequest';
import { getApiBase } from '../utils/apiBase';

const apiLocal = () => getApiBase();

export type StaffRole = 'User' | 'Support' | 'SupportLead' | 'Safety' | 'SafetyLead' | 'Admin' | 'Owner';

export const STAFF_ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: 'User', label: 'User (обычный)' },
  { value: 'Support', label: 'Support' },
  { value: 'SupportLead', label: 'Support · руководитель' },
  { value: 'Safety', label: 'Safety' },
  { value: 'SafetyLead', label: 'Safety · руководитель' },
  { value: 'Admin', label: 'Admin' },
  { value: 'Owner', label: 'Owner' },
];

/** Normalize legacy role strings from older JWT / API payloads. */
export const normalizeStaffRole = (role: string | null | undefined): string => {
  if (!role) return 'User';
  if (role === 'Moderator') return 'Safety';
  if (role === 'SuperAdmin') return 'Owner';
  return role;
};

export type StaffUserSearch = {
  id: number;
  nickname: string;
  email?: string | null;
  role: string;
  createdAt: string;
  activeSanctionCount: number;
};

export type StaffUserSanction = {
  id: number;
  type: string;
  reason: string;
  createdAt: string;
  expiresAt?: string | null;
};

export type StaffUserDetail = StaffUserSearch & {
  activeSanctions: StaffUserSanction[];
};

export type StaffAuditEntry = {
  id: number;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  details?: string | null;
  createdAt: string;
  actorUserId: number;
  actorNickname?: string | null;
  targetUserId?: number | null;
  targetNickname?: string | null;
};

const normalizeUser = (raw: Record<string, unknown>): StaffUserSearch => ({
  id: Number(raw.id ?? raw.Id ?? 0),
  nickname: String(raw.nickname ?? raw.Nickname ?? ''),
  email: (raw.email ?? raw.Email ?? null) as string | null,
  role: String(raw.role ?? raw.Role ?? 'User'),
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ''),
  activeSanctionCount: Number(raw.activeSanctionCount ?? raw.ActiveSanctionCount ?? 0),
});

const normalizeDetail = (raw: Record<string, unknown>): StaffUserDetail => {
  const sanctionsRaw = (raw.activeSanctions ?? raw.ActiveSanctions ?? []) as Record<string, unknown>[];
  return {
    ...normalizeUser(raw),
    activeSanctions: (Array.isArray(sanctionsRaw) ? sanctionsRaw : []).map((s) => ({
      id: Number(s.id ?? s.Id ?? 0),
      type: String(s.type ?? s.Type ?? ''),
      reason: String(s.reason ?? s.Reason ?? ''),
      createdAt: String(s.createdAt ?? s.CreatedAt ?? ''),
      expiresAt: (s.expiresAt ?? s.ExpiresAt ?? null) as string | null,
    })),
  };
};

const normalizeAudit = (raw: Record<string, unknown>): StaffAuditEntry => ({
  id: Number(raw.id ?? raw.Id ?? 0),
  action: String(raw.action ?? raw.Action ?? ''),
  entityType: (raw.entityType ?? raw.EntityType ?? null) as string | null,
  entityId: (raw.entityId ?? raw.EntityId ?? null) as string | null,
  details: (raw.details ?? raw.Details ?? null) as string | null,
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ''),
  actorUserId: Number(raw.actorUserId ?? raw.ActorUserId ?? 0),
  actorNickname: (raw.actorNickname ?? raw.ActorNickname ?? null) as string | null,
  targetUserId: (raw.targetUserId ?? raw.TargetUserId ?? null) as number | null,
  targetNickname: (raw.targetNickname ?? raw.TargetNickname ?? null) as string | null,
});

export const searchStaffUsers = async (q: string, take = 20) => {
  const qs = new URLSearchParams({ q, take: String(take) });
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/staff/users?${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, users: rows.map(normalizeUser) };
};

export type StaffHistorySanction = {
  id: number;
  type: string;
  status: string;
  reason: string;
  issuedByNickname?: string | null;
  createdAt: string;
  expiresAt?: string | null;
  revokedByNickname?: string | null;
  revokeReason?: string | null;
  revokedAt?: string | null;
};

export type StaffHistoryTicket = {
  id: number;
  subject: string;
  status: string;
  category: string;
  assigneeNickname?: string | null;
  firstMessage: string;
  createdAt: string;
  updatedAt: string;
};

export type StaffHistoryReport = {
  id: number;
  targetType: string;
  reason: string;
  status: string;
  details?: string | null;
  streamTitleAtReport?: string | null;
  complaintOffsetSeconds?: number | null;
  resolutionNote?: string | null;
  assigneeNickname?: string | null;
  createdAt: string;
};

export type StaffHistoryLogin = {
  id: number;
  loggedInAt: string;
  ipAddress: string;
  deviceType: string;
};

export type StaffHistorySecurity = {
  id: number;
  action: string;
  ipAddress: string;
  deviceLabel: string;
  details?: string | null;
  createdAt: string;
};

const historyPage = async <T>(
  userId: number,
  section: string,
  map: (raw: Record<string, unknown>) => T,
  take = 10,
  beforeId?: number,
  extra?: Record<string, string>
) => {
  const qs = new URLSearchParams({ take: String(take) });
  if (beforeId) qs.set('beforeId', String(beforeId));
  if (extra) {
    Object.entries(extra).forEach(([key, value]) => {
      if (value) qs.set(key, value);
    });
  }
  const result = await handleApiRequest<Record<string, unknown>[]>(
    `${apiLocal()}/api/staff/users/${userId}/history/${section}?${qs}`,
    { headers: authHeaders() }
  );
  if (!result.success || !result.data) return { success: false as const, message: result.message };
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, items: rows.map(map) };
};

const text = (raw: Record<string, unknown>, camel: string, pascal: string) => String(raw[camel] ?? raw[pascal] ?? '');
const optionalText = (raw: Record<string, unknown>, camel: string, pascal: string) => {
  const value = raw[camel] ?? raw[pascal];
  return value == null || value === '' ? null : String(value);
};

export const fetchStaffSanctionHistory = (userId: number, take = 10, beforeId?: number) =>
  historyPage(
    userId,
    'sanctions',
    (raw): StaffHistorySanction => ({
      id: Number(raw.id ?? raw.Id ?? 0),
      type: text(raw, 'type', 'Type'),
      status: text(raw, 'status', 'Status'),
      reason: text(raw, 'reason', 'Reason'),
      issuedByNickname: optionalText(raw, 'issuedByNickname', 'IssuedByNickname'),
      createdAt: text(raw, 'createdAt', 'CreatedAt'),
      expiresAt: optionalText(raw, 'expiresAt', 'ExpiresAt'),
      revokedByNickname: optionalText(raw, 'revokedByNickname', 'RevokedByNickname'),
      revokeReason: optionalText(raw, 'revokeReason', 'RevokeReason'),
      revokedAt: optionalText(raw, 'revokedAt', 'RevokedAt'),
    }),
    take,
    beforeId
  );

export const fetchStaffTicketHistory = (userId: number, take = 10, beforeId?: number) =>
  historyPage(
    userId,
    'tickets',
    (raw): StaffHistoryTicket => ({
      id: Number(raw.id ?? raw.Id ?? 0),
      subject: text(raw, 'subject', 'Subject'),
      status: text(raw, 'status', 'Status'),
      category: text(raw, 'category', 'Category'),
      assigneeNickname: optionalText(raw, 'assigneeNickname', 'AssigneeNickname'),
      firstMessage: text(raw, 'firstMessage', 'FirstMessage'),
      createdAt: text(raw, 'createdAt', 'CreatedAt'),
      updatedAt: text(raw, 'updatedAt', 'UpdatedAt'),
    }),
    take,
    beforeId
  );

export const fetchStaffReportHistory = (userId: number, take = 10, beforeId?: number) =>
  historyPage(
    userId,
    'reports',
    (raw): StaffHistoryReport => ({
      id: Number(raw.id ?? raw.Id ?? 0),
      targetType: text(raw, 'targetType', 'TargetType'),
      reason: text(raw, 'reason', 'Reason'),
      status: text(raw, 'status', 'Status'),
      details: optionalText(raw, 'details', 'Details'),
      streamTitleAtReport: optionalText(raw, 'streamTitleAtReport', 'StreamTitleAtReport'),
      complaintOffsetSeconds: (() => {
        const offset = raw.complaintOffsetSeconds ?? raw.ComplaintOffsetSeconds;
        return offset == null ? null : Number(offset);
      })(),
      resolutionNote: optionalText(raw, 'resolutionNote', 'ResolutionNote'),
      assigneeNickname: optionalText(raw, 'assigneeNickname', 'AssigneeNickname'),
      createdAt: text(raw, 'createdAt', 'CreatedAt'),
    }),
    take,
    beforeId
  );

export const fetchStaffLoginHistory = (userId: number, take = 10, beforeId?: number) =>
  historyPage(
    userId,
    'logins',
    (raw): StaffHistoryLogin => ({
      id: Number(raw.id ?? raw.Id ?? 0),
      loggedInAt: text(raw, 'loggedInAt', 'LoggedInAt'),
      ipAddress: text(raw, 'ipAddress', 'IpAddress'),
      deviceType: text(raw, 'deviceType', 'DeviceType'),
    }),
    take,
    beforeId
  );

export const fetchStaffSecurityHistory = (userId: number, take = 10, beforeId?: number, action?: string) =>
  historyPage(
    userId,
    'security',
    (raw): StaffHistorySecurity => ({
      id: Number(raw.id ?? raw.Id ?? 0),
      action: text(raw, 'action', 'Action'),
      ipAddress: text(raw, 'ipAddress', 'IpAddress'),
      deviceLabel: text(raw, 'deviceLabel', 'DeviceLabel'),
      details: optionalText(raw, 'details', 'Details'),
      createdAt: text(raw, 'createdAt', 'CreatedAt'),
    }),
    take,
    beforeId,
    action ? { action } : undefined
  );

export const fetchStaffUser = async (id: number, ticketId?: number) => {
  const qs = ticketId && ticketId > 0 ? `?ticketId=${ticketId}` : '';
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/users/${id}${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const, user: normalizeDetail(result.data) };
};

export const setStaffUserRole = async (id: number, role: string) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/users/${id}/role`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ role }),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const, user: normalizeDetail(result.data) };
};

export const SANCTION_TYPE_OPTIONS: { value: string; label: string; hint: string }[] = [
  { value: 'warning', label: 'Предупреждение', hint: 'Без блокировки, только уведомление' },
  { value: 'chat_mute', label: 'Мут чата', hint: 'Нельзя писать в чат' },
  { value: 'stream_ban', label: 'Бан стрима', hint: 'Нельзя вести трансляцию' },
  { value: 'login_ban', label: 'Бан входа', hint: 'Нельзя зайти на сайт' },
  { value: 'full_ban', label: 'Полный бан', hint: 'Закрыто почти всё' },
];

/** durationMinutes: null = permanent */
export const SANCTION_DURATION_OPTIONS: { value: number | null; label: string }[] = [
  { value: 15, label: '15 минут' },
  { value: 60, label: '1 час' },
  { value: 24 * 60, label: '24 часа' },
  { value: 7 * 24 * 60, label: '7 дней' },
  { value: null, label: 'Бессрочно' },
];

export const issueStaffSanction = async (payload: {
  targetUserId: number;
  type: string;
  reason: string;
  durationMinutes?: number | null;
}) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/sanctions`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      targetUserId: payload.targetUserId,
      type: payload.type,
      reason: payload.reason,
      durationMinutes: payload.durationMinutes ?? null,
    }),
  });
  if (!result.success) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const };
};

export const revokeStaffSanction = async (id: number, reason?: string) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/sanctions/${id}/revoke`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ reason: reason || 'Снято staff' }),
  });
  if (!result.success) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const };
};

export const fetchStaffAudit = async (take = 40, beforeId?: number) => {
  const qs = new URLSearchParams({ take: String(take) });
  if (beforeId) qs.set('beforeId', String(beforeId));
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/staff/audit?${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, entries: rows.map(normalizeAudit) };
};

/** Open/active queue item older than this is highlighted as stale. */
export const STAFF_STALE_HOURS = 24;

export const isStaffQueueStale = (isoDate: string, status: string, openStatuses: string[]) => {
  if (!openStatuses.includes(status)) return false;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts > STAFF_STALE_HOURS * 60 * 60 * 1000;
};

export type StaffColleague = {
  id: number;
  nickname: string;
  role: string;
};

export type StaffQueueListParams = {
  status?: string;
  take?: number;
  from?: string;
  to?: string;
  assigneeUserId?: number;
  user?: string;
};

export const staffQueueSearch = (params: StaffQueueListParams = {}) => {
  const qs = new URLSearchParams({ take: String(params.take ?? 50) });
  qs.set('status', params.status || 'open');
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.assigneeUserId) qs.set('assigneeUserId', String(params.assigneeUserId));
  if (params.user) qs.set('user', params.user);
  return qs;
};

export const fetchStaffColleagues = async (queue: 'tickets' | 'reports' | 'appeals') => {
  const qs = new URLSearchParams({ queue });
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/staff/colleagues?${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  return {
    success: true as const,
    colleagues: rows.map((row) => ({
      id: Number(row.id ?? row.Id ?? 0),
      nickname: String(row.nickname ?? row.Nickname ?? ''),
      role: String(row.role ?? row.Role ?? ''),
    })),
  };
};

export const auditActionLabel = (action: string) => {
  const map: Record<string, string> = {
    role_changed: 'Смена роли',
    sanction_issued: 'Санкция выдана',
    sanction_revoked: 'Санкция снята',
    ticket_replied: 'Ответ в тикете',
    ticket_assigned: 'Тикет взят',
    ticket_status_changed: 'Статус тикета',
    ticket_escalated: 'Тикет эскалирован',
    ticket_file_opened: 'Файл тикета открыт',
    stream_key_reset: 'Сброс ключа',
    report_resolved: 'Жалоба закрыта',
    appeal_created: 'Апелляция создана',
    appeal_reviewed: 'Апелляция рассмотрена',
    staff_access: 'Вход в staff',
  };
  return map[action] || action;
};
