import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import {
  StaffUserDetail,
  fetchStaffLoginHistory,
  fetchStaffReportHistory,
  fetchStaffSanctionHistory,
  fetchStaffTicketHistory,
  fetchStaffUser,
} from '../../api/staffApi';
import { TICKET_CATEGORY_LABELS } from '../../api/supportTicketsApi';

type Props = {
  userId: number;
  heading: string;
  showSafety: boolean;
  showTickets: boolean;
};

const PAGE = 10;
const line = { fontSize: 13, color: 'rgba(255,255,255,0.78)' };
const quietButton = { p: 0, minWidth: 0, textTransform: 'none' as const, color: '#cfc5ff', fontSize: 13 };

const when = (value?: string | null) => (value ? new Date(value).toLocaleString() : '—');

const sanctionType = (type: string) =>
  ({
    warning: 'Предупреждение',
    chat_mute: 'Мут чата',
    stream_ban: 'Бан стрима',
    login_ban: 'Бан входа',
    full_ban: 'Полный бан',
  })[type] || type;

const sanctionStatus = (status: string) =>
  ({ active: 'действует', revoked: 'снято', expired: 'истекло' })[status] || status;

const ticketStatus = (status: string) =>
  ({ open: 'открыт', in_progress: 'в работе', waiting_user: 'ждём ответ', resolved: 'решён', closed: 'закрыт' })[
    status
  ] || status;

const reportStatus = (status: string) =>
  ({ new: 'новая', in_progress: 'в работе', resolved: 'закрыта', rejected: 'отклонена' })[status] || status;

const reportReason = (reason: string) =>
  ({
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
  })[reason] || reason;

const offsetLabel = (seconds?: number | null) => {
  if (seconds == null || Number.isNaN(seconds)) return null;
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  if (hours > 0) return `${hours} ч ${minutes} мин от старта`;
  if (minutes > 0) return `${minutes} мин от старта`;
  return 'в момент старта';
};

type HistoryRow = { id: number; line: string; details: string[] };

const HistoryBlock = ({
  title,
  userId,
  load,
}: {
  title: string;
  userId: number;
  load: (
    userId: number,
    take: number,
    beforeId?: number
  ) => Promise<{ success: true; items: HistoryRow[] } | { success: false; message?: string }>;
}) => {
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [started, setStarted] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);

  const run = async (beforeId?: number) => {
    setLoading(true);
    setError('');
    const result = await load(userId, PAGE, beforeId);
    setLoading(false);
    if (!result.success) {
      setError(result.message || 'Раздел не открылся');
      return;
    }
    setStarted(true);
    setHasMore(result.items.length === PAGE);
    setRows((prev) => (beforeId ? [...prev, ...result.items] : result.items));
  };

  const oldest = rows.length > 0 ? rows[rows.length - 1].id : undefined;

  return (
    <Box>
      <Button onClick={() => !started && void run()} disabled={loading || started} sx={quietButton}>
        {loading && !started ? 'Загрузка…' : title}
      </Button>
      {error && <Typography sx={{ color: '#ff8a8a', fontSize: 12 }}>{error}</Typography>}
      {started && rows.length === 0 && <Typography sx={line}>Пока пусто</Typography>}
      {rows.map((row) => (
        <Box key={row.id} sx={{ mt: 0.5 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
            <Typography
              sx={{ ...line, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {row.line}
            </Typography>
            <Button onClick={() => setOpenId(openId === row.id ? null : row.id)} sx={{ ...quietButton, flexShrink: 0 }}>
              {openId === row.id ? 'Скрыть' : 'Раскрыть'}
            </Button>
          </Box>
          {openId === row.id &&
            row.details.map((detail, index) => (
              <Typography key={`${row.id}-${index}`} sx={{ ...line, whiteSpace: 'pre-wrap', pl: 0.5 }}>
                {detail}
              </Typography>
            ))}
        </Box>
      ))}
      {started && hasMore && (
        <Button
          disabled={loading || oldest == null}
          onClick={() => oldest != null && void run(oldest)}
          sx={quietButton}
        >
          {loading ? 'Загрузка…' : `Ещё ${PAGE}`}
        </Button>
      )}
    </Box>
  );
};

export const StaffPersonBrief = ({ userId, heading, showSafety, showTickets }: Props) => {
  const [user, setUser] = useState<StaffUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setUser(null);
    setOpen(false);
    setError('');
    (async () => {
      const card = await fetchStaffUser(userId);
      if (cancelled) return;
      if (!card.success) setError(card.message || 'Не удалось открыть карточку');
      else setUser(card.user);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <Box
      sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
    >
      <Typography
        sx={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}
      >
        {heading}
      </Typography>
      {loading ? (
        <CircularProgress size={18} sx={{ color: '#8e7bff', mt: 1 }} />
      ) : user ? (
        <Box sx={{ mt: 0.75, display: 'flex', flexDirection: 'column', gap: 0.35 }}>
          <Typography sx={{ ...line, color: '#fff', fontWeight: 700 }}>
            {user.nickname || 'Без ника'} · #{user.id}
          </Typography>
          <Typography sx={line}>Роль: {user.role}</Typography>
          <Typography sx={line}>
            Регистрация: {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
          </Typography>
          {user.email && <Typography sx={line}>Почта: {user.email}</Typography>}
          <Typography sx={line}>Действующих наказаний: {user.activeSanctionCount}</Typography>
        </Box>
      ) : null}
      {error && <Typography sx={{ color: '#ff8a8a', fontSize: 12, mt: 0.75 }}>{error}</Typography>}
      {(showSafety || showTickets) && (
        <Button onClick={() => setOpen((value) => !value)} sx={{ ...quietButton, mt: 1 }}>
          {open ? 'Скрыть' : 'Подробнее'}
        </Button>
      )}
      {open && (
        <Box sx={{ mt: 0.5, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {showSafety && (
            <HistoryBlock
              title="Наказания"
              userId={userId}
              load={async (id, take, beforeId) => {
                const result = await fetchStaffSanctionHistory(id, take, beforeId);
                if (!result.success) return result;
                return {
                  success: true as const,
                  items: result.items.map((item) => ({
                    id: item.id,
                    line: `${sanctionType(item.type)} · ${sanctionStatus(item.status)} · ${when(item.createdAt)}`,
                    details: [
                      `Кто выдал: ${item.issuedByNickname || '—'}`,
                      `За что: ${item.reason || '—'}`,
                      `Срок: ${item.expiresAt ? when(item.expiresAt) : 'без срока'}`,
                      item.revokedAt
                        ? `Снял: ${item.revokedByNickname || '—'} · ${when(item.revokedAt)} · ${item.revokeReason || '—'}`
                        : 'Не снимали',
                    ],
                  })),
                };
              }}
            />
          )}
          {showTickets && (
            <HistoryBlock
              title="Вопросы"
              userId={userId}
              load={async (id, take, beforeId) => {
                const result = await fetchStaffTicketHistory(id, take, beforeId);
                if (!result.success) return result;
                return {
                  success: true as const,
                  items: result.items.map((item) => ({
                    id: item.id,
                    line: `#${item.id} · ${ticketStatus(item.status)} · ${item.subject}`,
                    details: [
                      `Категория: ${TICKET_CATEGORY_LABELS[item.category] || item.category}`,
                      `Создан: ${when(item.createdAt)} · обновлён: ${when(item.updatedAt)}`,
                      `Вёл: ${item.assigneeNickname || 'никто'}`,
                      item.firstMessage || 'Текста нет',
                    ],
                  })),
                };
              }}
            />
          )}
          {showSafety && (
            <HistoryBlock
              title="Жалобы"
              userId={userId}
              load={async (id, take, beforeId) => {
                const result = await fetchStaffReportHistory(id, take, beforeId);
                if (!result.success) return result;
                return {
                  success: true as const,
                  items: result.items.map((item) => ({
                    id: item.id,
                    line: `#${item.id} · ${reportStatus(item.status)} · ${reportReason(item.reason)} · ${when(item.createdAt)}`,
                    details: [
                      item.details || 'Подробностей нет',
                      item.streamTitleAtReport ? `Название тогда: ${item.streamTitleAtReport}` : 'Снимка названия нет',
                      offsetLabel(item.complaintOffsetSeconds) || 'Минута не записана',
                      `Итог: ${item.resolutionNote || '—'}`,
                      `Вёл: ${item.assigneeNickname || 'никто'}`,
                    ],
                  })),
                };
              }}
            />
          )}
          {showSafety && (
            <HistoryBlock
              title="Входы"
              userId={userId}
              load={async (id, take, beforeId) => {
                const result = await fetchStaffLoginHistory(id, take, beforeId);
                if (!result.success) return result;
                return {
                  success: true as const,
                  items: result.items.map((item) => ({
                    id: item.id,
                    line: `${when(item.loggedInAt)} · ${item.ipAddress} · ${item.deviceType}`,
                    details: [
                      `Время: ${when(item.loggedInAt)}`,
                      `IP: ${item.ipAddress}`,
                      `Устройство: ${item.deviceType}`,
                    ],
                  })),
                };
              }}
            />
          )}
        </Box>
      )}
    </Box>
  );
};
