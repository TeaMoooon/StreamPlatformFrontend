import { createContext, ReactNode, useContext } from 'react';
import { Box, Button } from '@mui/material';

export type StaffLayoutMode = 'wide' | 'medium' | 'compact' | 'phone';

type StaffChromeValue = {
  query: string;
  mode: StaffLayoutMode;
  actorUserId: number;
  actorRole: string;
  canSeeOthersTickets: boolean;
  canSeeOthersSafetyCases: boolean;
};

const StaffChromeContext = createContext<StaffChromeValue>({
  query: '',
  mode: 'wide',
  actorUserId: 0,
  actorRole: '',
  canSeeOthersTickets: false,
  canSeeOthersSafetyCases: false,
});

export const StaffChromeProvider = StaffChromeContext.Provider;

export const useStaffChrome = () => useContext(StaffChromeContext);

export const staffFieldSx = {
  '& .MuiOutlinedInput-root': {
    color: '#fff',
    bgcolor: 'rgba(255,255,255,0.04)',
    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
  },
  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.55)' },
  '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.6)' },
};

export const staffPrimaryButtonSx = {
  textTransform: 'none' as const,
  background: 'linear-gradient(135deg, #6d5dfb 0%, #8e7bff 100%)',
  boxShadow: '0 4px 12px rgba(109, 93, 251, 0.35)',
  '&:hover': { background: 'linear-gradient(135deg, #786aff 0%, #a88bff 100%)' },
};

export const staffDangerButtonSx = {
  textTransform: 'none' as const,
  bgcolor: '#c62828',
  '&:hover': { bgcolor: '#e53935' },
};

type StaffSplitProps = {
  toolbar: ReactNode;
  list: ReactNode;
  detail: ReactNode | null;
  detailOpen: boolean;
  onBack: () => void;
};

export const StaffSplit = ({ toolbar, list, detail, detailOpen, onBack }: StaffSplitProps) => {
  const { mode } = useStaffChrome();
  const overlay = mode === 'compact' || mode === 'phone';
  const detailWidth = mode === 'medium' ? 'minmax(320px, 380px)' : 'minmax(360px, 440px)';

  return (
    <Box
      sx={{
        position: 'relative',
        height: '100%',
        minHeight: 0,
        display: 'grid',
        minWidth: 0,
        maxWidth: '100%',
        overflowX: 'hidden',
        gridTemplateColumns: overlay ? 'minmax(0, 1fr)' : `minmax(0, 1fr) ${detailWidth}`,
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 1.5,
            flexWrap: 'wrap',
            px: 2,
            pt: 2,
            pb: 1.25,
          }}
        >
          {toolbar}
        </Box>
        <Box sx={{ overflow: 'auto', px: 1, pb: 2, minHeight: 0 }}>{list}</Box>
      </Box>
      <Box
        sx={{
          minWidth: 0,
          minHeight: 0,
          display: overlay ? (detailOpen && detail ? 'flex' : 'none') : 'flex',
          flexDirection: 'column',
          borderLeft: overlay ? 'none' : '1px solid rgba(255,255,255,0.08)',
          background: 'rgba(8, 8, 18, 0.35)',
          ...(overlay
            ? {
                position: 'absolute',
                inset: 0,
                zIndex: 2,
                background: 'rgba(16, 14, 35, 0.98)',
              }
            : null),
        }}
      >
        {overlay && (
          <Button onClick={onBack} sx={{ alignSelf: 'flex-start', textTransform: 'none', color: '#cfc5ff' }}>
            Назад к списку
          </Button>
        )}
        <Box sx={{ overflow: 'auto', minHeight: 0, flex: 1, display: 'flex', flexDirection: 'column' }}>{detail}</Box>
      </Box>
    </Box>
  );
};

export const staffRowSx = (selected: boolean) => ({
  width: '100%',
  display: 'grid',
  gridTemplateColumns: '3px minmax(0, 1fr) auto',
  gap: 1.5,
  alignItems: 'stretch',
  textAlign: 'left' as const,
  border: 0,
  color: 'inherit',
  borderRadius: '12px',
  padding: '10px 10px 10px 8px',
  background: selected ? 'rgba(142, 123, 255, 0.13)' : 'transparent',
  cursor: 'pointer',
  '&:hover': { background: selected ? 'rgba(142, 123, 255, 0.16)' : 'rgba(255,255,255,0.04)' },
});

export const staffSegmentSx = (on: boolean) => ({
  border: 0,
  background: on ? 'rgba(142, 123, 255, 0.22)' : 'transparent',
  color: on ? '#fff' : 'rgba(255,255,255,0.55)',
  fontSize: 12,
  fontWeight: 500,
  padding: '5px 9px',
  borderRadius: '8px',
  cursor: 'pointer',
});
