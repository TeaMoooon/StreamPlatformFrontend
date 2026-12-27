import { authHeaders } from './httpClient';
import { handleApiRequest } from '../utils/handleApiRequest';
import { getApiBase } from '../utils/apiBase';
import { ReportStatus, normalizeReport } from './reportsApi';
import { StaffQueueListParams, staffQueueSearch } from './staffApi';

const apiLocal = () => getApiBase();

export const fetchStaffReports = async (statusOrParams: string | StaffQueueListParams = 'open', take = 50) => {
  const params = typeof statusOrParams === 'string' ? { status: statusOrParams, take } : statusOrParams;
  const qs = staffQueueSearch(params);
  const result = await handleApiRequest<Record<string, unknown>[]>(`${apiLocal()}/api/staff/reports?${qs}`, {
    headers: authHeaders(),
  });

  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }

  const rows = Array.isArray(result.data) ? result.data : [];
  return { success: true as const, reports: rows.map(normalizeReport) };
};

export const updateStaffReport = async (
  id: number,
  payload: {
    status?: ReportStatus;
    resolutionNote?: string;
    assignToMe?: boolean;
    sanction?: {
      targetUserId: number;
      type: string;
      reason: string;
      durationMinutes?: number | null;
    };
  }
) => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/reports/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }

  return { success: true as const, report: normalizeReport(result.data) };
};
