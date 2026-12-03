import { CHAT_EMOTE_SIZE_MESSAGE, ChatEmoteDef, getEmoteSrc } from './chat.constants';

type ChatEmoteProps = {
  id: string;
  name: string;
  size?: number;
  className?: string;
  ext?: ChatEmoteDef['ext'];
  fit?: ChatEmoteDef['fit'];
};

/**
 * Circular static emote. Clip is CSS-only (no fill/border).
 * Twemoji use contain + inset so the glyph isn't cropped; meme PNGs use cover.
 */
export const ChatEmote = ({
  id,
  name,
  size = CHAT_EMOTE_SIZE_MESSAGE,
  className,
  ext = 'svg',
  fit = 'contain',
}: ChatEmoteProps) => {
  const inset = fit === 'contain' ? Math.max(2, Math.round(size * 0.1)) : 0;
  const inner = size - inset * 2;

  return (
    <span
      className={className}
      title={`:${name}:`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        verticalAlign: 'middle',
        margin: '0 1px',
        background: 'transparent',
        border: 'none',
        boxSizing: 'border-box',
      }}
    >
      <img
        src={getEmoteSrc(id, ext)}
        alt={`:${name}:`}
        draggable={false}
        width={inner}
        height={inner}
        style={{
          display: 'block',
          width: inner,
          height: inner,
          objectFit: fit,
        }}
      />
    </span>
  );
};
