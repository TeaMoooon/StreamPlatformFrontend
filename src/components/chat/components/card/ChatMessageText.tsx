import { CHAT_EMOTE_SIZE_MESSAGE } from '../../chat.constants';
import { parseMessageParts } from '../../chat.utils';
import { ChatEmote } from '../../ChatEmote';
import { StyledChatCardMessage, StyledChatMention } from '../../StyledChat';

export const ChatMessageText = ({ text, currentUserNickname }: { text: string; currentUserNickname?: string }) => {
  const parts = parseMessageParts(text);
  const normalizedNickname = currentUserNickname?.toLowerCase();

  return (
    <StyledChatCardMessage>
      {parts.map((part, index) => {
        if (part.type === 'text') {
          return <span key={`${index}-text`}>{part.value}</span>;
        }

        if (part.type === 'emote') {
          return (
            <ChatEmote
              key={`${index}-emote-${part.name}`}
              id={part.id}
              name={part.name}
              size={CHAT_EMOTE_SIZE_MESSAGE}
              ext={part.ext}
              fit={part.fit}
            />
          );
        }

        const isSelf = Boolean(normalizedNickname && part.value.toLowerCase() === normalizedNickname);

        return (
          <StyledChatMention key={`${index}-mention`} isSelf={isSelf}>
            @{part.value}
          </StyledChatMention>
        );
      })}
    </StyledChatCardMessage>
  );
};
