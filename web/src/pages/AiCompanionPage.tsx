import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { FormNotice } from '../components/ui/FormNotice';
import {
  ChatIcon,
  ClockIcon,
  CopyIcon,
  MicIcon,
  ShieldIcon,
  SpeakerIcon,
  UserIcon,
} from '../components/ui/icons';
import { PageHeader } from '../components/ui/PageHeader';
import { TextField } from '../components/ui/TextField';
import { useLanguage } from '../context/LanguageContext';
import { useAccount } from '../features/account/useAccount';
import { isLanguage, SUPPORTED_LANGUAGES, type Language, type TranslationKey } from '../i18n';
import {
  chatErrorKey,
  MAX_CHAT_MESSAGE_LENGTH,
  sendChatMessage,
  listSavedConversations,
  listSavedMessages,
  deleteSavedConversation,
  type SavedConversation,
} from '../services/ai';
import {
  createSpeechRecognizer,
  isBraveBrowser,
  isSpeechRecognitionSupported,
  type SpeechErrorCode,
  type SpeechRecognizer,
} from '../services/speech';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

const STATES = [
  { titleKey: 'ai.stateThinking', textKey: 'ai.stateThinkingText' },
  { titleKey: 'ai.stateAnswer', textKey: 'ai.stateAnswerText' },
] as const;

const SUGGESTIONS = [
  'ai.suggestion1',
  'ai.suggestion2',
  'ai.suggestion3',
  'ai.suggestion4',
] as const;

const SPEECH_LANGUAGES: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

/**
 * Shared look for the actions under an answer. Both are real buttons with a
 * large touch target, a visible hover/focus state and no decorative underline.
 */
const ANSWER_ACTION_CLASS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border-2 border-brand bg-surface px-4 py-2 text-base font-semibold text-brand transition-colors hover:bg-brand-soft';

/** User-facing copy for each way microphone input can fail. */
const SPEECH_ERROR_COPY: Record<
  SpeechErrorCode,
  { titleKey: TranslationKey; textKey: TranslationKey }
> = {
  'not-allowed': {
    titleKey: 'ai.speechPermissionTitle',
    textKey: 'ai.speechPermissionText',
  },
  'no-speech': {
    titleKey: 'ai.speechNoSpeechTitle',
    textKey: 'ai.speechNoSpeechText',
  },
  'audio-capture': {
    titleKey: 'ai.speechAudioTitle',
    textKey: 'ai.speechAudioText',
  },
  network: {
    titleKey: 'ai.speechNetworkTitle',
    textKey: 'ai.speechNetworkText',
  },
  'language-unsupported': {
    titleKey: 'ai.speechLanguageTitle',
    textKey: 'ai.speechLanguageText',
  },
  unknown: {
    titleKey: 'ai.speechErrorTitle',
    textKey: 'ai.speechErrorText',
  },
  aborted: {
    titleKey: 'ai.speechErrorTitle',
    textKey: 'ai.speechErrorText',
  },
};

export function AiCompanionPage() {
  const { t, language, setLanguage } = useLanguage();
  const account = useAccount();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending'>('idle');
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechNotice, setSpeechNotice] = useState<{
    titleKey: TranslationKey;
    textKey: TranslationKey;
  } | null>(null);
  const [speechError, setSpeechError] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyErrorId, setCopyErrorId] = useState<string | null>(null);
  const [savedConversations, setSavedConversations] = useState<SavedConversation[]>([]);
  const [historyError, setHistoryError] = useState(false);
  const lastSentRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);
  const messageIdRef = useRef(0);
  const endRef = useRef<HTMLDivElement | null>(null);
  const activeSpeechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const speechRecognitionSupported =
    typeof window !== 'undefined' && isSpeechRecognitionSupported();

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  function nextMessageId() {
    messageIdRef.current += 1;
    return `message-${messageIdRef.current}`;
  }

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [messages, status]);

  useEffect(() => {
    let active = true;
    if (account.status !== 'authenticated') {
      setSavedConversations([]);
      return () => { active = false; };
    }
    void listSavedConversations().then((items) => {
      if (active) { setSavedConversations(items); setHistoryError(false); }
    }).catch(() => { if (active) setHistoryError(true); });
    return () => { active = false; };
  }, [account.status]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      recognizerRef.current?.abort();
      recognizerRef.current = null;
      activeSpeechRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    },
    [],
  );

  async function requestAnswer(text: string, appendUserMessage: boolean) {
    const trimmed = text.trim();
    if (trimmed === '' || status === 'sending') {
      return;
    }

    const previousTurns = messages.map(({ role, content }) => ({ role, content }));
    const history = appendUserMessage
      ? previousTurns
      : previousTurns.slice(0, -1);

    if (appendUserMessage) {
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: 'user', content: trimmed },
      ]);
    }

    setQuestion('');
    setErrorKey(null);
    setSpeechNotice(null);
    setSpeechError(false);
    setCopiedId(null);
    setCopyErrorId(null);
    setStatus('sending');
    lastSentRef.current = trimmed;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const reply = await sendChatMessage({
        message: trimmed,
        language,
        conversationId,
        history,
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        return;
      }
      setConversationId(account.status !== 'authenticated' || reply.persisted ? reply.conversation_id : null);
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: 'assistant', content: reply.reply },
      ]);
      if (reply.persisted) {
        void listSavedConversations().then(setSavedConversations).catch(() => setHistoryError(true));
      }
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      setErrorKey(chatErrorKey(error));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      if (!controller.signal.aborted) {
        setStatus('idle');
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void requestAnswer(question, true);
  }

  function handleRetry() {
    if (lastSentRef.current) {
      void requestAnswer(lastSentRef.current, false);
    }
  }

  function clearConversation() {
    if (conversationId && account.status === 'authenticated') {
      void deleteSavedConversation(conversationId).then(() =>
        setSavedConversations((items) => items.filter((item) => item.id.replaceAll('-', '') !== conversationId)),
      ).catch(() => setHistoryError(true));
    }
    abortRef.current?.abort();
    abortRef.current = null;
    recognizerRef.current?.abort();
    recognizerRef.current = null;
    activeSpeechRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setMessages([]);
    setConversationId(null);
    setErrorKey(null);
    setStatus('idle');
    setListening(false);
    setInterimTranscript('');
    setSpeechNotice(null);
    setSpeechError(false);
    setCopiedId(null);
    setCopyErrorId(null);
    setQuestion('');
    lastSentRef.current = null;
  }

  function readAloud(text: string) {
    if (!speechSupported) {
      setSpeechError(true);
      return;
    }
    setSpeechError(false);
    // Cancelling the previous answer fires `canceled`/`interrupted` on it.
    // Those are normal, not failures, and must not surface as an error.
    activeSpeechRef.current = null;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANGUAGES[language];
    utterance.onstart = () => {
      if (activeSpeechRef.current === utterance) {
        setSpeechError(false);
      }
    };
    utterance.onerror = (event) => {
      if (activeSpeechRef.current !== utterance) return;
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      setSpeechError(true);
    };
    utterance.onend = () => {
      if (activeSpeechRef.current === utterance) {
        activeSpeechRef.current = null;
      }
    };
    activeSpeechRef.current = utterance;
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      activeSpeechRef.current = null;
      setSpeechError(true);
    }
  }

  async function writeToClipboard(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Permission denied or an insecure context: try the older fallback.
    }

    try {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.top = '-1000px';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const copied = typeof document.execCommand === 'function'
        && document.execCommand('copy');
      document.body.removeChild(field);
      return copied;
    } catch {
      return false;
    }
  }

  async function copyAnswer(messageId: string, text: string) {
    setCopyErrorId(null);
    const copied = await writeToClipboard(text);
    if (!mountedRef.current) return;
    if (!copied) {
      setCopiedId(null);
      setCopyErrorId(messageId);
      return;
    }
    setCopiedId(messageId);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (mountedRef.current) {
        setCopiedId(null);
      }
    }, 2200);
  }

  function stopListening() {
    recognizerRef.current?.stop();
  }

  function startListening() {
    if (!speechRecognitionSupported) {
      setSpeechNotice({
        titleKey: 'ai.speechUnsupportedTitle',
        textKey: 'ai.speechUnsupportedText',
      });
      return;
    }
    if (listening) {
      stopListening();
      return;
    }

    const recognizer = createSpeechRecognizer({
      language: SPEECH_LANGUAGES[language],
      handlers: {
        onTranscript: (transcript, isFinal) => {
          // A real transcript proves recognition is working, so any earlier
          // warning must disappear immediately.
          setSpeechNotice(null);
          if (isFinal) {
            setQuestion((previous) =>
              previous.trim() === '' ? transcript : `${previous.trim()} ${transcript}`,
            );
            setInterimTranscript('');
          } else {
            setInterimTranscript(transcript);
          }
        },
        onError: (code) => {
          if (code === 'aborted') return;
          if (code === 'network') {
            // Brave exposes the API but blocks the online speech service, so
            // a network error there is a browser limitation, not the user's
            // internet connection.
            void isBraveBrowser().then((brave) => {
              if (!mountedRef.current) return;
              setSpeechNotice(
                brave
                  ? {
                      titleKey: 'ai.speechBraveTitle',
                      textKey: 'ai.speechBraveText',
                    }
                  : {
                      titleKey: 'ai.speechNetworkTitle',
                      textKey: 'ai.speechNetworkText',
                    },
              );
            });
            return;
          }
          const copy = SPEECH_ERROR_COPY[code];
          setSpeechNotice({ titleKey: copy.titleKey, textKey: copy.textKey });
        },
        onEnd: () => {
          setListening(false);
          setInterimTranscript('');
          recognizerRef.current = null;
        },
      },
    });

    if (!recognizer) {
      setSpeechNotice({
        titleKey: 'ai.speechUnsupportedTitle',
        textKey: 'ai.speechUnsupportedText',
      });
      return;
    }

    recognizerRef.current = recognizer;
    setSpeechNotice(null);
    setInterimTranscript('');
    try {
      recognizer.start();
      setListening(true);
    } catch {
      recognizerRef.current = null;
      setSpeechNotice({
        titleKey: 'ai.speechErrorTitle',
        textKey: 'ai.speechErrorText',
      });
    }
  }

  const isSending = status === 'sending';

  return (
    <>
      <PageHeader
        title={t('nav.aiCompanion')}
        description={t('page.aiCompanion.description')}
        eyebrow={t('ai.eyebrow')}
        badge={<Badge tone="neutral">{t('ai.badge')}</Badge>}
      />

      <FormNotice tone="info" title={t('ai.noticeTitle')} className="mb-6">
        {t('ai.noticeText')}
      </FormNotice>

      {account.status === 'authenticated' ? (
        <details className="mb-5 rounded-card border border-line bg-surface px-4 py-3">
          <summary className="min-h-12 cursor-pointer py-3 font-bold text-ink">{t('ai.savedConversations')} ({savedConversations.length})</summary>
          {historyError ? <p role="alert" className="text-danger">{t('ai.historyError')}</p> : null}
          {savedConversations.length === 0 && !historyError ? <p className="text-muted">{t('ai.historyEmpty')}</p> : null}
          <ul className="flex flex-col gap-2">
            {savedConversations.map((item) => (
              <li key={item.id}>
                <button type="button" className="min-h-12 w-full rounded-button border border-line px-3 text-left hover:bg-surface-muted" onClick={() => {
                  void listSavedMessages(item.id).then((turns) => {
                    setConversationId(item.id.replaceAll('-', ''));
                    setMessages(turns.map((turn) => ({ id: turn.id, role: turn.role, content: turn.content })));
                    setErrorKey(null);
                  }).catch(() => setHistoryError(true));
                }}>{item.title || t('ai.untitledConversation')}</button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:items-start">
        <section
          aria-labelledby="conversation-heading"
          className="rounded-card border-2 border-line bg-surface shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand text-brand-ink">
                <ChatIcon className="h-6 w-6" />
              </span>
              <div>
                <h2 id="conversation-heading" className="text-xl font-bold text-ink">
                  {t('ai.conversationLabel')}
                </h2>
                <p className="text-sm text-muted">{t('ai.assistantName')}</p>
              </div>
            </div>
            <Button
              variant="quiet"
              onClick={clearConversation}
              disabled={messages.length === 0 && errorKey === null}
            >
              {t('ai.clear')}
            </Button>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-label={t('ai.conversationLabel')}
            className="flex flex-col gap-4 p-5 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <ChatIcon className="h-5 w-5" />
              </span>
              <div className="max-w-xl rounded-2xl rounded-tl-sm bg-brand-soft px-4 py-3 text-base leading-relaxed text-brand-soft-ink">
                <p className="text-sm font-bold">{t('ai.assistantName')}</p>
                <p className="mt-1">{t('ai.welcomeMessage')}</p>
              </div>
            </div>

            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="flex items-start justify-end gap-3">
                  <div className="max-w-xl rounded-2xl rounded-tr-sm bg-surface-muted px-4 py-3 text-base leading-relaxed text-ink">
                    <p className="text-sm font-bold text-muted">{t('ai.you')}</p>
                    <p className="mt-1 whitespace-pre-line">{message.content}</p>
                  </div>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-line text-ink">
                    <UserIcon className="h-5 w-5" />
                  </span>
                </div>
              ) : (
                <div key={message.id} className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <ChatIcon className="h-5 w-5" />
                  </span>
                  <div className="max-w-xl rounded-2xl rounded-tl-sm bg-brand-soft px-4 py-3 text-base leading-relaxed text-brand-soft-ink">
                    <p className="text-sm font-bold">{t('ai.assistantName')}</p>
                    <p className="mt-1 whitespace-pre-line">{message.content}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => readAloud(message.content)}
                        className={ANSWER_ACTION_CLASS}
                      >
                        <SpeakerIcon className="h-5 w-5" />
                        {t('ai.readAnswer')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyAnswer(message.id, message.content)}
                        aria-label={t('ai.copyAnswer')}
                        title={t('ai.copyAnswer')}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border-2 border-brand bg-surface px-3 py-2 text-brand transition-colors hover:bg-brand-soft"
                      >
                        <CopyIcon className="h-5 w-5" />
                      </button>
                      {copiedId === message.id ? (
                        <span role="status" className="text-sm font-bold text-success">
                          {t('ai.copied')}
                        </span>
                      ) : null}
                      {copyErrorId === message.id ? (
                        <span role="alert" className="text-sm font-semibold text-danger">
                          {t('ai.copyFailed')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              ),
            )}

            {isSending ? (
              <div role="status" className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <ChatIcon className="h-5 w-5" />
                </span>
                <div className="max-w-xl rounded-2xl rounded-tl-sm bg-brand-soft px-4 py-3 text-base leading-relaxed text-brand-soft-ink">
                  <p className="text-sm font-bold">{t('ai.assistantName')}</p>
                  <p className="mt-1">{t('ai.thinking')}</p>
                </div>
              </div>
            ) : null}

            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-line px-5 py-5 sm:px-6">
            {errorKey ? (
              <FormNotice tone="error" title={t('ai.errorTitle')} className="mb-5">
                <p>{t(errorKey)}</p>
                <div className="mt-3">
                  <Button variant="secondary" onClick={handleRetry} disabled={isSending}>
                    {t('ai.retry')}
                  </Button>
                </div>
              </FormNotice>
            ) : null}
            {speechNotice ? (
              <FormNotice
                tone="error"
                title={t(speechNotice.titleKey)}
                className="mb-5"
              >
                {t(speechNotice.textKey)}
              </FormNotice>
            ) : null}
            {listening ? (
              <FormNotice tone="info" title={t('ai.speechListeningTitle')} className="mb-5">
                {t('ai.speechListeningText')}
              </FormNotice>
            ) : null}
            {speechError ? (
              <FormNotice tone="error" title={t('ai.readErrorTitle')} className="mb-5">
                {t('ai.readErrorText')}
              </FormNotice>
            ) : null}

            {interimTranscript ? (
              <p role="status" aria-live="polite" className="mb-3 text-base text-muted">
                <span className="font-semibold text-ink">{t('ai.speechHeard')}: </span>
                {interimTranscript}
              </p>
            ) : null}

            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={startListening}
                  aria-label={listening ? t('ai.micStop') : t('ai.mic')}
                  aria-pressed={listening}
                  className={
                    listening
                      ? 'inline-flex h-24 w-24 items-center justify-center rounded-full border-4 border-accent-soft bg-accent-strong text-accent-ink shadow-card ring-4 ring-accent-soft'
                      : 'inline-flex h-24 w-24 items-center justify-center rounded-full border-4 border-accent-soft bg-accent text-accent-ink shadow-card transition-colors hover:bg-accent-strong'
                  }
                >
                  <MicIcon className="h-10 w-10" />
                </button>
                <span className="text-sm font-semibold text-ink">
                  {listening ? t('ai.micStop') : t('ai.mic')}
                </span>
              </div>

              <div className="flex-1">
                <TextField
                  label={t('ai.inputLabel')}
                  name="question"
                  value={question}
                  onChange={(event) => {
                    setQuestion(event.target.value);
                  }}
                  placeholder={t('ai.inputPlaceholder')}
                  autoComplete="off"
                  maxLength={MAX_CHAT_MESSAGE_LENGTH}
                />
              </div>

              <Button
                type="submit"
                variant="accent"
                disabled={isSending || question.trim() === ''}
              >
                {t('ai.send')}
              </Button>
            </div>
          </form>
        </section>

        <aside className="flex flex-col gap-6">
          <section
            aria-labelledby="states-heading"
            className="rounded-card border-2 border-line bg-surface p-5 shadow-card"
          >
            <h2 id="states-heading" className="text-xl font-bold text-ink">
              {t('ai.statesTitle')}
            </h2>
            <ul className="mt-4 flex list-none flex-col gap-4 p-0">
              {STATES.map((state) => (
                <li key={state.titleKey} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <ClockIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-base font-bold text-ink">{t(state.titleKey)}</p>
                    <p className="text-sm leading-relaxed text-muted">{t(state.textKey)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="language-heading"
            className="rounded-card border-2 border-line bg-surface p-5 shadow-card"
          >
            <h2 id="language-heading" className="text-xl font-bold text-ink">
              {t('ai.languageLabel')}
            </h2>
            <label htmlFor="ai-language" className="mt-3 block text-base font-semibold text-ink">
              {t('ai.languageLabel')}
            </label>
            <select
              id="ai-language"
              value={language}
              onChange={(event) => {
                if (isLanguage(event.target.value)) {
                  setLanguage(event.target.value);
                }
              }}
              className="mt-2 min-h-12 w-full rounded-control border-2 border-line-strong bg-surface px-3 py-2 text-base font-semibold text-ink"
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted">
              <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>{t('ai.readAloudText')}</span>
            </p>
          </section>

          <section
            aria-labelledby="suggestions-heading"
            className="rounded-card border-2 border-line bg-surface p-5 shadow-card"
          >
            <h2 id="suggestions-heading" className="text-xl font-bold text-ink">
              {t('ai.suggestionsTitle')}
            </h2>
            <ul className="mt-4 flex list-none flex-col gap-2 p-0">
              {SUGGESTIONS.map((key) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuestion(t(key));
                    }}
                    className="w-full rounded-control border border-line bg-surface-muted px-4 py-3 text-left text-base font-medium text-ink hover:border-brand hover:bg-brand-soft"
                  >
                    {t(key)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
