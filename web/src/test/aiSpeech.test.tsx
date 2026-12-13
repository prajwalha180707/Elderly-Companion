import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

function chatReply(reply = SAMPLE_ANSWER) {
  return {
    reply,
    conversation_id: 'session-abcdef12',
    language: 'en',
    provider: 'fake',
    model: 'fake-model',
    created_at: '2026-01-01T00:00:00Z',
    safety_notice: null,
    usage: { prompt_tokens: 10, completion_tokens: 8 },
  };
}

async function askQuestion(question = SAMPLE_QUESTION) {
  const user = userEvent.setup();
  renderApp('/ai-companion');
  await user.type(
    screen.getByRole('textbox', { name: 'Type your question' }),
    question,
  );
  await user.click(screen.getByRole('button', { name: 'Send' }));
  await screen.findByText(SAMPLE_ANSWER);
  return user;
}

type FakeResultItem = { transcript: string };
type FakeResult = { 0: FakeResultItem; isFinal: boolean; length: number };

class FakeSpeechRecognition {
  static last: FakeSpeechRecognition | null = null;

  lang = '';
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((event: SpeechRecognitionEvent) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null = null;
  onend: (() => void) | null = null;

  constructor() {
    FakeSpeechRecognition.last = this;
  }

  start() {}

  stop() {
    this.onend?.();
  }

  abort() {
    this.onend?.();
  }

  emitTranscript(transcript: string, isFinal: boolean) {
    const result: FakeResult = { 0: { transcript }, isFinal, length: 1 };
    this.onresult?.({
      resultIndex: 0,
      results: [result],
    } as unknown as SpeechRecognitionEvent);
  }

  emitError(error: string) {
    this.onerror?.({ error } as SpeechRecognitionErrorEvent);
  }
}

class FakeUtterance {
  text: string;
  lang = '';
  onstart: (() => void) | null = null;
  onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null;
  onend: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }

  emitError(error: string) {
    this.onerror?.({ error } as SpeechSynthesisErrorEvent);
  }
}

type FakeSynthesis = {
  speak: (utterance: FakeUtterance) => void;
  cancel: () => void;
};

function installSpeechSynthesis(): {
  spoken: FakeUtterance[];
  synthesis: FakeSynthesis;
} {
  const spoken: FakeUtterance[] = [];
  let current: FakeUtterance | null = null;
  const synthesis: FakeSynthesis = {
    speak(utterance) {
      spoken.push(utterance);
      current = utterance;
      utterance.onstart?.();
    },
    cancel() {
      // Browsers fire `canceled` on the utterance they interrupt.
      const interrupted = current;
      current = null;
      interrupted?.emitError('canceled');
    },
  };
  vi.stubGlobal('speechSynthesis', synthesis);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return { spoken, synthesis };
}

function readAloudButton() {
  return screen.getByRole('button', { name: 'Read aloud' });
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'brave');
  Reflect.deleteProperty(navigator, 'clipboard');
  Reflect.deleteProperty(document, 'execCommand');
});

describe('voice input notices', () => {
  it('clears a previous microphone error as soon as words are recognised', async () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.click(screen.getByRole('button', { name: 'Start voice input' }));
    const recogniser = FakeSpeechRecognition.last;
    expect(recogniser).not.toBeNull();

    act(() => recogniser?.emitError('no-speech'));
    expect(
      await screen.findByText('We did not hear anything'),
    ).toBeInTheDocument();

    act(() => recogniser?.emitTranscript('How do I call my son?', true));

    await waitFor(() => {
      expect(screen.queryByText('We did not hear anything')).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole('textbox', { name: 'Type your question' }),
    ).toHaveValue('How do I call my son?');
  });

  it('explains that Brave blocks voice input instead of blaming the connection', async () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    Object.defineProperty(navigator, 'brave', {
      configurable: true,
      value: { isBrave: async () => true },
    });
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.click(screen.getByRole('button', { name: 'Start voice input' }));
    act(() => FakeSpeechRecognition.last?.emitError('network'));

    expect(
      await screen.findByText('Voice input does not work in Brave'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Open this page in Google Chrome or Microsoft Edge/),
    ).toBeInTheDocument();
  });

  it('reports a network problem in browsers that are not Brave', async () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.click(screen.getByRole('button', { name: 'Start voice input' }));
    act(() => FakeSpeechRecognition.last?.emitError('network'));

    expect(
      await screen.findByText('Voice input could not connect'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Voice input does not work in Brave'),
    ).not.toBeInTheDocument();
  });

  it('treats a cancelled microphone session as normal, not as an error', async () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.click(screen.getByRole('button', { name: 'Start voice input' }));
    act(() => FakeSpeechRecognition.last?.emitError('aborted'));

    expect(
      screen.queryByText('Voice input stopped'),
    ).not.toBeInTheDocument();
  });
});

describe('Read aloud', () => {
  it('speaks the full answer in the chosen language', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(chatReply())));
    const { spoken } = installSpeechSynthesis();
    const user = await askQuestion();

    await user.click(readAloudButton());

    expect(spoken).toHaveLength(1);
    expect(spoken[0]?.text).toBe(SAMPLE_ANSWER);
    expect(spoken[0]?.lang).toBe('en-IN');
  });

  it('ignores the cancel event raised when a new answer interrupts the previous one', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(chatReply())));
    const { spoken } = installSpeechSynthesis();
    const user = await askQuestion();

    await user.click(readAloudButton());
    expect(spoken).toHaveLength(1);

    // The second press cancels the first utterance, which reports `canceled`.
    // That must not show the "Read aloud is unavailable" notice.
    await user.click(readAloudButton());

    expect(spoken).toHaveLength(2);
    expect(
      screen.queryByText('Read aloud is unavailable'),
    ).not.toBeInTheDocument();
  });

  it('shows an error only when the current answer really fails to play', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(chatReply())));
    const { spoken } = installSpeechSynthesis();
    const user = await askQuestion();

    await user.click(readAloudButton());
    act(() => spoken[0]?.emitError('synthesis-failed'));

    expect(
      await screen.findByText('Read aloud is unavailable'),
    ).toBeInTheDocument();

    // Pressing Read aloud again clears the stale error while it retries.
    await user.click(readAloudButton());
    expect(
      screen.queryByText('Read aloud is unavailable'),
    ).not.toBeInTheDocument();
  });

  it('clears a stale error when a new answer arrives', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(chatReply()));
    vi.stubGlobal('fetch', fetchMock);
    const { spoken } = installSpeechSynthesis();
    const user = await askQuestion();

    await user.click(readAloudButton());
    act(() => spoken[0]?.emitError('synthesis-failed'));
    expect(
      await screen.findByText('Read aloud is unavailable'),
    ).toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(
      jsonResponse(chatReply('Tap the phone icon at the top of the chat.')),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Type your question' }),
      'And how do I call someone?',
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(
      await screen.findByText('Tap the phone icon at the top of the chat.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Read aloud is unavailable'),
    ).not.toBeInTheDocument();
  });
});

describe('Copy answer', () => {
  function installClipboard(writeText: (text: string) => Promise<void>) {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  }

  it('copies the whole answer and confirms briefly', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(chatReply())));
    const writeText = vi.fn(async () => undefined);
    const user = await askQuestion();
    // `userEvent.setup()` installs its own clipboard stub, so the spy has to
    // replace it afterwards.
    installClipboard(writeText);

    const copy = screen.getByRole('button', { name: 'Copy answer' });
    expect(copy).toHaveAccessibleName('Copy answer');

    await user.click(copy);

    expect(writeText).toHaveBeenCalledWith(SAMPLE_ANSWER);
    expect(await screen.findByText('Copied!')).toBeInTheDocument();
  });

  it('explains when the browser refuses clipboard access', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(chatReply())));
    const user = await askQuestion();
    installClipboard(async () => {
      throw new Error('NotAllowedError');
    });

    await user.click(screen.getByRole('button', { name: 'Copy answer' }));

    expect(
      await screen.findByText('Could not copy. Please select the answer text instead.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
  });

  it('falls back to the legacy copy command when the clipboard API is missing', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(chatReply())));
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: execCommand,
    });
    const user = await askQuestion();
    Reflect.deleteProperty(navigator, 'clipboard');

    await user.click(screen.getByRole('button', { name: 'Copy answer' }));

    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(await screen.findByText('Copied!')).toBeInTheDocument();
  });
});
