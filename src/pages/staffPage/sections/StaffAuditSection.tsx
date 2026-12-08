import { useState } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { StaffAuditEntry, auditActionLabel, fetchStaffAudit } from '../../../api/staffApi';
import { matchesStaffQuery } from '../staff.constants';
import { staffPrimaryButtonSx, useStaffChrome } from '../staffChrome';

const PAGE = 40;

const panelSx = {
  p: 1.5,
  borderRadius: 2,
  bgcolor: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(255,255,255,0.08)',
};

export const StaffAuditSection = () => {
  const { query } = useStaffChrome();
  const [entries, setEntries] = useState<StaffAuditEntry[]>([]);
  const [started, setStarted] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  const load = async (beforeId?: number) => {
    setIsLoading(true);
    setError(null);
    const result = await fetchStaffAudit(PAGE, beforeId);
    setIsLoading(false);
    if (!result.success) {
      setError(result.message || 'Не удалось загрузить журнал');
      return;
    }
    setStarted(true);
    setHasMore(result.entries.length === PAGE);
    setEntries((prev) => (beforeId ? [...prev, ...result.entries] : result.entries));
  };

  const visible = entries.filter((entry) =>
    matchesStaffQuery(
      query,
      `${entry.action} ${entry.actorNickname || ''} ${entry.targetNickname || ''} ${entry.details || ''}`
    )
  );
  const oldestId = entries.length > 0 ? entries[entries.length - 1].id : undefined;

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, height: '100%', minHeight: 0, overflow: 'auto', p: 2 }}
    >
      <Box>
        <Typography sx={{ fontSize: 18, fontWeight: 700 }}>Журнал</Typography>
        <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', mt: 0.25 }}>
          По {PAGE} записей. Поиск смотрит только уже загруженное.
        </Typography>
      </Box>

      {!started && (
        <Button
          disabled={isLoading}
          onClick={() => void load()}
          variant="contained"
          sx={{ ...staffPrimaryButtonSx, alignSelf: 'flex-start' }}
        >
          {isLoading ? 'Загрузка…' : `Показать последние ${PAGE}`}
        </Button>
      )}

      {error && <Typography sx={{ color: '#ff8a8a', fontSize: 14 }}>{error}</Typography>}

      {started && visible.length === 0 && !isLoading && (
        <Box sx={panelSx}>
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>Записей нет</Typography>
        </Box>
      )}

      {visible.map((entry) => {
        const open = openId === entry.id;
        const who = entry.actorNickname || `#${entry.actorUserId}`;
        const target = entry.targetNickname || (entry.targetUserId ? `#${entry.targetUserId}` : '');
        return (
          <Box key={entry.id} sx={{ ...panelSx, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
                  {auditActionLabel(entry.action)}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 12,
                    color: 'rgba(255,255,255,0.55)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {who}
                  {target ? ` → ${target}` : ''} · {new Date(entry.createdAt).toLocaleString()}
                </Typography>
              </Box>
              <Button
                onClick={() => setOpenId(open ? null : entry.id)}
                sx={{ flexShrink: 0, textTransform: 'none', color: '#cfc5ff' }}
              >
                {open ? 'Скрыть' : 'Подробнее'}
              </Button>
            </Box>
            {open && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, pt: 0.5 }}>
                <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                  Кто: {who} · id {entry.actorUserId}
                  {entry.targetUserId ? ` · кому: ${target} · id ${entry.targetUserId}` : ''}
                </Typography>
                {entry.entityType && (
                  <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                    Объект: {entry.entityType}
                    {entry.entityId ? ` #${entry.entityId}` : ''}
                  </Typography>
                )}
                <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', whiteSpace: 'pre-wrap' }}>
                  {entry.details || 'Дополнительного текста нет'}
                </Typography>
              </Box>
            )}
          </Box>
        );
      })}

      {started && hasMore && (
        <Button
          disabled={isLoading || oldestId == null}
          onClick={() => oldestId != null && void load(oldestId)}
          sx={{ alignSelf: 'flex-start', textTransform: 'none', color: '#cfc5ff' }}
        >
          {isLoading ? 'Загрузка…' : `Ещё ${PAGE}`}
        </Button>
      )}

      {isLoading && started && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
          <CircularProgress size={22} sx={{ color: '#8e7bff' }} />
        </Box>
      )}
    </Box>
  );
};
