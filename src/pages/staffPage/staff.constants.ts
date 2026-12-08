export type StaffSection = 'reports' | 'tickets' | 'appeals' | 'users' | 'audit';

export type StaffNavItem = {
  value: StaffSection;
  title: string;
  description: string;
  path: string;
  requiresPlatformMod?: boolean;
  requiresTickets?: boolean;
};

export type StaffAccess = {
  canModeratePlatform: boolean;
  canManageTickets: boolean;
};

/** Safety lands on the report queue. Support lands on tickets. */
export const getDefaultStaffSection = (access: StaffAccess): StaffSection =>
  access.canModeratePlatform ? 'reports' : 'tickets';

export const STAFF_DEFAULT_SECTION: StaffSection = 'reports';

export const getStaffNavItems = (access: StaffAccess): StaffNavItem[] =>
  [
    {
      value: 'reports' as const,
      title: 'Жалобы',
      description: 'Кнопка «Пожаловаться»',
      path: '/staff/reports',
      requiresPlatformMod: true,
    },
    {
      value: 'appeals' as const,
      title: 'Апелляции',
      description: 'Просьба снять наказание',
      path: '/staff/appeals',
      requiresPlatformMod: true,
    },
    {
      value: 'users' as const,
      title: 'Люди',
      description: 'Карточка и наказание',
      path: '/staff/users',
      requiresPlatformMod: true,
    },
    {
      value: 'tickets' as const,
      title: 'Вопросы',
      description: 'Текстовые обращения',
      path: '/staff/tickets',
      requiresTickets: true,
    },
    {
      value: 'audit' as const,
      title: 'Журнал',
      description: 'Кто что сделал',
      path: '/staff/audit',
    },
  ].filter((item) => {
    if (item.requiresPlatformMod && !access.canModeratePlatform) return false;
    if (item.requiresTickets && !access.canManageTickets) return false;
    return true;
  });

export const isStaffSection = (value?: string): value is StaffSection =>
  value === 'reports' || value === 'tickets' || value === 'appeals' || value === 'users' || value === 'audit';

export const staffSectionAllowed = (section: StaffSection, access: StaffAccess) => {
  if (section === 'tickets') return access.canManageTickets;
  if (section === 'reports' || section === 'appeals' || section === 'users') return access.canModeratePlatform;
  return true;
};

export type StaffAssigneeFilter = 'free' | 'mine' | 'all';

export const STAFF_ASSIGNEE_FILTERS: { value: StaffAssigneeFilter; label: string }[] = [
  { value: 'free', label: 'Свободные' },
  { value: 'mine', label: 'Мои' },
  { value: 'all', label: 'Все' },
];

export const matchesAssignee = (
  filter: StaffAssigneeFilter,
  assigneeUserId: number | null | undefined,
  actorUserId: number
) => {
  const assigned = assigneeUserId != null && assigneeUserId > 0;
  if (filter === 'free') return !assigned;
  if (filter === 'mine') return actorUserId > 0 && assigneeUserId === actorUserId;
  return true;
};

/** Full ban and a permanent duration. Line Safety stays on timed warning, mute, stream ban, and login ban. */
export const canIssueSevereSanction = (role: string) =>
  role === 'SupportLead' || role === 'SafetyLead' || role === 'Admin' || role === 'Owner';

export const matchesStaffQuery = (query: string, text: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
};

export const staffRoleLabel = (role: string) => {
  const map: Record<string, string> = {
    Support: 'Поддержка',
    SupportLead: 'Руководитель поддержки',
    Safety: 'Safety',
    SafetyLead: 'Руководитель Safety',
    Admin: 'Админ',
    Owner: 'Владелец',
    Moderator: 'Safety',
    SuperAdmin: 'Владелец',
  };
  return map[role] || role || 'Сотрудник';
};
