import type { Lang } from '../context/SettingsContext';
import { ApiError, apiBaseUrl } from './api';
import { authorizedRequest } from './account';

/** Keep in step with the backend's default AI_MAX_MESSAGE_CHARS. */
export const MAX_CHAT_MESSAGE_LENGTH = 1000;
/** Keep in step with the backend's default AI_MAX_HISTORY_MESSAGES. */
export const MAX_HISTORY_MESSAGES = 12;

export { apiBaseUrl };

export type ChatTurn = {
  role: 'user' | 'assistant';
  content: string;
};

export type ChatReply = {
  reply: string;
  conversation_id: string;
  language: Lang;
  provider: string;
  model: string;
  created_at: string;
  safety_notice: string | null;
  usage: {
    prompt_tokens: number | null;
    completion_tokens: number | null;
  } | null;
  persisted: boolean;
};

export type SavedConversation = { id: string; title: string | null; language: Lang; last_message_at: string | null };
export type SavedMessage = { id: string; conversation_id: string; role: 'user' | 'assistant'; content: string; created_at: string };

export const listSavedConversations = () => authorizedRequest<SavedConversation[]>('/conversations');
export const listSavedMessages = (id: string) => authorizedRequest<SavedMessage[]>(`/conversations/${id}/messages`);
export const deleteSavedConversation = (id: string) => authorizedRequest<void>(`/conversations/${id}`, { method: 'DELETE' });

export class ChatError extends ApiError {
  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message, { code: options.code ?? 'chat_error', status: options.status });
    this.name = 'ChatError';
  }
}

type SendChatOptions = {
  message: string;
  language: Lang;
  conversationId?: string | null;
  history?: ChatTurn[];
};

/**
 * Ask the backend AI Companion. Throws `ChatError` with a code the screen maps
 * to a friendly message; it never invents a reply.
 */
export async function sendChatMessage({
  message,
  language,
  conversationId,
  history = [],
}: SendChatOptions): Promise<ChatReply> {
  try {
    return await authorizedRequest<ChatReply>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        language,
        ...(conversationId ? { conversation_id: conversationId } : {}),
        history: history.slice(-MAX_HISTORY_MESSAGES),
      }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      throw new ChatError(error.message, { code: error.code, status: error.status });
    }
    throw error;
  }
}

/** Translation key for a failed chat request. */
export function chatErrorKey(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'ai.errorGeneric';
  }

  switch (error.code) {
    case 'network_error':
      return 'ai.errorNetwork';
    case 'rate_limited':
      return 'ai.errorRateLimited';
    case 'ai_not_configured':
    case 'ai_provider_unsupported':
      return 'ai.errorNotConfigured';
    case 'ai_timeout':
      return 'ai.errorTimeout';
    case 'ai_provider_error':
      return 'ai.errorProvider';
    case 'message_too_long':
    case 'empty_message':
    case 'validation_error':
      return 'ai.errorMessage';
    default:
      return 'ai.errorGeneric';
  }
}
