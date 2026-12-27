import { authHeaders } from './httpClient';
import { handleApiRequest } from '../utils/handleApiRequest';
import { getApiBase } from '../utils/apiBase';
import { normalizeAppeal } from './appealsApi';
import { StaffQueueListParams, staffQueueSearch } from './staffApi';

const apiLocal = () => getApiBase();

export type StaffQueueStats = {
  reportsNew: number;
  reportsInProgress: number;
  ticketsOpen: number;
  ticketsInProgress: number;
  ticketsWaitingUser: number;
  appealsOpen: number;
  activeSanctions: number;
  staleReports: number;
  staleTickets: number;
};

const normalizeStats = (raw: Record<string, unknown>): StaffQueueStats => ({
  reportsNew: Number(raw.reportsNew ?? raw.ReportsNew ?? 0),
  reportsInProgress: Number(raw.reportsInProgress ?? raw.ReportsInProgress ?? 0),
  ticketsOpen: Number(raw.ticketsOpen ?? raw.TicketsOpen ?? 0),
  ticketsInProgress: Number(raw.ticketsInProgress ?? raw.TicketsInProgress ?? 0),
  ticketsWaitingUser: Number(raw.ticketsWaitingUser ?? raw.TicketsWaitingUser ?? 0),
  appealsOpen: Number(raw.appealsOpen ?? raw.AppealsOpen ?? 0),
  activeSanctions: Number(raw.activeSanctions ?? raw.ActiveSanctions ?? 0),
  staleReports: Number(raw.staleReports ?? raw.StaleReports ?? 0),
  staleTickets: Number(raw.staleTickets ?? raw.StaleTickets ?? 0),
});

export const fetchStaffAppeals = async (statusOrParams: string | StaffQueueListParams = 'open', take = 50) => {
  const params = typeof statusOrParams === 'string' ? { status: statusOrParams, take } : statusOrParams;
  const qs = staffQueueSearch(params);
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/staff/appeals?${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, appeals: rows.map(normalizeAppeal) };
};

export const updateStaffAppeal = async (
  id: number,
  payload: { status?: string; staffNote?: string; revokeSanction?: boolean }
) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/appeals/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const, appeal: normalizeAppeal(result.data) };
};

export const fetchStaffStats = async () => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/stats`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }
  return { success: true as const, stats: normalizeStats(result.data) };
};
