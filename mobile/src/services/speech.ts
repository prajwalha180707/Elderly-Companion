import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

/**
 * Speech-to-text for the mobile application.
 *
 * Uses the device's own speech recogniser through `expo-speech-recognition`.
 * The module is loaded lazily so the app still runs in an Expo Go preview,
 * where the native recogniser is not bundled: in that case `startSpeechRecognition`
 * reports `unavailable` and the screen keeps typed input as the fallback.
 *
 * The microphone is opened only for one utterance and never records continuously
 * or in the background.
 */

export type MobileSpeechErrorCode =
  | 'unavailable'
  | 'not-allowed'
  | 'no-speech'
  | 'audio-capture'
  | 'network'
  | 'language-not-supported'
  | 'unknown';

export type MobileSpeechHandlers = {
  onStart: () => void;
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onError: (code: MobileSpeechErrorCode) => void;
  onEnd: () => void;
};

export type MobileSpeechSession = {
  stop: () => void;
  abort: () => void;
};

type SpeechModule = typeof import('expo-speech-recognition');

let cachedModule: SpeechModule | null | undefined;

async function loadSpeechModule(): Promise<SpeechModule | null> {
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  try {
    const module = await import('expo-speech-recognition');
    cachedModule = module.ExpoSpeechRecognitionModule.isRecognitionAvailable()
      ? module
      : null;
  } catch {
    // Expo Go and browsers without the API land here; typed input still works.
    cachedModule = null;
  }
  return cachedModule;
}

function normaliseError(error: string): MobileSpeechErrorCode {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'not-allowed';
    case 'no-speech':
    case 'speech-timeout':
      return 'no-speech';
    case 'audio-capture':
      return 'audio-capture';
    case 'network':
      return 'network';
    case 'language-not-supported':
      return 'language-not-supported';
    default:
      return 'unknown';
  }
}

/**
 * Ask for permission and start one recognition session.
 *
 * Resolves to `null` when the recogniser is unavailable or permission was
 * refused; the matching handler has already been called in that case.
 */
export async function startSpeechRecognition(options: {
  language: string;
  handlers: MobileSpeechHandlers;
}): Promise<MobileSpeechSession | null> {
  const module = await loadSpeechModule();
  if (!module) {
    options.handlers.onError('unavailable');
    return null;
  }

  const { ExpoSpeechRecognitionModule } = module;

  let permission: Awaited<
    ReturnType<typeof ExpoSpeechRecognitionModule.requestPermissionsAsync>
  >;
  try {
    permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
  } catch {
    options.handlers.onError('not-allowed');
    return null;
  }
  if (!permission.granted) {
    options.handlers.onError('not-allowed');
    return null;
  }

  let finished = false;
  const subscriptions = [
    ExpoSpeechRecognitionModule.addListener('start', () => {
      options.handlers.onStart();
    }),
    ExpoSpeechRecognitionModule.addListener('result', (event) => {
      for (const result of event.results) {
        const transcript = result.transcript?.trim() ?? '';
        if (transcript !== '') {
          options.handlers.onTranscript(transcript, event.isFinal);
        }
      }
    }),
    ExpoSpeechRecognitionModule.addListener('error', (event) => {
      if (event.error === 'aborted') return;
      options.handlers.onError(normaliseError(event.error));
    }),
    ExpoSpeechRecognitionModule.addListener('end', () => {
      if (finished) return;
      finished = true;
      subscriptions.forEach((subscription) => subscription.remove());
      options.handlers.onEnd();
    }),
  ];

  try {
    ExpoSpeechRecognitionModule.start({
      lang: options.language,
      interimResults: true,
      continuous: false,
      maxAlternatives: 1,
    });
  } catch {
    subscriptions.forEach((subscription) => subscription.remove());
    options.handlers.onError('unknown');
    return null;
  }

  return {
    stop: () => ExpoSpeechRecognitionModule.stop(),
    abort: () => {
      try {
        ExpoSpeechRecognitionModule.abort();
      } finally {
        if (!finished) {
          finished = true;
          subscriptions.forEach((subscription) => subscription.remove());
          options.handlers.onEnd();
        }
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

let lessonSpeechGeneration = 0;
let lessonSpeechText = '';
let lessonSpeechLocale = '';
let lessonSpeechVoice: string | undefined;
let lessonSpeechOffset = 0;
let lessonSpeechPaused = false;
let lessonSpeechStateHandler: ((state: LessonSpeechState) => void) | null = null;

function selectLessonVoice(
  voices: Awaited<ReturnType<typeof Speech.getAvailableVoicesAsync>>,
  locale: string,
) {
  return voices.find((voice) => voice.language.toLowerCase() === locale.toLowerCase())
    ?? voices.find(
      (voice) => voice.language.split('-')[0]?.toLowerCase() === locale.split('-')[0]?.toLowerCase(),
    );
}

function speakLessonFrom(offset: number, generation: number) {
  Speech.speak(lessonSpeechText.slice(offset), {
    language: lessonSpeechLocale,
    ...(lessonSpeechVoice ? { voice: lessonSpeechVoice } : {}),
    onStart: () => {
      if (generation === lessonSpeechGeneration) lessonSpeechStateHandler?.('playing');
    },
    onBoundary: (event: Parameters<NonNullable<Speech.SpeechOptions['onBoundary']>>[0]) => {
      if (generation === lessonSpeechGeneration) {
        lessonSpeechOffset = offset + event.charIndex;
      }
    },
    onDone: () => {
      if (generation === lessonSpeechGeneration) {
        lessonSpeechOffset = lessonSpeechText.length;
        lessonSpeechPaused = false;
        lessonSpeechStateHandler?.('stopped');
      }
    },
    onStopped: () => {
      if (generation === lessonSpeechGeneration && !lessonSpeechPaused) {
        lessonSpeechStateHandler?.('stopped');
      }
    },
    onError: () => {
      if (generation === lessonSpeechGeneration) {
        lessonSpeechPaused = false;
        lessonSpeechStateHandler?.('unavailable');
      }
    },
  });
}

export async function playLessonSpeech(
  text: string,
  language: LessonSpeechLanguage,
  onState: (state: LessonSpeechState) => void,
): Promise<boolean> {
  lessonSpeechGeneration += 1;
  const generation = lessonSpeechGeneration;
  lessonSpeechStateHandler = onState;
  lessonSpeechPaused = false;
  await Speech.stop();
  const voices = await Speech.getAvailableVoicesAsync();
  if (generation !== lessonSpeechGeneration) return false;

  const locale = LESSON_SPEECH_LOCALES[language];
  const voice = selectLessonVoice(voices, locale);
  if (!voice) {
    onState('unavailable');
    return false;
  }
  lessonSpeechText = text;
  lessonSpeechLocale = locale;
  lessonSpeechVoice = voice.identifier;
  lessonSpeechOffset = 0;
  speakLessonFrom(0, generation);
  return true;
}

export async function pauseLessonSpeech(): Promise<void> {
  if (Platform.OS === 'android') {
    lessonSpeechPaused = true;
    await Speech.stop();
    lessonSpeechStateHandler?.('paused');
    return;
  }
  await Speech.pause();
  lessonSpeechStateHandler?.('paused');
}

export async function resumeLessonSpeech(): Promise<void> {
  if (Platform.OS === 'android') {
    lessonSpeechPaused = false;
    speakLessonFrom(lessonSpeechOffset, lessonSpeechGeneration);
    return;
  }
  await Speech.resume();
  lessonSpeechStateHandler?.('playing');
}

export async function stopLessonSpeech(notify = true): Promise<void> {
  lessonSpeechGeneration += 1;
  lessonSpeechPaused = false;
  lessonSpeechOffset = 0;
  await Speech.stop();
  if (notify) lessonSpeechStateHandler?.('stopped');
}
