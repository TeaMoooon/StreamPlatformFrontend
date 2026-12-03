import { Box, IconButton, Popover, Tooltip } from '@mui/material';
import EmojiEmotionsOutlinedIcon from '@mui/icons-material/EmojiEmotionsOutlined';
import { useEffect, useState } from 'react';
import { CHAT_EMOTES, CHAT_EMOTE_SIZE_PICKER, ChatEmoteDef } from './chat.constants';
import { ChatEmote } from './ChatEmote';
import { getChatPopoverContainer } from './chat.utils';

type ChatEmojiPickerProps = {
  disabled?: boolean;
  onSelect: (emote: ChatEmoteDef) => void;
};

const COLS = 8;
/** Cell must fit the circle; keep gap tiny — clipping was from overflow/scrollbar, not spacing. */
const CELL = CHAT_EMOTE_SIZE_PICKER + 6;
const GRID_GAP = 2;
const PAPER_PAD = 8;
const SCROLLBAR_GUTTER = 8;
const PAPER_WIDTH = COLS * CELL + (COLS - 1) * GRID_GAP + PAPER_PAD * 2 + SCROLLBAR_GUTTER;

const pickerScrollbarSx = {
  scrollbarWidth: 'thin' as const,
  scrollbarGutter: 'stable' as const,
  scrollbarColor: 'rgba(142, 123, 255, 0.42) transparent',
  '&::-webkit-scrollbar': {
    width: 6,
  },
  '&::-webkit-scrollbar-thumb': {
    background: 'rgba(142,123,255,0.45)',
    borderRadius: 999,
  },
};

export const ChatEmojiPicker = ({ disabled, onSelect }: ChatEmojiPickerProps) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  const handleToggle = (e: React.MouseEvent<HTMLElement>) => {
    setAnchorEl((prev) => (prev ? null : e.currentTarget));
  };

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (anchorEl?.contains(target)) return;
      if (target.closest('[data-chat-emote-picker="true"]')) return;
      setAnchorEl(null);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [open, anchorEl]);

  return (
    <>
      <Tooltip title="Эмоуты">
        <IconButton
          disabled={disabled}
          size="small"
          onClick={handleToggle}
          sx={{
            color: open ? '#8e7bff' : 'rgba(255,255,255,0.6)',
            flexShrink: 0,
            alignSelf: 'center',
            '&:hover': { color: '#fff' },
          }}
          aria-label="Выбрать эмоут"
          aria-expanded={open}
        >
          <EmojiEmotionsOutlinedIcon sx={{ fontSize: 22 }} />
        </IconButton>
      </Tooltip>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        container={getChatPopoverContainer}
        disableScrollLock
        disableRestoreFocus
        disableAutoFocus
        disableEnforceFocus
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          root: {
            sx: {
              zIndex: 10000,
              pointerEvents: 'none',
            },
          },
          paper: {
            sx: {
              pointerEvents: 'auto',
              bgcolor: 'rgba(18,16,32,0.98)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 2,
              p: `${PAPER_PAD}px`,
              width: `min(${PAPER_WIDTH}px, calc(100vw - 24px))`,
              maxWidth: 'none',
              // Don't clip the last column; only the inner grid scrolls vertically.
              overflow: 'visible',
            },
          },
        }}
      >
        <Box
          data-chat-emote-picker="true"
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`,
            justifyContent: 'start',
            columnGap: `${GRID_GAP}px`,
            rowGap: `${GRID_GAP}px`,
            maxHeight: 'min(220px, calc(100dvh - 140px))',
            overflowY: 'auto',
            overflowX: 'visible',
            ...pickerScrollbarSx,
          }}
        >
          {CHAT_EMOTES.map((emote) => (
            <Box
              key={emote.id}
              component="button"
              type="button"
              title={`:${emote.name}:`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onSelect(emote)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: CELL,
                height: CELL,
                p: 0,
                m: 0,
                border: 'none',
                borderRadius: 1,
                bgcolor: 'transparent',
                cursor: 'pointer',
                overflow: 'visible',
                flexShrink: 0,
                '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
              }}
            >
              <ChatEmote
                id={emote.id}
                name={emote.name}
                size={CHAT_EMOTE_SIZE_PICKER}
                ext={emote.ext}
                fit={emote.fit}
              />
            </Box>
          ))}
        </Box>
      </Popover>
    </>
  );
};
