import { Box, Button, Typography } from '@mui/material';
import { appLayout } from '../../layout';
import { useAuthModal } from '../../context/AuthModalContext';
import { usePageMeta } from '../../hooks/usePageMeta';

export const GuestAuthGate = appLayout(() => {
  const { openAuth } = useAuthModal();
  usePageMeta('Вход', 'Войдите, чтобы открыть эту страницу.', { noIndex: true });

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        px: 2,
        py: 8,
        textAlign: 'center',
      }}
    >
      <Typography component="h1" sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 700 }}>
        Нужно войти
      </Typography>
      <Typography sx={{ color: 'rgba(255,255,255,0.7)', maxWidth: 420 }}>
        Эта страница доступна после входа. После входа вы вернётесь сюда.
      </Typography>
      <Button
        variant="contained"
        onClick={() => openAuth(0)}
        sx={{ textTransform: 'none', background: 'var(--gradient-selected)' }}
      >
        Войти
      </Button>
    </Box>
  );
});
