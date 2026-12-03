import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { Box } from '@mui/material';
import { CHAT_EMOTE_SIZE_INPUT, ChatEmoteDef } from './chat.constants';
import {
  createEmoteImageElement,
  EMOTE_IMG_ATTR,
  fillEmoteEditor,
  filterEmoteOnlyText,
  serializeEmoteEditor,
} from './chat.emoteUtils';

export type ChatEmoteInputHandle = {
  focus: () => void;
  insertEmote: (emote: ChatEmoteDef) => void;
  getSerialized: () => string;
};

type ChatEmoteInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  emoteOnly?: boolean;
  placeholder?: string;
  maxLength: number;
  onExpandedChange?: (expanded: boolean) => void;
};

const ZWSP = '\u200B';

const closestEmoteChip = (node: Node | null, root: HTMLElement): HTMLElement | null => {
  let current: Node | null = node;
  while (current && current !== root) {
    if (current instanceof HTMLElement && current.hasAttribute(EMOTE_IMG_ATTR)) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
};

const placeCaretAtEnd = (el: HTMLElement) => {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
};

/** Ensure a ZWSP text node exists next to a chip so the caret can sit between stickers. */
const ensureZwspBeside = (chip: HTMLElement, side: 'before' | 'after'): Text => {
  const parent = chip.parentNode;
  if (!parent) return document.createTextNode(ZWSP);

  const sibling = side === 'after' ? chip.nextSibling : chip.previousSibling;
  if (sibling?.nodeType === Node.TEXT_NODE) {
    const text = sibling as Text;
    if (!text.data.includes(ZWSP)) {
      text.data = side === 'after' ? `${ZWSP}${text.data}` : `${text.data}${ZWSP}`;
    }
    return text;
  }

  const zw = document.createTextNode(ZWSP);
  if (side === 'after') {
    parent.insertBefore(zw, chip.nextSibling);
  } else {
    parent.insertBefore(zw, chip);
  }
  return zw;
};

const placeCaretBesideChip = (chip: HTMLElement, side: 'before' | 'after') => {
  const selection = window.getSelection();
  if (!selection) return;
  const zw = ensureZwspBeside(chip, side);
  const range = document.createRange();
  if (side === 'after') {
    range.setStart(zw, Math.min(1, zw.data.length));
  } else {
    range.setStart(zw, Math.max(0, zw.data.length - 1));
  }
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
};

/**
 * Never leave the caret (or insert point) inside an emote chip —
 * that nests new stickers inside the circle (overflow:hidden → "spinning" look).
 */
const normalizeCaretOutsideChip = (root: HTMLElement, preferAfter = true) => {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    placeCaretAtEnd(root);
    return;
  }

  const anchor = selection.anchorNode;
  if (!root.contains(anchor)) {
    placeCaretAtEnd(root);
    return;
  }

  const chip = closestEmoteChip(anchor, root);
  if (!chip) return;

  placeCaretBesideChip(chip, preferAfter ? 'after' : 'before');
};

const insertNodeAtCaret = (root: HTMLElement, node: Node) => {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || !root.contains(selection.anchorNode)) {
    root.appendChild(node);
    if (node instanceof HTMLElement) placeCaretBesideChip(node, 'after');
    else placeCaretAtEnd(root);
    return;
  }

  // If caret is inside a chip, escape first (default: after).
  normalizeCaretOutsideChip(root, true);

  const range = selection.getRangeAt(0);
  // Re-check after normalize.
  const chip = closestEmoteChip(range.startContainer, root);
  if (chip) {
    chip.parentNode?.insertBefore(node, chip.nextSibling);
  } else {
    range.deleteContents();
    range.insertNode(node);
  }

  if (node instanceof HTMLElement && node.hasAttribute(EMOTE_IMG_ATTR)) {
    placeCaretBesideChip(node, 'after');
  } else {
    const after = document.createRange();
    after.setStartAfter(node);
    after.collapse(true);
    selection.removeAllRanges();
    selection.addRange(after);
  }
};

/** If stickers got nested (legacy bad inserts), lift them to siblings. */
const flattenNestedEmotes = (root: HTMLElement) => {
  const chips = Array.from(root.querySelectorAll<HTMLElement>(`[${EMOTE_IMG_ATTR}]`));
  for (const chip of chips) {
    const parentChip = closestEmoteChip(chip.parentNode, root);
    if (!parentChip) continue;
    parentChip.parentNode?.insertBefore(chip, parentChip.nextSibling);
  }
};

export const ChatEmoteInput = forwardRef<ChatEmoteInputHandle, ChatEmoteInputProps>(
  ({ value, onChange, onSubmit, disabled, emoteOnly, placeholder, maxLength, onExpandedChange }, ref) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const lastValueRef = useRef(value);
    const skipSyncRef = useRef(false);
    const expandedRef = useRef(false);
    const savedCaretRef = useRef<Range | null>(null);
    /** Prefer after/before when restoring out of a chip. */
    const savedChipSideRef = useRef<'before' | 'after'>('after');

    const rememberCaret = useCallback(() => {
      const el = editorRef.current;
      const selection = window.getSelection();
      if (!el || !selection || selection.rangeCount === 0) return;
      if (!el.contains(selection.anchorNode)) return;

      const chip = closestEmoteChip(selection.anchorNode, el);
      if (chip) {
        // Don't persist a caret *inside* a chip — bookmark beside it.
        savedChipSideRef.current = 'after';
        try {
          const range = document.createRange();
          const zw = ensureZwspBeside(chip, 'after');
          range.setStart(zw, Math.min(1, zw.data.length));
          range.collapse(true);
          savedCaretRef.current = range.cloneRange();
        } catch {
          savedCaretRef.current = null;
        }
        return;
      }

      try {
        savedCaretRef.current = selection.getRangeAt(0).cloneRange();
      } catch {
        // ignore
      }
    }, []);

    const restoreCaret = useCallback(() => {
      const el = editorRef.current;
      const selection = window.getSelection();
      if (!el || !selection) return;

      const saved = savedCaretRef.current;
      if (saved) {
        try {
          if (el.contains(saved.startContainer) && el.contains(saved.endContainer)) {
            const chip = closestEmoteChip(saved.startContainer, el);
            if (chip) {
              placeCaretBesideChip(chip, savedChipSideRef.current);
              return;
            }
            selection.removeAllRanges();
            selection.addRange(saved);
            normalizeCaretOutsideChip(el, true);
            return;
          }
        } catch {
          // fall through
        }
      }
      placeCaretAtEnd(el);
    }, []);

    const reportExpanded = useCallback(() => {
      const el = editorRef.current;
      if (!el || !onExpandedChange) return;
      const next = el.scrollHeight > 54;
      if (next === expandedRef.current) return;
      expandedRef.current = next;
      onExpandedChange(next);
    }, [onExpandedChange]);

    const emitChange = useCallback(() => {
      const el = editorRef.current;
      if (!el) return;
      flattenNestedEmotes(el);
      let next = serializeEmoteEditor(el);
      if (emoteOnly) {
        const filtered = filterEmoteOnlyText(next);
        if (filtered !== next) {
          fillEmoteEditor(el, filtered);
          placeCaretAtEnd(el);
          next = filtered;
        }
      }
      if (next.length > maxLength) {
        fillEmoteEditor(el, next.slice(0, maxLength));
        placeCaretAtEnd(el);
        next = serializeEmoteEditor(el);
      }
      lastValueRef.current = next;
      skipSyncRef.current = true;
      onChange(next);
      rememberCaret();
      reportExpanded();
    }, [emoteOnly, maxLength, onChange, rememberCaret, reportExpanded]);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => {
          editorRef.current?.focus();
          restoreCaret();
        },
        getSerialized: () => (editorRef.current ? serializeEmoteEditor(editorRef.current) : ''),
        insertEmote: (emote: ChatEmoteDef) => {
          const el = editorRef.current;
          if (!el || disabled) return;
          const tokenLen = `:${emote.name}:`.length;
          const current = serializeEmoteEditor(el);
          if (current.length + tokenLen > maxLength) return;

          el.focus();
          restoreCaret();
          normalizeCaretOutsideChip(el, true);
          insertNodeAtCaret(el, createEmoteImageElement(emote, CHAT_EMOTE_SIZE_INPUT));
          emitChange();
        },
      }),
      [disabled, emitChange, maxLength, restoreCaret]
    );

    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
      if (skipSyncRef.current && value === lastValueRef.current) {
        skipSyncRef.current = false;
        reportExpanded();
        return;
      }
      if (value === lastValueRef.current && el.childNodes.length > 0) {
        reportExpanded();
        return;
      }
      fillEmoteEditor(el, value);
      lastValueRef.current = value;
      skipSyncRef.current = false;
      savedCaretRef.current = null;
      reportExpanded();
    }, [value, reportExpanded]);

    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
      const observer = new ResizeObserver(() => reportExpanded());
      observer.observe(el);
      return () => observer.disconnect();
    }, [reportExpanded]);

    useEffect(() => {
      const onSelectionChange = () => rememberCaret();
      document.addEventListener('selectionchange', onSelectionChange);
      return () => document.removeEventListener('selectionchange', onSelectionChange);
    }, [rememberCaret]);

    const handleEditorMouseDown = (e: React.MouseEvent) => {
      const el = editorRef.current;
      if (!el || disabled) return;
      const target = e.target as HTMLElement | null;
      const chip = target?.closest?.(`[${EMOTE_IMG_ATTR}]`) as HTMLElement | null;
      if (!chip || !el.contains(chip)) return;

      // Don't let the browser park the caret inside the chip / img.
      e.preventDefault();
      el.focus();
      const rect = chip.getBoundingClientRect();
      const side: 'before' | 'after' = e.clientX > rect.left + rect.width / 2 ? 'after' : 'before';
      savedChipSideRef.current = side;
      placeCaretBesideChip(chip, side);
      rememberCaret();
    };

    const showPlaceholder = !value;

    return (
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          minHeight: 36,
        }}
      >
        {showPlaceholder && (
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              padding: '0 12px',
              fontSize: 15,
              lineHeight: 1.45,
              color: 'rgba(255,255,255,0.35)',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {placeholder}
          </Box>
        )}
        <Box
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-placeholder={placeholder}
          aria-disabled={disabled}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={rememberCaret}
          onKeyUp={rememberCaret}
          onMouseUp={rememberCaret}
          onMouseDown={handleEditorMouseDown}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData('text/plain');
            if (!pasted) return;
            const text = emoteOnly ? filterEmoteOnlyText(pasted) : pasted;
            if (!text) return;
            document.execCommand('insertText', false, text);
            emitChange();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSubmit();
              return;
            }
            if (!emoteOnly || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key.length === 1) {
              if (/^[\p{L}\p{N}\p{P}\p{S}]$/u.test(e.key) && !/\p{Extended_Pictographic}/u.test(e.key)) {
                e.preventDefault();
              }
            }
          }}
          sx={{
            color: '#fff',
            caretColor: '#fff',
            width: '100%',
            boxSizing: 'border-box',
            padding: '7px 12px',
            fontSize: 15,
            lineHeight: 1.45,
            minHeight: 36,
            maxHeight: 68,
            overflowY: 'auto',
            outline: 'none',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            opacity: disabled ? 0.5 : 1,
            cursor: disabled ? 'not-allowed' : 'text',
            '& [data-emote-name]': {
              display: 'inline-flex',
              verticalAlign: 'middle',
              userSelect: 'none',
            },
            '& [data-emote-name] img': {
              display: 'block',
              objectFit: 'cover',
              pointerEvents: 'none',
            },
          }}
        />
      </Box>
    );
  }
);

ChatEmoteInput.displayName = 'ChatEmoteInput';
