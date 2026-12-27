import { FC, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import { settingLayout } from '../../layout/SettingLayout';
import { fetchStaffMe } from '../../api/staffMeApi';
import { StaffQueueStats, fetchStaffStats } from '../../api/staffAppealsApi';
import { StaffReportsSection } from './sections/StaffReportsSection';
import { StaffTicketsSection } from './sections/StaffTicketsSection';
import { StaffAppealsSection } from './sections/StaffAppealsSection';
import { StaffUsersSection } from './sections/StaffUsersSection';
import { StaffAuditSection } from './sections/StaffAuditSection';
import {
  StaffAccess,
  StaffSection,
  getDefaultStaffSection,
  getStaffNavItems,
  isStaffSection,
  staffRoleLabel,
  staffSectionAllowed,
} from './staff.constants';
import { StaffChromeProvider, StaffLayoutMode } from './staffChrome';
import { HeaderMenuAvatar } from '../../components/ui/headerMenuAvatar/HeaderMenuAvatar';
import { HeaderNotificationMenu } from '../../components/ui/headerNotificationMenu/HeaderNotificationMenu';
import { useNotificationHub } from '../../hooks/hubs/useNotificationHub';

type StaffPermissions = StaffAccess & {
  canAccessStaffPanel: boolean;
  canManageStaffRoles: boolean;
  canSeeOthersTickets: boolean;
  canSeeOthersSafetyCases: boolean;
};

const useStaffLayout = (): StaffLayoutMode => {
  const [mode, setMode] = useState<StaffLayoutMode>('wide');

  useEffect(() => {
    const read = () => {
      const width = window.innerWidth;
      if (width < 720) setMode('phone');
      else if (width < 1100) setMode('compact');
      else if (width < 1400) setMode('medium');
      else setMode('wide');
    };
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  return mode;
};

const navIcon = (section: StaffSection) => {
  const common = { width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7 };
  if (section === 'reports') {
    return (
      <svg {...common} viewBox="0 0 24 24">
        <path d="M6 4h9l3 3v13H6V4z" />
        <path d="M9 11h6M9 15h4" strokeLinecap="round" />
      </svg>
    );
  }
  if (section === 'appeals') {
    return (
      <svg {...common} viewBox="0 0 24 24">
        <path d="M12 4v16M7 8h7a3 3 0 010 6H9" strokeLinecap="round" />
      </svg>
    );
  }
  if (section === 'tickets') {
    return (
      <svg {...common} viewBox="0 0 24 24">
        <path d="M5 7h14v8H8l-3 3V7z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (section === 'users') {
    return (
      <svg {...common} viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="3" />
        <path d="M6 19c1.2-2.4 3.2-3.5 6-3.5S16.8 16.6 18 19" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common} viewBox="0 0 24 24">
      <path d="M8 6h11M8 12h11M8 18h11" strokeLinecap="round" />
    </svg>
  );
};

const countFor = (section: StaffSection, stats: StaffQueueStats | null) => {
  if (!stats) return 0;
  if (section === 'reports') return stats.reportsNew + stats.reportsInProgress;
  if (section === 'appeals') return stats.appealsOpen;
  if (section === 'tickets') return stats.ticketsOpen + stats.ticketsInProgress + stats.ticketsWaitingUser;
  return 0;
};

const staleFor = (section: StaffSection, stats: StaffQueueStats | null) => {
  if (!stats) return false;
  if (section === 'reports') return stats.staleReports > 0;
  if (section === 'tickets') return stats.staleTickets > 0;
  if (section === 'appeals') return stats.appealsOpen > 0;
  return false;
};

const StaffWorkspace = () => {
  const navigate = useNavigate();
  const { section } = useParams<{ section?: string }>();
  const searchRef = useRef<HTMLInputElement>(null);
  const mode = useStaffLayout();
  useNotificationHub(true);
  const [query, setQuery] = useState('');
  const [access, setAccess] = useState<'loading' | 'ok' | 'denied'>('loading');
  const [role, setRole] = useState('');
  const [actorUserId, setActorUserId] = useState(0);
  const [stats, setStats] = useState<StaffQueueStats | null>(null);
  const [permissions, setPermissions] = useState<StaffPermissions>({
    canAccessStaffPanel: false,
    canModeratePlatform: false,
    canManageTickets: false,
    canManageStaffRoles: false,
    canSeeOthersTickets: false,
    canSeeOthersSafetyCases: false,
  });

  const staffAccess = useMemo<StaffAccess>(
    () => ({
      canModeratePlatform: permissions.canModeratePlatform,
      canManageTickets: permissions.canManageTickets,
    }),
    [permissions.canModeratePlatform, permissions.canManageTickets]
  );
  const activeSection = isStaffSection(section) ? section : null;
  const navItems = useMemo(() => getStaffNavItems(staffAccess), [staffAccess]);
  const iconNav = mode === 'compact' || mode === 'phone';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await fetchStaffMe();
      if (cancelled) return;
      if (!result.success || !result.permissions.canAccessStaffPanel) {
        setAccess('denied');
        return;
      }
      setRole(result.role);
      setActorUserId(result.userId);
      setPermissions({
        canAccessStaffPanel: result.permissions.canAccessStaffPanel,
        canModeratePlatform: result.permissions.canModeratePlatform,
        canManageTickets: result.permissions.canManageTickets,
        canManageStaffRoles: result.permissions.canManageStaffRoles,
        canSeeOthersTickets: result.permissions.canSeeOthersTickets,
        canSeeOthersSafetyCases: result.permissions.canSeeOthersSafetyCases,
      });
      setAccess('ok');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (access !== 'ok') return;
    let cancelled = false;
    (async () => {
      const result = await fetchStaffStats();
      if (!cancelled && result.success) setStats(result.stats);
    })();
    return () => {
      cancelled = true;
    };
  }, [access]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (access !== 'ok') return;
    const fallback = getDefaultStaffSection(staffAccess);
    if (!section || !activeSection || !staffSectionAllowed(activeSection, staffAccess)) {
      navigate(`/staff/${fallback}`, { replace: true });
    }
  }, [access, section, activeSection, navigate, staffAccess]);

  if (access === 'loading') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={28} sx={{ color: '#8e7bff' }} />
      </Box>
    );
  }

  if (access === 'denied') {
    window.location.replace('/');
    return <></>;
  }

  if (!activeSection || !staffSectionAllowed(activeSection, staffAccess)) {
    return <Navigate to={`/staff/${getDefaultStaffSection(staffAccess)}`} replace />;
  }

  return (
    <StaffChromeProvider
      value={{
        query,
        mode,
        actorUserId,
        actorRole: role,
        canSeeOthersTickets: permissions.canSeeOthersTickets,
        canSeeOthersSafetyCases: permissions.canSeeOthersSafetyCases,
      }}
    >
      <Box
        sx={{
          height: '100dvh',
          minHeight: 0,
          width: '100%',
          maxWidth: '100%',
          overflowX: 'hidden',
          display: 'grid',
          gridTemplateRows: mode === 'phone' ? 'auto auto minmax(0, 1fr)' : '56px minmax(0, 1fr)',
          color: '#fff',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: mode === 'phone' ? 1 : 2,
            px: mode === 'phone' ? 1 : 2,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(12, 12, 24, 0.28)',
            backdropFilter: 'blur(16px)',
            minHeight: 56,
            minWidth: 0,
            maxWidth: '100%',
          }}
        >
          <Box
            component="a"
            href="/"
            sx={{
              flexShrink: 0,
              color: '#cfc5ff',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 600,
              px: 0.5,
            }}
          >
            На сайт
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              width: iconNav ? 'auto' : 168,
              flexShrink: 0,
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: 28,
                height: 28,
                borderRadius: '8px',
                display: 'grid',
                placeItems: 'center',
                background: 'linear-gradient(135deg, #6d5dfb 0%, #8e7bff 100%)',
                boxShadow: '0 4px 12px rgba(109, 93, 251, 0.35)',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              M
            </Box>
            {mode !== 'phone' && (
              <Box>
                <Typography sx={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                  Модерация
                </Typography>
                <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.38)' }}>{staffRoleLabel(role)}</Typography>
              </Box>
            )}
          </Box>
          <Box
            component="label"
            sx={{
              flex: 1,
              minWidth: 0,
              height: 34,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 1.5,
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.04)',
            }}
          >
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={activeSection === 'users' ? 'Ник, почта или id' : 'Ник, номер или слово'}
              style={{
                flex: 1,
                minWidth: 0,
                border: 0,
                outline: 'none',
                background: 'transparent',
                color: '#fff',
                font: 'inherit',
                fontSize: 13,
              }}
            />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
            <HeaderNotificationMenu />
            <HeaderMenuAvatar />
          </Box>
        </Box>

        {mode === 'phone' && (
          <Box
            sx={{
              display: 'flex',
              gap: 0.75,
              overflowX: 'auto',
              maxWidth: '100%',
              px: 1,
              py: 0.75,
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {navItems.map((item) => (
              <Box
                key={item.value}
                component="button"
                onClick={() => navigate(item.path)}
                sx={{
                  border: 0,
                  borderRadius: '999px',
                  px: 1.25,
                  py: 0.75,
                  color: '#fff',
                  background: item.value === activeSection ? 'rgba(142,123,255,0.28)' : 'rgba(255,255,255,0.06)',
                  whiteSpace: 'nowrap',
                  font: 'inherit',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                {item.title}
                {countFor(item.value, stats) > 0 ? ` ${countFor(item.value, stats)}` : ''}
              </Box>
            ))}
          </Box>
        )}

        <Box
          sx={{
            minHeight: 0,
            minWidth: 0,
            maxWidth: '100%',
            display: 'grid',
            gridTemplateColumns:
              mode === 'phone' ? 'minmax(0, 1fr)' : iconNav ? '64px minmax(0, 1fr)' : '212px minmax(0, 1fr)',
          }}
        >
          {mode !== 'phone' && (
            <Box
              component="nav"
              aria-label="Разделы"
              sx={{
                borderRight: '1px solid rgba(255,255,255,0.08)',
                p: 1.25,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.25,
                overflow: 'auto',
              }}
            >
              {!iconNav && (
                <Typography
                  sx={{
                    fontSize: 10,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.32)',
                    px: 1.25,
                    pt: 0.5,
                    pb: 0.75,
                  }}
                >
                  Очереди
                </Typography>
              )}
              {navItems.map((item) => {
                const active = item.value === activeSection;
                const count = countFor(item.value, stats);
                const hot = staleFor(item.value, stats);
                return (
                  <Box
                    key={item.value}
                    component="button"
                    onClick={() => navigate(item.path)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      width: '100%',
                      border: 0,
                      textAlign: 'left',
                      color: active ? '#fff' : 'rgba(255,255,255,0.7)',
                      borderRadius: '10px',
                      padding: iconNav ? '10px 0' : '8px 10px',
                      justifyContent: iconNav ? 'center' : 'flex-start',
                      position: 'relative',
                      background: active
                        ? 'linear-gradient(90deg, rgba(109, 93, 251, 0.2) 0%, rgba(142, 123, 255, 0.06) 100%)'
                        : 'transparent',
                      boxShadow: active && !iconNav ? 'inset 2px 0 0 #8e7bff' : 'none',
                      cursor: 'pointer',
                      '&:hover': { background: 'rgba(255,255,255,0.04)', color: '#fff' },
                    }}
                  >
                    {navIcon(item.value)}
                    {!iconNav && (
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.2 }}>{item.title}</Typography>
                        <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', mt: 0.25 }}>
                          {item.description}
                        </Typography>
                      </Box>
                    )}
                    {count > 0 && (
                      <Box
                        sx={{
                          marginLeft: iconNav ? 0 : 'auto',
                          position: iconNav ? 'absolute' : 'static',
                          top: 4,
                          right: 6,
                          minWidth: 18,
                          height: 18,
                          px: 0.75,
                          borderRadius: '999px',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 11,
                          fontWeight: 700,
                          background: hot ? 'rgba(255,167,38,0.18)' : 'rgba(142,123,255,0.28)',
                          color: hot ? '#ffb74d' : '#cfc5ff',
                        }}
                      >
                        {count}
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Box>
          )}

          <Box sx={{ minWidth: 0, minHeight: 0, height: '100%' }}>
            {activeSection === 'reports' && permissions.canModeratePlatform && <StaffReportsSection />}
            {activeSection === 'appeals' && permissions.canModeratePlatform && <StaffAppealsSection />}
            {activeSection === 'tickets' && permissions.canManageTickets && <StaffTicketsSection />}
            {activeSection === 'users' && permissions.canModeratePlatform && (
              <StaffUsersSection
                canManageStaffRoles={permissions.canManageStaffRoles}
                canModeratePlatform={permissions.canModeratePlatform}
                actorRole={role}
              />
            )}
            {activeSection === 'audit' && <StaffAuditSection />}
          </Box>
        </Box>
      </Box>
    </StaffChromeProvider>
  );
};

export const StaffPage: FC = settingLayout(StaffWorkspace, false, true, false);
