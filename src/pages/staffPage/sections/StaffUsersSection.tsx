import { useEffect, useState } from 'react';
import { Box, Button, Chip, CircularProgress, MenuItem, TextField, Typography } from '@mui/material';
import {
  SANCTION_DURATION_OPTIONS,
  SANCTION_TYPE_OPTIONS,
  STAFF_ROLE_OPTIONS,
  StaffUserDetail,
  StaffUserSearch,
  fetchStaffUser,
  issueStaffSanction,
  normalizeStaffRole,
  revokeStaffSanction,
  searchStaffUsers,
  setStaffUserRole,
} from '../../../api/staffApi';
import { sanctionTypeLabel } from '../../../api/appealsApi';
import { canIssueSevereSanction, staffRoleLabel } from '../staff.constants';
import {
  StaffSplit,
  staffDangerButtonSx,
  staffFieldSx,
  staffPrimaryButtonSx,
  staffRowSx,
  useStaffChrome,
} from '../staffChrome';

type Props = {
  canManageStaffRoles: boolean;
  canModeratePlatform: boolean;
  actorRole: string;
};

export const StaffUsersSection = ({ canManageStaffRoles, canModeratePlatform, actorRole }: Props) => {
  const { query, mode } = useStaffChrome();
  const [users, setUsers] = useState<StaffUserSearch[]>([]);
  const [selected, setSelected] = useState<StaffUserDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [punishOpen, setPunishOpen] = useState(false);
  const [roleDraft, setRoleDraft] = useState('User');
  const [sanctionType, setSanctionType] = useState('chat_mute');
  const [sanctionDuration, setSanctionDuration] = useState<number | null>(60);
  const [sanctionReason, setSanctionReason] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingUser, setIsLoadingUser] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSanctionBusy, setIsSanctionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const normalizedActorRole = normalizeStaffRole(actorRole);
  const roleOptions =
    normalizedActorRole === 'Owner'
      ? STAFF_ROLE_OPTIONS
      : STAFF_ROLE_OPTIONS.filter((r) => r.value !== 'Owner' && r.value !== 'Admin');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setUsers([]);
      setError(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setIsSearching(true);
      setError(null);
      const result = await searchStaffUsers(q);
      if (cancelled) return;
      setIsSearching(false);
      if (!result.success) {
        setError(result.message || 'Ошибка поиска');
        setUsers([]);
        return;
      }
      setUsers(result.users);
      if (result.users.length === 0) setSelected(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [query]);

  const openUser = async (id: number) => {
    setIsLoadingUser(true);
    setError(null);
    setNotice(null);
    setPunishOpen(false);
    if (mode !== 'wide' && mode !== 'medium') setDetailOpen(true);
    const result = await fetchStaffUser(id);
    setIsLoadingUser(false);
    if (!result.success) {
      setError(result.message || 'Не удалось загрузить пользователя');
      return;
    }
    setSelected(result.user);
    setRoleDraft(normalizeStaffRole(result.user.role));
    setSanctionReason('');
  };

  const saveRole = async () => {
    if (!selected) return;
    setIsSaving(true);
    setError(null);
    setNotice(null);
    const result = await setStaffUserRole(selected.id, roleDraft);
    setIsSaving(false);
    if (!result.success) {
      setError(result.message || 'Не удалось сменить роль');
      return;
    }
    setSelected(result.user);
    setRoleDraft(normalizeStaffRole(result.user.role));
    setUsers((prev) => prev.map((u) => (u.id === result.user.id ? { ...u, role: result.user.role } : u)));
    setNotice('Роль обновлена');
  };

  const issueSanction = async () => {
    if (!selected || sanctionReason.trim().length < 3) return;
    setIsSanctionBusy(true);
    setError(null);
    setNotice(null);
    const result = await issueStaffSanction({
      targetUserId: selected.id,
      type: sanctionType,
      reason: sanctionReason.trim(),
      durationMinutes: sanctionType === 'warning' ? null : sanctionDuration,
    });
    setIsSanctionBusy(false);
    if (!result.success) {
      setError(result.message || 'Не удалось выдать санкцию');
      return;
    }
    setSanctionReason('');
    setPunishOpen(false);
    await openUser(selected.id);
    setNotice('Санкция выдана');
  };

  const revokeSanction = async (id: number) => {
    setIsSanctionBusy(true);
    setError(null);
    setNotice(null);
    const result = await revokeStaffSanction(id);
    setIsSanctionBusy(false);
    if (!result.success) {
      setError(result.message || 'Не удалось снять санкцию');
      return;
    }
    if (selected) await openUser(selected.id);
    setNotice('Санкция снята');
  };

  const severe = canIssueSevereSanction(actorRole);
  const typeOptions = severe
    ? SANCTION_TYPE_OPTIONS
    : SANCTION_TYPE_OPTIONS.filter((option) => option.value !== 'full_ban');
  const durationOptions = severe
    ? SANCTION_DURATION_OPTIONS
    : SANCTION_DURATION_OPTIONS.filter((option) => option.value !== null);
  const sanctionLabel = typeOptions.find((option) => option.value === sanctionType)?.label || sanctionType;

  return (
    <StaffSplit
      detailOpen={detailOpen}
      onBack={() => setDetailOpen(false)}
      toolbar={
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em' }}>Люди</Typography>
          <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', mt: 0.25 }}>
            {isSearching ? 'Ищем…' : 'Поиск сверху: ник, почта или id, от 2 символов.'}
          </Typography>
        </Box>
      }
      list={
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {error && !selected && <Typography sx={{ color: '#ff8a8a', fontSize: 14, px: 1 }}>{error}</Typography>}
          {users.length === 0 && (
            <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, px: 1, py: 2 }}>
              {query.trim().length < 2 ? 'Введите запрос сверху' : 'Никого не нашли'}
            </Typography>
          )}
          {users.map((user) => (
            <Box
              key={user.id}
              component="button"
              onClick={() => void openUser(user.id)}
              sx={staffRowSx(selected?.id === user.id)}
            >
              <Box
                sx={{ width: 3, borderRadius: 99, bgcolor: user.activeSanctionCount > 0 ? '#ffb74d' : 'transparent' }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 13.5,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.nickname}
                </Typography>
                <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', mt: 0.25 }}>
                  {staffRoleLabel(user.role)}
                  {user.activeSanctionCount > 0 ? ` · наказаний ${user.activeSanctionCount}` : ''}
                </Typography>
              </Box>
              <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.38)' }}>#{user.id}</Typography>
            </Box>
          ))}
        </Box>
      }
      detail={
        isLoadingUser ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={28} sx={{ color: '#8e7bff' }} />
          </Box>
        ) : selected ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.38)' }}>#{selected.id}</Typography>
              <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em', mt: 0.5 }}>
                {selected.nickname}
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', mt: 0.5 }}>
                {selected.email || 'почта скрыта'} · с {new Date(selected.createdAt).toLocaleDateString()}
              </Typography>
              <Chip
                size="small"
                label={staffRoleLabel(selected.role)}
                sx={{ mt: 1, height: 22, bgcolor: 'rgba(142,123,255,0.18)', color: '#fff' }}
              />
            </Box>
            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.25, flex: 1 }}>
              {error && <Typography sx={{ color: '#ff8a8a', fontSize: 14 }}>{error}</Typography>}
              {notice && <Typography sx={{ color: '#6fff79', fontSize: 14 }}>{notice}</Typography>}
              {canManageStaffRoles && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <TextField
                    select
                    size="small"
                    label="Роль"
                    value={roleDraft}
                    onChange={(event) => setRoleDraft(event.target.value)}
                    sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
                  >
                    {roleOptions.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button
                    size="small"
                    disabled={isSaving || roleDraft === normalizeStaffRole(selected.role)}
                    onClick={() => void saveRole()}
                    variant="contained"
                    sx={staffPrimaryButtonSx}
                  >
                    {isSaving ? '...' : 'Сохранить'}
                  </Button>
                </Box>
              )}
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Действующие наказания</Typography>
              {selected.activeSanctions.length === 0 ? (
                <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>Нет</Typography>
              ) : (
                selected.activeSanctions.map((sanction) => (
                  <Box key={sanction.id} sx={{ pl: 1.25, borderLeft: '2px solid rgba(255,183,77,0.7)' }}>
                    <Typography sx={{ fontSize: 13 }}>{sanctionTypeLabel(sanction.type)}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>{sanction.reason}</Typography>
                    <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.38)' }}>
                      {sanction.expiresAt ? `до ${new Date(sanction.expiresAt).toLocaleString()}` : 'бессрочно'}
                    </Typography>
                    {canModeratePlatform && (
                      <Button
                        size="small"
                        disabled={isSanctionBusy}
                        onClick={() => void revokeSanction(sanction.id)}
                        sx={{ textTransform: 'none', color: '#6fff79', px: 0, minWidth: 0 }}
                      >
                        Снять
                      </Button>
                    )}
                  </Box>
                ))
              )}
              {canModeratePlatform && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 0.5 }}>
                  {punishOpen && (
                    <>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <TextField
                          select
                          size="small"
                          label="Наказание"
                          value={sanctionType}
                          onChange={(event) => setSanctionType(event.target.value)}
                          sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
                        >
                          {typeOptions.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                              {option.label}
                            </MenuItem>
                          ))}
                        </TextField>
                        {sanctionType !== 'warning' && (
                          <TextField
                            select
                            size="small"
                            label="На сколько"
                            value={sanctionDuration === null ? 'perm' : String(sanctionDuration)}
                            onChange={(event) => {
                              const value = event.target.value;
                              setSanctionDuration(value === 'perm' ? null : Number(value));
                            }}
                            sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 120px' }}
                          >
                            {durationOptions.map((option) => (
                              <MenuItem
                                key={String(option.value)}
                                value={option.value === null ? 'perm' : String(option.value)}
                              >
                                {option.label}
                              </MenuItem>
                            ))}
                          </TextField>
                        )}
                      </Box>
                      <TextField
                        size="small"
                        label="Почему"
                        value={sanctionReason}
                        onChange={(event) => setSanctionReason(event.target.value.slice(0, 500))}
                        sx={staffFieldSx}
                        fullWidth
                      />
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          disabled={isSanctionBusy || sanctionReason.trim().length < 3}
                          onClick={() => void issueSanction()}
                          variant="contained"
                          sx={staffDangerButtonSx}
                        >
                          {isSanctionBusy ? 'Выдаём…' : `Выдать: ${sanctionLabel}`}
                        </Button>
                        <Button
                          onClick={() => setPunishOpen(false)}
                          sx={{ textTransform: 'none', color: 'rgba(255,255,255,0.7)' }}
                        >
                          Скрыть
                        </Button>
                      </Box>
                    </>
                  )}
                  {!punishOpen && (
                    <Button
                      onClick={() => setPunishOpen(true)}
                      sx={{ alignSelf: 'flex-start', textTransform: 'none', color: '#cfc5ff', px: 0 }}
                    >
                      Выдать наказание
                    </Button>
                  )}
                </Box>
              )}
            </Box>
          </Box>
        ) : (
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', p: 2 }}>Выберите человека</Typography>
        )
      }
    />
  );
};
