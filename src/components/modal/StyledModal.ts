import { Box, styled } from '@mui/material';

export const StyleModalContent = styled(Box)(() => ({
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 'min(420px, calc(100vw - 16px))',
  maxWidth: 'calc(100vw - 16px)',
  maxHeight: 'calc(100dvh - 24px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))',
  background: 'linear-gradient(165deg, rgba(28, 24, 48, 0.98) 0%, rgba(18, 16, 32, 0.98) 100%)',
  border: '1px solid rgba(142, 123, 255, 0.28)',
  borderRadius: 14,
  padding: '16px 16px 14px',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  boxShadow: '0 16px 48px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(109, 93, 251, 0.08)',
  outline: 'none',
  overflow: 'hidden',
  boxSizing: 'border-box',
  '@media (max-width: 768px)': {
    padding: '14px 12px 12px',
    gap: 10,
    borderRadius: 12,
  },
}));

export const StyleModalHeader = styled(Box)(() => ({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 8,
  flexShrink: 0,
}));

export const StyleModalBody = styled(Box)(() => ({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  minHeight: 0,
  flex: '1 1 auto',
  overflowX: 'hidden',
  overflowY: 'auto',
  WebkitOverflowScrolling: 'touch',
  paddingRight: 2,
}));
