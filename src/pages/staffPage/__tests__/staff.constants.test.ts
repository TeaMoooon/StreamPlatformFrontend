import {
  canIssueSevereSanction,
  getDefaultStaffSection,
  getStaffNavItems,
  isStaffSection,
  matchesAssignee,
  staffSectionAllowed,
} from '../staff.constants';

describe('staff.constants', () => {
  test('Safety sees reports, appeals and people, and starts on reports', () => {
    const access = { canModeratePlatform: true, canManageTickets: false };
    expect(getDefaultStaffSection(access)).toBe('reports');
    expect(getStaffNavItems(access).map((item) => item.value)).toEqual(['reports', 'appeals', 'users', 'audit']);
  });

  test('Support sees questions and the journal', () => {
    const access = { canModeratePlatform: false, canManageTickets: true };
    expect(getDefaultStaffSection(access)).toBe('tickets');
    expect(getStaffNavItems(access).map((item) => item.value)).toEqual(['tickets', 'audit']);
  });

  test('Admin sees both queues', () => {
    const access = { canModeratePlatform: true, canManageTickets: true };
    expect(getStaffNavItems(access).map((item) => item.value)).toEqual([
      'reports',
      'appeals',
      'users',
      'tickets',
      'audit',
    ]);
  });

  test('isStaffSection validates known sections only', () => {
    expect(isStaffSection('tickets')).toBe(true);
    expect(isStaffSection('reports')).toBe(true);
    expect(isStaffSection('users')).toBe(true);
    expect(isStaffSection('open')).toBe(false);
    expect(isStaffSection(undefined)).toBe(false);
  });

  test('line Safety cannot issue a full or permanent ban', () => {
    expect(canIssueSevereSanction('Safety')).toBe(false);
    expect(canIssueSevereSanction('SafetyLead')).toBe(true);
    expect(canIssueSevereSanction('SupportLead')).toBe(true);
    expect(canIssueSevereSanction('Owner')).toBe(true);
  });

  test('assignee filter splits free and mine', () => {
    expect(matchesAssignee('free', null, 4)).toBe(true);
    expect(matchesAssignee('free', 4, 4)).toBe(false);
    expect(matchesAssignee('mine', 4, 4)).toBe(true);
    expect(matchesAssignee('mine', 9, 4)).toBe(false);
    expect(matchesAssignee('all', 9, 4)).toBe(true);
  });

  test('staffSectionAllowed blocks the other desk', () => {
    expect(staffSectionAllowed('tickets', { canModeratePlatform: true, canManageTickets: false })).toBe(false);
    expect(staffSectionAllowed('reports', { canModeratePlatform: false, canManageTickets: true })).toBe(false);
    expect(staffSectionAllowed('audit', { canModeratePlatform: false, canManageTickets: true })).toBe(true);
  });
});
