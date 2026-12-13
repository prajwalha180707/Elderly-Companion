/**
 * Browser speech-to-text and lesson read-aloud wrappers.
 *
 * Recognition is one-shot and user-initiated: the microphone opens only when
 * `start()` is called and closes again after a single utterance. A browser
 * that does not implement the API reports that through
 * :func:`isSpeechRecognitionSupported`, so callers can fall back to typing
 * instead of pretending to listen.
 *
 * The wrapper keeps the page free of vendor-prefixed globals and of the
 * loosely typed DOM speech events.
 *
 * Chrome and Edge send the audio to their online speech service, so
 * recognition needs a network connection and reports `network` when that
 * service is unreachable. Brave exposes the constructor but blocks that
 * service; :func:`isBraveBrowser` lets the interface explain the real cause
 * instead of blaming the person's connection.
 */

export type SpeechErrorCode =
  | 'not-allowed'
  | 'no-speech'
  | 'audio-capture'
  | 'network'
  | 'language-unsupported'
  | 'aborted'
  | 'unknown';

export type SpeechRecognizerHandlers = {
  /** A recognised phrase. `isFinal` is false for in-progress words. */
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onError: (code: SpeechErrorCode) => void;
  /** Always fires once after `stop()`, `abort()` or a completed utterance. */
  onEnd: () => void;
};

export type SpeechRecognizer = {
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechWindow = {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const candidate = window as unknown as SpeechWindow;
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

/** True when this browser exposes a usable SpeechRecognition constructor. */
export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null;
}

type BraveNavigator = Navigator & {
  brave?: {
    isBrave?: () => Promise<boolean>;
  };
};

/**
 * Detect Brave, which exposes the Web Speech API constructor but blocks the
 * online speech service the constructor relies on. Recognition therefore ends
 * with a `network` error that has nothing to do with the user's connection.
 * Detection is best-effort: an unavailable/failed probe simply reports false.
 */
export async function isBraveBrowser(): Promise<boolean> {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const brave = (navigator as BraveNavigator).brave;
  if (!brave || typeof brave.isBrave !== 'function') {
    return false;
  }
  try {
    return await brave.isBrave();
  } catch {
    return false;
  }
}

function normaliseError(error: string): SpeechErrorCode {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'not-allowed';
    case 'no-speech':
      return 'no-speech';
    case 'audio-capture':
      return 'audio-capture';
    case 'network':
      return 'network';
    case 'language-not-supported':
      return 'language-unsupported';
    case 'aborted':
      return 'aborted';
    default:
      return 'unknown';
  }
}

/**
 * Build a one-shot recogniser, or `null` when the browser cannot listen.
 *
 * `language` should be a BCP-47 tag such as `en-IN`, `hi-IN` or `kn-IN`.
 */
export function createSpeechRecognizer(options: {
  language: string;
  handlers: SpeechRecognizerHandlers;
}): SpeechRecognizer | null {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    return null;
  }

  const recognition = new Recognition();
  recognition.lang = options.language;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    options.handlers.onEnd();
  };

  recognition.onresult = (event) => {
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      if (!result) continue;
      const transcript = result[0]?.transcript?.trim() ?? '';
      if (transcript === '') continue;
      options.handlers.onTranscript(transcript, result.isFinal);
    }
  };

  recognition.onerror = (event) => {
    const code = normaliseError(event.error);
    // A user-triggered stop also reports `aborted`; that is not an error.
    if (code !== 'aborted') {
      options.handlers.onError(code);
    }
  };

  recognition.onend = finish;

  return {
    start: () => recognition.start(),
    stop: () => {
      try {
        recognition.stop();
      } catch {
        finish();
      }
    },
    abort: () => {
      try {
        recognition.abort();
      } finally {
        finish();
      }
    },
  };
}

export type LessonSpeechState = 'playing' | 'paused' | 'stopped' | 'unavailable';
export type LessonSpeechLanguage = 'en' | 'hi' | 'kn';

const LESSON_SPEECH_LOCALES: Record<LessonSpeechLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

let lessonUtterance: SpeechSynthesisUtterance | null = null;
let lessonText = '';
let lessonLocale = '';
let lessonVoice: SpeechSynthesisVoice | null = null;
let lessonSpeechGeneration = 0;
let lessonStateHandler: ((state: LessonSpeechState) => void) | null = null;

function findLessonVoice(locale: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.find((voice) => voice.lang.toLowerCase() === locale.toLowerCase());
  return exact ?? voices.find(
    (voice) => voice.lang.split('-')[0]?.toLowerCase() === locale.split('-')[0]?.toLowerCase(),
  ) ?? null;
}

function speakLessonFrom(offset: number, generation: number) {
  const utterance = new SpeechSynthesisUtterance(lessonText.slice(offset));
  utterance.lang = lessonLocale;
  if (lessonVoice) utterance.voice = lessonVoice;
  utterance.onstart = () => {
    if (generation === lessonSpeechGeneration) lessonStateHandler?.('playing');
  };
  utterance.onend = () => {
    if (generation === lessonSpeechGeneration) {
      lessonUtterance = null;
      lessonStateHandler?.('stopped');
    }
  };
  utterance.onerror = () => {
    if (generation === lessonSpeechGeneration) {
      lessonUtterance = null;
      lessonStateHandler?.('unavailable');
    }
  };
  lessonUtterance = utterance;
  window.speechSynthesis.speak(utterance);
}

export function playLessonSpeech(
  text: string,
  language: LessonSpeechLanguage,
  onState: (state: LessonSpeechState) => void,
): boolean {
  if (
    typeof window === 'undefined'
    || !('speechSynthesis' in window)
    || typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    onState('unavailable');
    return false;
  }

  window.speechSynthesis.cancel();
  lessonSpeechGeneration += 1;
  const generation = lessonSpeechGeneration;
  lessonStateHandler = onState;
  lessonText = text;
  lessonLocale = LESSON_SPEECH_LOCALES[language];
  lessonVoice = findLessonVoice(lessonLocale);
  if (!lessonVoice) {
    lessonUtterance = null;
    onState('unavailable');
    return false;
  }
  speakLessonFrom(0, generation);
  return true;
}

export function pauseLessonSpeech(): void {
  if (lessonUtterance && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
    lessonStateHandler?.('paused');
  }
}

export function resumeLessonSpeech(): void {
  if (lessonUtterance && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
    lessonStateHandler?.('playing');
  }
}

export function stopLessonSpeech(notify = true): void {
  lessonSpeechGeneration += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  lessonUtterance = null;
  if (notify) lessonStateHandler?.('stopped');
}
