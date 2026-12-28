import { Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { usePageMeta } from '../../hooks/usePageMeta';

export const NotFound = () => {
  usePageMeta('Страница не найдена', 'Такой страницы на Strimeno нет.', { noIndex: true });

  return (
    <Box sx={{ textAlign: 'center', padding: '48px 16px', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box component="h1" sx={{ m: 0, fontSize: { xs: 22, md: 28 }, fontWeight: 700 }}>
        Страница не найдена
      </Box>
      <Button
        component={RouterLink}
        to="/"
        variant="contained"
        sx={{ alignSelf: 'center', textTransform: 'none', background: 'var(--gradient-selected)' }}
      >
        На главную
      </Button>
    </Box>
  );
};
