import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../services/api/client';
import { chatErrorKey, MAX_CHAT_MESSAGE_LENGTH } from '../services/ai';
import { renderApp } from './utils';

const SAMPLE_QUESTION = 'How do I send a photo?';
const SAMPLE_ANSWER = 'Open WhatsApp, open the chat, then tap the camera button.';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

function chatReply(overrides: Record<string, unknown> = {}) {
  return {
    reply: SAMPLE_ANSWER,
    conversation_id: 'session-abcdef12',
    language: 'en',
    provider: 'fake',
    model: 'fake-model',
    created_at: '2026-01-01T00:00:00Z',
    safety_notice: null,
    usage: { prompt_tokens: 10, completion_tokens: 8 },
    ...overrides,
  };
}

function errorResponse(status: number, code: string, message = 'Failed.') {
  return jsonResponse({ error: { code, message, details: null } }, status);
}

function stubFetch(handler: (...args: unknown[]) => Promise<Response>) {
  const mock = vi.fn(handler);
  vi.stubGlobal('fetch', mock);
  return mock;
}

function requestBody(mock: ReturnType<typeof stubFetch>, call = 0) {
  const init = mock.mock.calls[call]?.[1] as RequestInit | undefined;
  if (!init || typeof init.body !== 'string') {
    throw new Error('Expected a JSON request body.');
  }
  return JSON.parse(init.body) as Record<string, unknown>;
}

async function askQuestion(question = SAMPLE_QUESTION) {
  const user = userEvent.setup();
  renderApp('/ai-companion');

  await user.type(
    screen.getByRole('textbox', { name: 'Type your question' }),
    question,
  );
  await user.click(screen.getByRole('button', { name: 'Send' }));
  return user;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AI Companion chat', () => {
  it('sends a typed question to the backend and shows the answer', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(chatReply()));

    await askQuestion();

    expect(await screen.findByText(SAMPLE_ANSWER)).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_QUESTION)).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain('/api/v1/ai/chat');

    const body = requestBody(fetchMock);
    expect(body).toMatchObject({ message: SAMPLE_QUESTION, language: 'en' });
    expect(body).not.toHaveProperty('conversation_id');
    expect(body.history).toEqual([]);

    const options = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(options.method).toBe('POST');
    expect(new Headers(options.headers).get('Content-Type')).toContain(
      'application/json',
    );
  });

  it('shows that an answer is being written', async () => {
    let resolveFetch: ((response: Response) => void) | undefined;
    stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    await askQuestion();

    expect(screen.getByText('Writing a simple answer…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();

    await act(async () => {
      resolveFetch?.(jsonResponse(chatReply()));
    });
    expect(await screen.findByText(SAMPLE_ANSWER)).toBeInTheDocument();
  });

  it('sends the question with Enter as well as the Send button', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(chatReply()));
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.type(
      screen.getByRole('textbox', { name: 'Type your question' }),
      `${SAMPLE_QUESTION}{Enter}`,
    );

    expect(await screen.findByText(SAMPLE_ANSWER)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('continues the session with the returned id and previous turns', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(chatReply()));
    const user = await askQuestion();

    expect(await screen.findByText(SAMPLE_ANSWER)).toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(
      jsonResponse(chatReply({ reply: 'Tap the phone icon at the top of the chat.' })),
    );

    await user.type(
      screen.getByRole('textbox', { name: 'Type your question' }),
      'And how do I call someone?',
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(
      await screen.findByText('Tap the phone icon at the top of the chat.'),
    ).toBeInTheDocument();

    const body = requestBody(fetchMock, 1);
    expect(body.conversation_id).toBe('session-abcdef12');
    expect(body.history).toEqual([
      { role: 'user', content: SAMPLE_QUESTION },
      { role: 'assistant', content: SAMPLE_ANSWER },
    ]);
  });

  it('asks in the chosen language', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(chatReply({ language: 'kn' })));
    const user = userEvent.setup();
    renderApp('/ai-companion');

    const input = screen.getByRole('textbox', { name: 'Type your question' });
    const send = screen.getByRole('button', { name: 'Send' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Answer language' }),
      'kn',
    );
    await user.type(input, SAMPLE_QUESTION);
    await user.click(send);

    await screen.findByText(SAMPLE_ANSWER);
    expect(requestBody(fetchMock).language).toBe('kn');
  });

  it('shows a retryable error and keeps the question visible', async () => {
    const fetchMock = stubFetch(async () => errorResponse(502, 'ai_provider_error'));

    const user = await askQuestion();

    expect(
      await screen.findByText('The AI helper is busy right now. Please try again in a moment.'),
    ).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_QUESTION)).toBeInTheDocument();
    expect(screen.queryByText(SAMPLE_ANSWER)).not.toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(jsonResponse(chatReply()));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText(SAMPLE_ANSWER)).toBeInTheDocument();
    expect(screen.queryByText('The answer could not be loaded')).not.toBeInTheDocument();
    expect(screen.getAllByText(SAMPLE_QUESTION)).toHaveLength(1);
  });

  it('explains when the helper is rate limited', async () => {
    stubFetch(async () => errorResponse(429, 'rate_limited'));

    await askQuestion();

    expect(
      await screen.findByText(
        'You have sent several messages quickly. Please wait a minute and try again.',
      ),
    ).toBeInTheDocument();
  });

  it('explains when the AI is not switched on or offline', async () => {
    stubFetch(async () => errorResponse(503, 'ai_not_configured'));

    await askQuestion();

    expect(
      await screen.findByText(
        'The AI helper is not switched on yet. Please try again later.',
      ),
    ).toBeInTheDocument();
  });

  it('explains a network failure', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch');
    });

    await askQuestion();

    expect(
      await screen.findByText('Please check your internet connection and try again.'),
    ).toBeInTheDocument();
  });

  it('keeps the typed question when the request fails', async () => {
    stubFetch(async () => errorResponse(504, 'ai_timeout'));

    await askQuestion();

    expect(
      await screen.findByText('The answer took too long. Please try again.'),
    ).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_QUESTION)).toBeInTheDocument();
  });

  it('clears the conversation and starts a new one', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(chatReply()));
    const user = await askQuestion();

    await screen.findByText(SAMPLE_ANSWER);
    await user.click(screen.getByRole('button', { name: 'Clear conversation' }));

    expect(screen.queryByText(SAMPLE_ANSWER)).not.toBeInTheDocument();
    expect(screen.queryByText(SAMPLE_QUESTION)).not.toBeInTheDocument();

    await user.type(
      screen.getByRole('textbox', { name: 'Type your question' }),
      'A new question',
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(SAMPLE_ANSWER);

    const body = requestBody(fetchMock, 1);
    expect(body).not.toHaveProperty('conversation_id');
    expect(body.history).toEqual([]);
  });

  it('never sends an empty question', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(chatReply()));
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.type(
      screen.getByRole('textbox', { name: 'Type your question' }),
      '   ',
    );

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('limits the length of the typed question', () => {
    renderApp('/ai-companion');

    expect(
      screen.getByRole('textbox', { name: 'Type your question' }),
    ).toHaveAttribute('maxlength', String(MAX_CHAT_MESSAGE_LENGTH));
  });
});

describe('chat error messaging', () => {
  it.each([
    ['network_error', 'ai.errorNetwork'],
    ['rate_limited', 'ai.errorRateLimited'],
    ['ai_not_configured', 'ai.errorNotConfigured'],
    ['ai_provider_unsupported', 'ai.errorNotConfigured'],
    ['ai_timeout', 'ai.errorTimeout'],
    ['ai_provider_error', 'ai.errorProvider'],
    ['message_too_long', 'ai.errorMessage'],
    ['validation_error', 'ai.errorMessage'],
    ['something_else', 'ai.errorGeneric'],
  ])('maps %s to %s', (code, key) => {
    expect(chatErrorKey(new ApiError('failed', { code }))).toBe(key);
  });

  it('maps unknown failures to a generic message', () => {
    expect(chatErrorKey(new Error('boom'))).toBe('ai.errorGeneric');
  });
});
