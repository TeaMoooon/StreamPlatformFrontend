import { useEffect, useState } from 'react';
import { Box, Chip, MenuItem, TextField } from '@mui/material';
import { StaffColleague, fetchStaffColleagues } from '../../api/staffApi';
import { STAFF_ASSIGNEE_FILTERS, StaffAssigneeFilter } from './staff.constants';
import { staffFieldSx, staffSegmentSx } from './staffChrome';

export type StaffQueueFilterValue = {
  status: string;
  assignee: StaffAssigneeFilter;
  from: string;
  to: string;
  assigneeUserId: string;
  user: string;
};

type StatusOption = { value: string; label: string };

type Props = {
  statuses: StatusOption[];
  value: StaffQueueFilterValue;
  onChange: (next: StaffQueueFilterValue) => void;
  canSeeOthers: boolean;
  queue: 'tickets' | 'reports' | 'appeals';
  statusVariant?: 'chips' | 'segments';
};

export const emptyStaffQueueFilters = (status = 'open'): StaffQueueFilterValue => ({
  status,
  assignee: 'all',
  from: '',
  to: '',
  assigneeUserId: '',
  user: '',
});

export const staffQueueDayStart = (day: string) => (day ? new Date(`${day}T00:00:00`).toISOString() : undefined);
export const staffQueueDayEnd = (day: string) => (day ? new Date(`${day}T23:59:59.999`).toISOString() : undefined);

export const StaffQueueFilters = ({
  statuses,
  value,
  onChange,
  canSeeOthers,
  queue,
  statusVariant = 'chips',
}: Props) => {
  const [colleagues, setColleagues] = useState<StaffColleague[]>([]);

  useEffect(() => {
    if (!canSeeOthers) {
      setColleagues([]);
      return;
    }
    let cancelled = false;
    void fetchStaffColleagues(queue).then((result) => {
      if (!cancelled && result.success) setColleagues(result.colleagues);
    });
    return () => {
      cancelled = true;
    };
  }, [canSeeOthers, queue]);

  const set = (patch: Partial<StaffQueueFilterValue>) => onChange({ ...value, ...patch });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, width: '100%', minWidth: 0 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        {statusVariant === 'chips' ? (
          statuses.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              onClick={() => set({ status: item.value })}
              size="small"
              sx={{
                bgcolor: value.status === item.value ? 'rgba(142,123,255,0.25)' : 'rgba(255,255,255,0.06)',
                color: '#fff',
                border:
                  value.status === item.value ? '1px solid rgba(142,123,255,0.45)' : '1px solid rgba(255,255,255,0.12)',
              }}
            />
          ))
        ) : (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              p: '3px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            {statuses.map((item) => (
              <Box
                key={item.value}
                component="button"
                onClick={() => set({ status: item.value })}
                sx={staffSegmentSx(value.status === item.value)}
              >
                {item.label}
              </Box>
            ))}
          </Box>
        )}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            p: '3px',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(255,255,255,0.03)',
          }}
        >
          {STAFF_ASSIGNEE_FILTERS.map((item) => (
            <Box
              key={item.value}
              component="button"
              onClick={() => set({ assignee: item.value })}
              sx={staffSegmentSx(value.assignee === item.value)}
            >
              {item.label}
            </Box>
          ))}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <TextField
          type="date"
          size="small"
          label="С даты"
          value={value.from}
          onChange={(event) => set({ from: event.target.value })}
          InputLabelProps={{ shrink: true }}
          sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
        />
        <TextField
          type="date"
          size="small"
          label="По дату"
          value={value.to}
          onChange={(event) => set({ to: event.target.value })}
          InputLabelProps={{ shrink: true }}
          sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
        />
        {canSeeOthers && (
          <>
            <TextField
              select
              size="small"
              label="Сотрудник"
              value={value.assigneeUserId}
              onChange={(event) => set({ assigneeUserId: event.target.value })}
              sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
            >
              <MenuItem value="">Все сотрудники</MenuItem>
              {colleagues.map((person) => (
                <MenuItem key={person.id} value={String(person.id)}>
                  {person.nickname}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              label="Пользователь"
              value={value.user}
              onChange={(event) => set({ user: event.target.value.slice(0, 64) })}
              placeholder="Ник или id"
              sx={{ ...staffFieldSx, minWidth: 0, flex: '1 1 140px', width: '100%' }}
            />
          </>
        )}
      </Box>
    </Box>
  );
};
