export const responsiveDialogPaperSx = {
  m: { xs: '12px', sm: 4 },
  width: { xs: 'calc(100% - 24px)', sm: undefined },
  maxWidth: { xs: 'calc(100vw - 24px)', sm: undefined },
  maxHeight: 'calc(100dvh - 24px)',
} as const;

export const responsiveDialogContentSx = {
  overflowY: 'auto',
  WebkitOverflowScrolling: 'touch',
} as const;
