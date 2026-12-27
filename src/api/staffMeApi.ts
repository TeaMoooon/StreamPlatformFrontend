import { authHeaders } from './httpClient';
import { handleApiRequest } from '../utils/handleApiRequest';
import { getApiBase } from '../utils/apiBase';

const apiLocal = () => getApiBase();

export const fetchStaffMe = async () => {
  const result = await handleApiRequest<Record<string, unknown>>(`${apiLocal()}/api/staff/me`, {
    headers: authHeaders(),
  });

  if (!result.success || !result.data) {
    return { success: false as const, message: result.message };
  }

  const permissions = (result.data.permissions ?? result.data.Permissions ?? {}) as Record<string, unknown>;
  const rawRole = String(result.data.role ?? result.data.Role ?? '');
  const role = rawRole === 'Moderator' ? 'Safety' : rawRole === 'SuperAdmin' ? 'Owner' : rawRole;
  return {
    success: true as const,
    userId: Number(result.data.userId ?? result.data.UserId ?? 0),
    nickname: String(result.data.nickname ?? result.data.Nickname ?? ''),
    role,
    permissions: {
      canAccessStaffPanel: Boolean(permissions.canAccessStaffPanel ?? permissions.CanAccessStaffPanel),
      canManageTickets: Boolean(permissions.canManageTickets ?? permissions.CanManageTickets),
      canModeratePlatform: Boolean(permissions.canModeratePlatform ?? permissions.CanModeratePlatform),
      canManageStaffRoles: Boolean(permissions.canManageStaffRoles ?? permissions.CanManageStaffRoles),
      canSeeOthersTickets: Boolean(permissions.canSeeOthersTickets ?? permissions.CanSeeOthersTickets),
      canSeeOthersSafetyCases: Boolean(permissions.canSeeOthersSafetyCases ?? permissions.CanSeeOthersSafetyCases),
    },
  };
};
