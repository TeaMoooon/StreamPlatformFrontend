import { Box, Button } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { StyledTitleH3 } from '../StylesComponents';
import { usePageMeta } from '../../hooks/usePageMeta';

export const ChannelNotFound = () => {
  const navigate = useNavigate();
  usePageMeta('Такого канала нет', 'Канал с таким адресом не найден.', { noIndex: true });

  return (
    <Box sx={{ textAlign: 'center', padding: '32px 16px', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <StyledTitleH3>Такого канала нет</StyledTitleH3>
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Button
          component={RouterLink}
          to="/"
          variant="contained"
          sx={{ textTransform: 'none', background: 'var(--gradient-selected)' }}
        >
          На главную
        </Button>
        <Button
          variant="outlined"
          onClick={() => {
            navigate('/');
            window.setTimeout(() => {
              const input = document.querySelector('input[placeholder="Поиск"]') as HTMLInputElement | null;
              input?.focus();
            }, 50);
          }}
          sx={{ textTransform: 'none', color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
        >
          Найти канал
        </Button>
      </Box>
    </Box>
  );
};
