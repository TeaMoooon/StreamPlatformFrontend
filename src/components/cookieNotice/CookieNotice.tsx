import { useState } from 'react';
import { Box, Button } from '@mui/material';
import { dismissCookieNotice, isCookieNoticeDismissed } from './cookieNoticeStorage';

const motionOff = {
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
};

export const CookieNotice = () => {
  const [visible, setVisible] = useState(() => !isCookieNoticeDismissed());

  if (!visible) return null;

  const dismiss = () => {
    dismissCookieNotice();
    setVisible(false);
  };

  return (
    <Box
      component="aside"
      aria-label="Уведомление о cookie"
      sx={{
        position: 'fixed',
        left: '50%',
        bottom: { xs: '16px', sm: '24px' },
        transform: 'translateX(-50%)',
        width: { xs: 'calc(100% - 32px)', sm: 'max-content' },
        maxWidth: { xs: 'calc(100% - 32px)', sm: 'calc(100vw - 48px)' },
        zIndex: 1200,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        justifyContent: 'space-between',
        gap: 2,
        px: { xs: 1.75, sm: 2.5 },
        py: 1.75,
        borderRadius: '18px',
        background: 'rgba(24, 21, 42, 0.78)',
        border: '1px solid rgba(139, 118, 255, 0.25)',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
        backdropFilter: 'blur(14px)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
        <Box
          aria-hidden
          sx={{
            width: 40,
            height: 40,
            flexShrink: 0,
            borderRadius: '12px',
            background: 'rgba(124, 102, 255, 0.18)',
            border: '1px solid rgba(124, 102, 255, 0.35)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: '3px',
            pb: '11px',
            boxSizing: 'border-box',
          }}
        >
          {[0, 0.2, 0.4].map((delay) => (
            <Box
              key={delay}
              sx={{
                width: 3,
                height: 10,
                borderRadius: '2px',
                background: '#9c88ff',
                animation: 'cookieEq 0.9s ease-in-out infinite alternate',
                animationDelay: `${delay}s`,
                '@keyframes cookieEq': {
                  from: { height: 5 },
                  to: { height: 16 },
                },
                ...motionOff,
              }}
            />
          ))}
        </Box>
        <Box
          sx={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            gap: '3px',
            minWidth: 0,
          }}
        >
          <Box
            component="p"
            sx={{
              m: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              flexWrap: 'nowrap',
              gap: 1,
              width: '100%',
              fontWeight: 700,
              fontSize: 15,
              lineHeight: 1.3,
              color: '#fff',
            }}
          >
            <Box component="span">Cookie в кадре</Box>
            <Box
              component="span"
              aria-hidden
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                alignItems: 'center',
                flexShrink: 0,
                gap: '5px',
                background: 'rgba(255, 71, 87, 0.16)',
                border: '1px solid rgba(255, 71, 87, 0.4)',
                color: '#ff6b81',
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.5px',
                px: '7px',
                py: '2px',
                borderRadius: '6px',
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#ff4757',
                  animation: 'cookieRec 1.5s infinite',
                  '@keyframes cookieRec': {
                    '0%, 100%': { opacity: 1, transform: 'scale(1)' },
                    '50%': { opacity: 0.4, transform: 'scale(0.8)' },
                  },
                  ...motionOff,
                }}
              />
              <Box component="span">REC</Box>
            </Box>
          </Box>
          <Box component="p" sx={{ m: 0, fontSize: 13, lineHeight: 1.4, color: '#9692b5' }}>
            Продолжая пользоваться сайтом, вы соглашаетесь с{' '}
            <Box
              component="a"
              href="/privacy-policy"
              sx={{
                color: '#c4baff',
                textDecoration: 'underline',
                '&:hover': { color: '#fff' },
              }}
            >
              политикой конфиденциальности
            </Box>
          </Box>
        </Box>
      </Box>
      <Button
        type="button"
        onClick={dismiss}
        sx={{
          flexShrink: 0,
          minWidth: 0,
          width: { xs: '100%', sm: 'auto' },
          px: '22px',
          py: '10px',
          color: '#fff',
          fontWeight: 600,
          fontSize: 14,
          lineHeight: 1.4,
          textTransform: 'none',
          borderRadius: '11px',
          background: '#7c66ff',
          boxShadow: '0 0 16px rgba(124, 102, 255, 0.4)',
          transition: 'all 0.2s ease',
          '&:hover': {
            background: '#8f7bff',
            transform: 'translateY(-1px)',
            boxShadow: '0 0 22px rgba(124, 102, 255, 0.65)',
          },
        }}
      >
        Принять
      </Button>
    </Box>
  );
};
