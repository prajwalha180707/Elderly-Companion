import type { TranslationKey } from '../../i18n';

export type QuizQuestion = {
  id: string;
  keys: {
    title: TranslationKey;
    question: TranslationKey;
    options: readonly [TranslationKey, TranslationKey, TranslationKey];
    explanation: TranslationKey;
  };
  correct: number;
};

const fraudCall: QuizQuestion = {
  id: 'fraudCall',
  keys: {
    title: 'learning.quiz.fraudCall.title',
    question: 'learning.quiz.fraudCall.question',
    options: [
      'learning.quiz.fraudCall.option1',
      'learning.quiz.fraudCall.option2',
      'learning.quiz.fraudCall.option3',
    ],
    explanation: 'learning.quiz.fraudCall.explanation',
  },
  correct: 2,
};

const otp: QuizQuestion = {
  id: 'otp',
  keys: {
    title: 'learning.quiz.otp.title',
    question: 'learning.quiz.otp.question',
    options: [
      'learning.quiz.otp.option1',
      'learning.quiz.otp.option2',
      'learning.quiz.otp.option3',
    ],
    explanation: 'learning.quiz.otp.explanation',
  },
  correct: 1,
};

const upi: QuizQuestion = {
  id: 'upi',
  keys: {
    title: 'learning.quiz.upi.title',
    question: 'learning.quiz.upi.question',
    options: [
      'learning.quiz.upi.option1',
      'learning.quiz.upi.option2',
      'learning.quiz.upi.option3',
    ],
    explanation: 'learning.quiz.upi.explanation',
  },
  correct: 0,
};

const fakeLink: QuizQuestion = {
  id: 'fakeLink',
  keys: {
    title: 'learning.quiz.fakeLink.title',
    question: 'learning.quiz.fakeLink.question',
    options: [
      'learning.quiz.fakeLink.option1',
      'learning.quiz.fakeLink.option2',
      'learning.quiz.fakeLink.option3',
    ],
    explanation: 'learning.quiz.fakeLink.explanation',
  },
  correct: 2,
};

const whatsapp: QuizQuestion = {
  id: 'whatsapp',
  keys: {
    title: 'learning.quiz.whatsapp.title',
    question: 'learning.quiz.whatsapp.question',
    options: [
      'learning.quiz.whatsapp.option1',
      'learning.quiz.whatsapp.option2',
      'learning.quiz.whatsapp.option3',
    ],
    explanation: 'learning.quiz.whatsapp.explanation',
  },
  correct: 1,
};

const browsing: QuizQuestion = {
  id: 'browsing',
  keys: {
    title: 'learning.quiz.browsing.title',
    question: 'learning.quiz.browsing.question',
    options: [
      'learning.quiz.browsing.option1',
      'learning.quiz.browsing.option2',
      'learning.quiz.browsing.option3',
    ],
    explanation: 'learning.quiz.browsing.explanation',
  },
  correct: 0,
};

const banking: QuizQuestion = {
  id: 'banking',
  keys: {
    title: 'learning.quiz.banking.title',
    question: 'learning.quiz.banking.question',
    options: [
      'learning.quiz.banking.option1',
      'learning.quiz.banking.option2',
      'learning.quiz.banking.option3',
    ],
    explanation: 'learning.quiz.banking.explanation',
  },
  correct: 1,
};

const contact: QuizQuestion = {
  id: 'contact',
  keys: {
    title: 'learning.quiz.contact.title',
    question: 'learning.quiz.contact.question',
    options: [
      'learning.quiz.contact.option1',
      'learning.quiz.contact.option2',
      'learning.quiz.contact.option3',
    ],
    explanation: 'learning.quiz.contact.explanation',
  },
  correct: 0,
};

const wifi: QuizQuestion = {
  id: 'wifi',
  keys: {
    title: 'learning.quiz.wifi.title',
    question: 'learning.quiz.wifi.question',
    options: [
      'learning.quiz.wifi.option1',
      'learning.quiz.wifi.option2',
      'learning.quiz.wifi.option3',
    ],
    explanation: 'learning.quiz.wifi.explanation',
  },
  correct: 0,
};

const government: QuizQuestion = {
  id: 'government',
  keys: {
    title: 'learning.quiz.government.title',
    question: 'learning.quiz.government.question',
    options: [
      'learning.quiz.government.option1',
      'learning.quiz.government.option2',
      'learning.quiz.government.option3',
    ],
    explanation: 'learning.quiz.government.explanation',
  },
  correct: 1,
};

/** Every authored question, addressable by id for topic-specific quizzes. */
export const QUESTION_BANK = {
  fraudCall,
  otp,
  upi,
  fakeLink,
  whatsapp,
  browsing,
  banking,
  contact,
  wifi,
  government,
} as const;

/** The general digital-safety quiz shown on the Practice tab. */
export const SAFETY_QUIZ: readonly QuizQuestion[] = [
  fraudCall,
  otp,
  upi,
  fakeLink,
  whatsapp,
  browsing,
  banking,
];
