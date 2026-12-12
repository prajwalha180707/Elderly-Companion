import type { Language, TranslationKey } from '../i18n';
import { ApiError } from './api/client';
import { authorizedRequest } from '../features/account/accountApi';

/** Keep in step with the backend's default AI_MAX_MESSAGE_CHARS. */
export const MAX_CHAT_MESSAGE_LENGTH = 1000;

export type ChatRole = 'user' | 'assistant';

export type ChatTurn = {
  role: ChatRole;
  content: string;
};

export type ChatReply = {
  reply: string;
  conversation_id: string;
  language: Language;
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

export type SavedConversation = { id: string; title: string | null; language: Language; last_message_at: string | null };
export type SavedMessage = { id: string; conversation_id: string; role: ChatRole; content: string; created_at: string };

export function listSavedConversations(): Promise<SavedConversation[]> {
  return authorizedRequest('/conversations');
}

export function listSavedMessages(id: string): Promise<SavedMessage[]> {
  return authorizedRequest(`/conversations/${id}/messages`);
}

export function deleteSavedConversation(id: string): Promise<void> {
  return authorizedRequest(`/conversations/${id}`, { method: 'DELETE' });
}

type SendChatOptions = {
  message: string;
  language: Language;
  conversationId?: string | null;
  history?: ChatTurn[];
  signal?: AbortSignal;
};

/**
 * Ask the backend AI Companion. The provider key stays on the server; the
 * browser only ever talks to our own API.
 */
export async function sendChatMessage({
  message,
  language,
  conversationId,
  history = [],
  signal,
}: SendChatOptions): Promise<ChatReply> {
  return authorizedRequest<ChatReply>('/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      language,
      ...(conversationId ? { conversation_id: conversationId } : {}),
      history: history.slice(-12),
    }),
    signal,
  });
}

/** Map a failed chat request to a user-facing translation key. */
export function chatErrorKey(error: unknown): TranslationKey {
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
