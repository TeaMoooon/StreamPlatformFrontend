import {
  CHAT_EMOTE_BY_NAME,
  CHAT_EMOTE_SIZE_INPUT,
  CHAT_EMOTE_TOKEN_RE,
  ChatEmoteDef,
  getEmoteSrc,
  toEmoteToken,
} from './chat.constants';

export const EMOTE_IMG_ATTR = 'data-emote-name';

export const getEmoteByName = (name: string): ChatEmoteDef | undefined => CHAT_EMOTE_BY_NAME.get(name.toLowerCase());

/** Circular chip for contenteditable input (span > img). */
export const createEmoteImageElement = (emote: ChatEmoteDef, size = CHAT_EMOTE_SIZE_INPUT): HTMLElement => {
  const fit = emote.fit ?? 'contain';
  const inset = fit === 'contain' ? Math.max(2, Math.round(size * 0.1)) : 0;
  const inner = size - inset * 2;

  const wrap = document.createElement('span');
  wrap.setAttribute(EMOTE_IMG_ATTR, emote.name);
  wrap.title = toEmoteToken(emote.name);
  wrap.contentEditable = 'false';
  wrap.style.cssText = [
    'display:inline-flex',
    'align-items:center',
    'justify-content:center',
    `width:${size}px`,
    `height:${size}px`,
    'border-radius:50%',
    'overflow:hidden',
    'vertical-align:middle',
    'margin:0 1px',
    'flex-shrink:0',
    'box-sizing:border-box',
  ].join(';');

  const img = document.createElement('img');
  img.src = getEmoteSrc(emote.id, emote.ext);
  img.alt = toEmoteToken(emote.name);
  img.draggable = false;
  img.width = inner;
  img.height = inner;
  // Clicks hit the wrap so we can place caret before/after — never inside the chip.
  img.style.cssText = `display:block;width:${inner}px;height:${inner}px;object-fit:${fit};pointer-events:none;`;
  wrap.appendChild(img);
  return wrap;
};

export const serializeEmoteEditor = (root: HTMLElement): string => {
  let result = '';

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      // Strip caret helpers inserted after emote chips.
      result += (node.textContent ?? '').replace(/\u200B/g, '');
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;

    if (el.hasAttribute(EMOTE_IMG_ATTR)) {
      const name = el.getAttribute(EMOTE_IMG_ATTR);
      if (name && getEmoteByName(name)) {
        result += toEmoteToken(name);
        return;
      }
    }

    if (el.tagName === 'IMG') {
      const name = el.getAttribute(EMOTE_IMG_ATTR);
      if (name && getEmoteByName(name)) {
        result += toEmoteToken(name);
        return;
      }
    }

    if (el.tagName === 'BR') {
      result += '\n';
      return;
    }

    el.childNodes.forEach(walk);
  };

  walk(root);
  return result;
};

/** Build editor HTML from serialized chat text (`:name:` + unicode + plain). */
export const fillEmoteEditor = (root: HTMLElement, value: string) => {
  root.innerHTML = '';
  if (!value) return;

  const re = new RegExp(CHAT_EMOTE_TOKEN_RE.source, 'gi');
  let last = 0;
  let match: RegExpExecArray | null = re.exec(value);

  while (match) {
    if (match.index > last) {
      root.appendChild(document.createTextNode(value.slice(last, match.index)));
    }

    const emote = getEmoteByName(match[1]);
    if (emote) {
      root.appendChild(createEmoteImageElement(emote));
    } else {
      root.appendChild(document.createTextNode(match[0]));
    }

    last = match.index + match[0].length;
    match = re.exec(value);
  }

  if (last < value.length) {
    root.appendChild(document.createTextNode(value.slice(last)));
  }
};

const isEmojiGrapheme = (grapheme: string) => {
  if (!grapheme.trim()) return false;
  for (let index = 0; index < grapheme.length; ) {
    const codePoint = grapheme.codePointAt(index) ?? 0;
    if (codePoint === 0xfe0f || codePoint === 0x200d) {
      index += codePoint > 0xffff ? 2 : 1;
      continue;
    }
    const isEmoji =
      (codePoint >= 0x1f1e6 && codePoint <= 0x1f1ff) ||
      (codePoint >= 0x1f300 && codePoint <= 0x1faff) ||
      (codePoint >= 0x2600 && codePoint <= 0x26ff) ||
      (codePoint >= 0x2700 && codePoint <= 0x27bf) ||
      (codePoint >= 0x2300 && codePoint <= 0x23ff) ||
      (codePoint >= 0x2b00 && codePoint <= 0x2bff) ||
      [0x2764, 0x2763, 0x2705, 0x274c, 0x2728, 0x2b50].includes(codePoint);
    if (!isEmoji) return false;
    index += codePoint > 0xffff ? 2 : 1;
  }
  return true;
};

/** Keep only unicode emoji graphemes + known :name: tokens (for emote_only mode). */
export const filterEmoteOnlyText = (text: string): string => {
  let result = '';
  let i = 0;
  const re = new RegExp(CHAT_EMOTE_TOKEN_RE.source, 'gi');

  while (i < text.length) {
    if (/\s/.test(text[i])) {
      result += text[i];
      i += 1;
      continue;
    }

    re.lastIndex = i;
    const match = re.exec(text);
    if (match && match.index === i) {
      if (getEmoteByName(match[1])) {
        result += match[0];
      }
      i += match[0].length;
      continue;
    }

    const segmenter =
      typeof Intl !== 'undefined' && 'Segmenter' in Intl
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        : null;
    const grapheme = segmenter
      ? (Array.from(segmenter.segment(text.slice(i)), (p) => p.segment)[0] ?? text[i])
      : text[i];

    if (isEmojiGrapheme(grapheme)) {
      result += grapheme;
    }
    i += grapheme.length;
  }

  return result;
};

export const isEmoteOnlyContent = (text: string) => {
  const trimmed = text.trim();
  if (!trimmed) return false;

  let i = 0;
  let hasContent = false;
  const re = new RegExp(CHAT_EMOTE_TOKEN_RE.source, 'gi');

  while (i < trimmed.length) {
    if (/\s/.test(trimmed[i])) {
      i += 1;
      continue;
    }

    re.lastIndex = i;
    const match = re.exec(trimmed);
    if (match && match.index === i && getEmoteByName(match[1])) {
      hasContent = true;
      i += match[0].length;
      continue;
    }

    const segmenter =
      typeof Intl !== 'undefined' && 'Segmenter' in Intl
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        : null;
    const grapheme = segmenter
      ? (Array.from(segmenter.segment(trimmed.slice(i)), (p) => p.segment)[0] ?? trimmed[i])
      : trimmed[i];

    if (!isEmojiGrapheme(grapheme)) return false;
    hasContent = true;
    i += grapheme.length;
  }

  return hasContent;
};
