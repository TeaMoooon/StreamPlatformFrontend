import { apiFetch, authHeaders } from './httpClient';
import { handleApiRequest } from '../utils/handleApiRequest';
import { getApiBase } from '../utils/apiBase';
import { TicketStatus, normalizeTicket } from './supportTicketsApi';
import { StaffQueueListParams, staffQueueSearch } from './staffApi';

const apiLocal = () => getApiBase();

export const fetchStaffTicketAttachmentBlob = async (ticketId: number, attachmentId: number) => {
  const response = await apiFetch(`${apiLocal()}/api/staff/tickets/${ticketId}/attachments/${attachmentId}`);
  if (!response.ok) throw new Error('Файл не открылся');
  return response.blob();
};

export const fetchStaffTickets = async (statusOrParams: string | StaffQueueListParams = 'open', take = 50) => {
  const params = typeof statusOrParams === 'string' ? { status: statusOrParams, take } : statusOrParams;
  const qs = staffQueueSearch(params);
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/staff/tickets?${qs}`, {
    headers: authHeaders(),
  });
  if (!result.success || !result.data) return { success: false as const, message: result.message };
  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, tickets: rows.map(normalizeTicket) };
};

export const replyStaffTicket = async (id: number, message: string) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/tickets/${id}/messages`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ message }),
  });
  if (!result.success || !result.data) return { success: false as const, message: result.message };
  return { success: true as const, ticket: normalizeTicket(result.data) };
};

export const updateStaffTicket = async (
  id: number,
  payload: {
    status?: TicketStatus;
    assignToMe?: boolean;
    escalateToReport?: boolean;
    escalateReason?: string;
    escalateDetails?: string;
    /** Accused user id — required for escalate; must not be the ticket author. */
    escalateTargetUserId?: number;
  }
) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/tickets/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!result.success || !result.data) return { success: false as const, message: result.message };
  return { success: true as const, ticket: normalizeTicket(result.data) };
};

export const resetTicketStreamKey = async (id: number) => {
  const result = await handleApiRequest<{ message?: string; ticket?: Record<string, unknown> }>(
    `${apiLocal()}/api/staff/tickets/${id}/reset-stream-key`,
    {
      method: 'POST',
      headers: authHeaders(),
    }
  );
  if (!result.success) return { success: false as const, message: result.message };
  return {
    success: true as const,
    message: result.data?.message || 'Ключ сброшен',
    ticket: result.data?.ticket ? normalizeTicket(result.data.ticket) : null,
  };
};
