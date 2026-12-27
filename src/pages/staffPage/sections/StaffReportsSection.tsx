import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Chip, CircularProgress, MenuItem, TextField, Typography } from '@mui/material';
import { PlatformReport } from '../../../api/reportsApi';
import { fetchStaffReports, updateStaffReport } from '../../../api/staffReportsApi';
import {
  SANCTION_DURATION_OPTIONS,
  SANCTION_TYPE_OPTIONS,
  STAFF_STALE_HOURS,
  isStaffQueueStale,
} from '../../../api/staffApi';
import { canIssueSevereSanction, matchesAssignee, matchesStaffQuery } from '../staff.constants';
import { StaffQueueFilters, emptyStaffQueueFilters, staffQueueDayEnd, staffQueueDayStart } from '../StaffQueueFilters';
import { StaffSplit, staffDangerButtonSx, staffFieldSx, staffRowSx, useStaffChrome } from '../staffChrome';
import { StaffPersonBrief } from '../StaffPersonBrief';

const OPEN_STATUSES = ['new', 'in_progress'];
const DEFAULT_SANCTION_TYPE = 'chat_mute';
const DEFAULT_SANCTION_DURATION: number | null = 60;

const STATUS_FILTERS = [
  { value: 'open', label: 'Открытые' },
  { value: 'resolved', label: 'Закрытые' },
  { value: 'rejected', label: 'Отклонённые' },
  { value: 'all', label: 'Все' },
];

const statusLabelRu = (status: string) => {
  const map: Record<string, string> = {
    new: 'Новая',
    in_progress: 'В работе',
    resolved: 'Закрыта',
    rejected: 'Отклонена',
  };
  return map[status] || status;
};

const reasonLabel = (reason: string) => {
  const map: Record<string, string> = {
    child_safety: 'Дети',
    terrorism: 'Терроризм',
    violence: 'Жестокость',
    sexual: 'Сексуальный контент',
    self_harm: 'Самоповреждение',
    harassment: 'Травля',
    hate: 'Ненависть',
    spam: 'Спам',
    wrong_category: 'Категория',
    other: 'Другое',
    illegal: 'Запрещённый контент',
  };
  return map[reason] ?? reason;
};

const targetLabel = (report: PlatformReport) => {
  if (report.targetType === 'message') return 'сообщение';
  if (report.targetType === 'stream') return 'стрим';
  if (report.targetType === 'channel') return 'канал';
  return 'профиль';
};

const formatComplaintOffset = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  if (hours > 0) return `${hours} ч ${minutes} мин от старта`;
  if (minutes > 0) return `${minutes} мин от старта`;
  return 'в момент старта';
};

const sanctionActionLabel = (type: string, minutes: number | null) => {
  const typeLabel = SANCTION_TYPE_OPTIONS.find((option) => option.value === type)?.label || type;
  if (type === 'warning') return typeLabel;
  const duration = SANCTION_DURATION_OPTIONS.find((option) => option.value === minutes)?.label;
  return duration ? `${typeLabel} · ${duration}` : typeLabel;
};

export const StaffReportsSection = () => {
  const { query, mode, actorUserId, actorRole, canSeeOthersSafetyCases } = useStaffChrome();
  const [filters, setFilters] = useState(emptyStaffQueueFilters());
  const [reports, setReports] = useState<PlatformReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [sanctionTypes, setSanctionTypes] = useState<Record<number, string>>({});
  const [sanctionDurations, setSanctionDurations] = useState<Record<number, number | null>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const result = await fetchStaffReports({
      status: filters.status,
      take: 100,
      from: staffQueueDayStart(filters.from),
      to: staffQueueDayEnd(filters.to),
      assigneeUserId: filters.assigneeUserId ? Number(filters.assigneeUserId) : undefined,
      user: filters.user.trim() || undefined,
    });
    setIsLoading(false);
    if (!result.success) {
      setError(result.message);
      setReports([]);
      return;
    }
    setReports(result.reports);
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(
    () =>
      reports.filter(
        (report) =>
          matchesAssignee(filters.assignee, report.assigneeUserId, actorUserId) &&
          matchesStaffQuery(
            query,
            `${report.id} ${report.targetNickname || ''} ${report.streamerNickname || ''} ${report.reason} ${report.details || ''} ${report.messageSnapshot || ''}`
          )
      ),
    [reports, query, filters.assignee, actorUserId]
  );

  useEffect(() => {
    if (!visible.some((report) => report.id === selectedId)) {
      setSelectedId(visible[0]?.id ?? null);
    }
  }, [visible, selectedId]);

  const selected = visible.find((report) => report.id === selectedId) || null;
  const takenByMe = Boolean(selected && selected.assigneeUserId === actorUserId);
  const canWorkSelected = Boolean(
    selected &&
      (takenByMe || (canSeeOthersSafetyCases && selected.assigneeUserId != null && selected.assigneeUserId > 0))
  );

  const getSanctionType = (reportId: number) => sanctionTypes[reportId] || DEFAULT_SANCTION_TYPE;
  const getSanctionDuration = (reportId: number) =>
    sanctionDurations[reportId] === undefined ? DEFAULT_SANCTION_DURATION : sanctionDurations[reportId];

  const runUpdate = async (id: number, payload: Parameters<typeof updateStaffReport>[1]) => {
    setBusyId(id);
    setActionError(null);
    const result = await updateStaffReport(id, payload);
    setBusyId(null);
    if (!result.success) {
      setActionError(result.message);
      return;
    }
    await load();
  };

  const openReport = (id: number) => {
    setSelectedId(id);
    if (mode !== 'wide' && mode !== 'medium') setDetailOpen(true);
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={28} sx={{ color: '#8e7bff' }} />
      </Box>
    );
  }

  const severe = canIssueSevereSanction(actorRole);
  const typeOptions = severe
    ? SANCTION_TYPE_OPTIONS
    : SANCTION_TYPE_OPTIONS.filter((option) => option.value !== 'full_ban');
  const durationOptions = severe
    ? SANCTION_DURATION_OPTIONS
    : SANCTION_DURATION_OPTIONS.filter((option) => option.value !== null);
  const sanctionType = selected ? getSanctionType(selected.id) : DEFAULT_SANCTION_TYPE;
  const sanctionMinutes = selected ? getSanctionDuration(selected.id) : DEFAULT_SANCTION_DURATION;
  const needsDuration = sanctionType !== 'warning';
  const channelNick = selected?.streamerNickname || selected?.targetNickname;

  return (
    <StaffSplit
      detailOpen={detailOpen}
      onBack={() => setDetailOpen(false)}
      toolbar={
        <>
          <Box>
            <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em' }}>Жалобы</Typography>
            <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', mt: 0.25 }}>
              С кнопки «Пожаловаться». Дольше {STAFF_STALE_HOURS} ч отмечены.
            </Typography>
          </Box>
          <Box sx={{ width: { xs: '100%', md: 420 }, maxWidth: '100%' }}>
            <StaffQueueFilters
              statuses={STATUS_FILTERS}
              value={filters}
              onChange={setFilters}
              canSeeOthers={canSeeOthersSafetyCases}
              queue="reports"
              statusVariant="segments"
            />
          </Box>
        </>
      }
      list={
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {error && <Typography sx={{ color: '#ff8a8a', fontSize: 14, px: 1 }}>{error}</Typography>}
          {visible.length === 0 && (
            <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, px: 1, py: 2 }}>Жалоб нет</Typography>
          )}
          {visible.map((report) => {
            const stale = isStaffQueueStale(report.updatedAt || report.createdAt, report.status, OPEN_STATUSES);
            const urgent = report.reason === 'child_safety' || report.reason === 'terrorism';
            return (
              <Box
                key={report.id}
                component="button"
                onClick={() => openReport(report.id)}
                sx={staffRowSx(report.id === selectedId)}
              >
                <Box
                  sx={{
                    width: 3,
                    borderRadius: 99,
                    bgcolor: urgent
                      ? '#ff6b6b'
                      : stale
                        ? '#ffb74d'
                        : report.status === 'in_progress'
                          ? '#8e7bff'
                          : 'transparent',
                  }}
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
                    {report.targetNickname || report.streamerNickname || 'Без ника'} · {targetLabel(report)}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 0.5 }}>
                    <Chip
                      size="small"
                      label={reasonLabel(report.reason)}
                      sx={{ height: 18, fontSize: 11, color: urgent ? '#ffb4b4' : '#fff' }}
                    />
                    {report.reporterCount > 1 && (
                      <Chip
                        size="small"
                        label={`${report.reporterCount} жалобы`}
                        sx={{ height: 18, fontSize: 11, color: '#cfc5ff' }}
                      />
                    )}
                    {stale && <Chip size="small" label="Давно" sx={{ height: 18, fontSize: 11, color: '#ffb74d' }} />}
                  </Box>
                </Box>
                <Typography sx={{ fontSize: 11, color: 'rgba(255,255,255,0.38)' }}>#{report.id}</Typography>
              </Box>
            );
          })}
        </Box>
      }
      detail={
        selected ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.38)' }}>
                Кейс #{selected.id} · {statusLabelRu(selected.status)}
              </Typography>
              <Typography sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em', mt: 0.5 }}>
                {selected.targetNickname || selected.streamerNickname || 'Жалоба'} · {targetLabel(selected)}
              </Typography>
            </Box>
            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1 }}>
              {selected.targetUserId ? (
                <StaffPersonBrief
                  userId={selected.targetUserId}
                  heading="На кого жалоба"
                  showSafety
                  showTickets={['Support', 'SupportLead', 'Admin', 'Owner'].includes(actorRole)}
                />
              ) : null}
              {actionError && <Typography sx={{ color: '#ff8a8a', fontSize: 14 }}>{actionError}</Typography>}
              {channelNick && (
                <Typography sx={{ fontSize: 13 }}>
                  Канал:{' '}
                  <Link to={`/${channelNick}`} style={{ color: '#cfc5ff', fontWeight: 600 }}>
                    {channelNick}
                  </Link>
                  {selected.streamId ? ` · стрим #${selected.streamId}` : ''}
                </Typography>
              )}
              {(selected.streamTitleAtReport ||
                selected.streamStartedAt ||
                selected.complaintOffsetSeconds != null) && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  {selected.streamTitleAtReport && (
                    <Typography sx={{ fontSize: 13 }}>
                      Название в момент жалобы: {selected.streamTitleAtReport}
                    </Typography>
                  )}
                  {selected.complaintOffsetSeconds != null && (
                    <Typography sx={{ fontSize: 13 }}>
                      Минута жалобы: {formatComplaintOffset(selected.complaintOffsetSeconds)}
                    </Typography>
                  )}
                  {selected.streamStartedAt && (
                    <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
                      Начало: {new Date(selected.streamStartedAt).toLocaleString()}
                      {selected.streamEndedAt
                        ? ` · конец: ${new Date(selected.streamEndedAt).toLocaleString()}`
                        : ' · ещё идёт'}
                    </Typography>
                  )}
                  {!selected.streamId && selected.streamTitleAtReport && (
                    <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>Стрим удалён</Typography>
                  )}
                </Box>
              )}
              {selected.messageSnapshot && (
                <Box
                  sx={{
                    p: 1.25,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(0,0,0,0.28)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    whiteSpace: 'pre-wrap',
                    fontSize: 13,
                  }}
                >
                  {selected.messageSnapshot}
                </Box>
              )}
              {(selected.reporters.length > 0 ? selected.reporters : []).map((reporter) => (
                <Box
                  key={`${selected.id}-${reporter.id}`}
                  sx={{ pl: 1.25, borderLeft: '2px solid rgba(142,123,255,0.45)' }}
                >
                  <Typography sx={{ fontSize: 13 }}>{reporter.reporterNickname || reporter.reporterUserId}</Typography>
                  {reporter.details && (
                    <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>{reporter.details}</Typography>
                  )}
                </Box>
              ))}
              {selected.linkedSanctionId && (
                <Typography sx={{ fontSize: 12, color: '#6fff79' }}>Санкция #{selected.linkedSanctionId}</Typography>
              )}
              {(selected.status === 'resolved' || selected.status === 'rejected') && (
                <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', whiteSpace: 'pre-wrap' }}>
                  {selected.resolutionNote || 'Без комментария'}
                  {selected.assigneeNickname ? ` · ${selected.assigneeNickname}` : ''}
                </Typography>
              )}
              {(selected.status === 'new' || selected.status === 'in_progress') && (
                <>
                  {!canWorkSelected && (
                    <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.55)' }}>
                      Просмотр не берёт жалобу в работу. Нажмите «В работу», затем можно закрыть кейс.
                    </Typography>
                  )}
                  <TextField
                    size="small"
                    label="Комментарий к решению"
                    value={notes[selected.id] || ''}
                    onChange={(event) =>
                      setNotes((prev) => ({ ...prev, [selected.id]: event.target.value.slice(0, 500) }))
                    }
                    sx={staffFieldSx}
                    fullWidth
                    disabled={!canWorkSelected}
                  />
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <TextField
                      select
                      size="small"
                      label="Наказание"
                      value={sanctionType}
                      disabled={!selected.targetUserId || !canWorkSelected}
                      onChange={(event) => setSanctionTypes((prev) => ({ ...prev, [selected.id]: event.target.value }))}
                      sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
                    >
                      {typeOptions.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </TextField>
                    {needsDuration && (
                      <TextField
                        select
                        size="small"
                        label="На сколько"
                        value={sanctionMinutes === null ? 'perm' : String(sanctionMinutes)}
                        disabled={!selected.targetUserId || !canWorkSelected}
                        onChange={(event) => {
                          const value = event.target.value;
                          setSanctionDurations((prev) => ({
                            ...prev,
                            [selected.id]: value === 'perm' ? null : Number(value),
                          }));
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
                </>
              )}
            </Box>
            {(selected.status === 'new' || selected.status === 'in_progress') && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  p: 1.5,
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <Button
                  disabled={busyId === selected.id || takenByMe}
                  onClick={() => runUpdate(selected.id, { status: 'in_progress', assignToMe: true })}
                  sx={{ textTransform: 'none', color: '#fff' }}
                >
                  В работу
                </Button>
                <Button
                  disabled={busyId === selected.id || !selected.targetUserId || !canWorkSelected}
                  onClick={() =>
                    runUpdate(selected.id, {
                      status: 'resolved',
                      resolutionNote: notes[selected.id] || sanctionActionLabel(sanctionType, sanctionMinutes),
                      sanction: selected.targetUserId
                        ? {
                            targetUserId: selected.targetUserId,
                            type: sanctionType,
                            reason:
                              notes[selected.id] ||
                              `${sanctionActionLabel(sanctionType, sanctionMinutes)} по жалобе #${selected.id}`,
                            durationMinutes: needsDuration ? sanctionMinutes : null,
                          }
                        : undefined,
                    })
                  }
                  variant="contained"
                  sx={staffDangerButtonSx}
                >
                  {selected.targetUserId ? `Выдать: ${sanctionActionLabel(sanctionType, sanctionMinutes)}` : 'Нет цели'}
                </Button>
                <Button
                  disabled={busyId === selected.id || !canWorkSelected}
                  onClick={() =>
                    runUpdate(selected.id, {
                      status: 'rejected',
                      resolutionNote: notes[selected.id] || 'Отклонено',
                    })
                  }
                  sx={{ textTransform: 'none', color: '#ff8a8a' }}
                >
                  Нарушения нет
                </Button>
              </Box>
            )}
          </Box>
        ) : (
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', p: 2 }}>Выберите жалобу</Typography>
        )
      }
    />
  );
};
