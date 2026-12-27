import { styled, Tab, Tabs } from '@mui/material';

// Tabs
export const StyledTabs = styled(Tabs)(() => ({
  display: 'flex',
  justifyContent: 'center',
  width: '100%',
  margin: 0,
  padding: '4px',
  borderBottom: 'none',
  borderRadius: '12px',
  background: 'var(--background-tabs)',
  minHeight: 40,
  scrollbarWidth: 'thin',
  '& .MuiTabs-list': {
    overflowX: 'auto',
    whiteSpace: 'nowrap',
  },
  '& ::-webkit-scrollbar': {
    height: '5px',
    background: 'var(--background-scrollb)',
    borderRadius: '5px',
  },
  '&.MuiTabs-root': {
    width: '100%',
  },
  '& .MuiTabs-indicator': {
    display: 'none',
  },
  '& .MuiTabs-flexContainer': {
    gap: '6px',
    width: '100%',
  },
  '& .MuiTabs-scroller': {
    width: '100%',
  },
}));

export const StyledTab = styled(Tab)(() => ({
  textTransform: 'none',
  fontSize: '0.95rem',
  fontWeight: 500,
  color: 'var(--color-link)',
  minHeight: 36,
  minWidth: 0,
  flex: 1,
  borderRadius: '10px',
  transition: 'all 0.25s ease',
  background: 'transparent',
  '&:hover': {
    background: 'var(--background-tab)',
    color: 'var(--white)',
  },

  '&.Mui-selected': {
    color: 'var(--white)',
    background: 'var(--gradient-selected)',
    boxShadow: 'var(--boxShadowButton)',
  },
}));
