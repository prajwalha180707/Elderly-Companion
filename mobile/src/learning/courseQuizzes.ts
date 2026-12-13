export type QuizQuestion = {
  id: string;
  correct: number;
};

/**
 * Every authored practice question, addressable by id.
 *
 * The question text lives in the translation files under
 * `learn.quiz.questions.<id>`, so adding a language automatically covers the
 * whole bank.
 */
export const QUESTION_BANK = {
  fraudCall: { id: 'fraudCall', correct: 2 },
  otp: { id: 'otp', correct: 1 },
  upi: { id: 'upi', correct: 0 },
  fakeLink: { id: 'fakeLink', correct: 2 },
  whatsapp: { id: 'whatsapp', correct: 1 },
  browsing: { id: 'browsing', correct: 0 },
  banking: { id: 'banking', correct: 1 },
  contact: { id: 'contact', correct: 0 },
  wifi: { id: 'wifi', correct: 0 },
  government: { id: 'government', correct: 1 },
} as const satisfies Record<string, QuizQuestion>;

/** The general digital-safety quiz opened from the Learn screen. */
export const SAFETY_QUIZ: readonly QuizQuestion[] = [
  QUESTION_BANK.fraudCall,
  QUESTION_BANK.otp,
  QUESTION_BANK.upi,
  QUESTION_BANK.fakeLink,
  QUESTION_BANK.whatsapp,
  QUESTION_BANK.browsing,
  QUESTION_BANK.banking,
];

/**
 * A short quiz per published course, drawn from the skills that course teaches.
 * Courses without an entry simply do not show a course quiz.
 */
export const COURSE_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  'smartphone-basics': [QUESTION_BANK.contact, QUESTION_BANK.wifi, QUESTION_BANK.browsing],
  'whatsapp-mastery': [QUESTION_BANK.whatsapp, QUESTION_BANK.contact, QUESTION_BANK.otp],
  'digital-payments-upi': [QUESTION_BANK.upi, QUESTION_BANK.banking, QUESTION_BANK.otp],
  'internet-safety-cybersecurity': [
    QUESTION_BANK.fraudCall,
    QUESTION_BANK.otp,
    QUESTION_BANK.fakeLink,
  ],
  'government-digital-services': [
    QUESTION_BANK.government,
    QUESTION_BANK.fakeLink,
    QUESTION_BANK.browsing,
  ],
  'internet-browsing-basics': [
    QUESTION_BANK.browsing,
    QUESTION_BANK.fakeLink,
    QUESTION_BANK.government,
  ],
  'banking-awareness': [QUESTION_BANK.banking, QUESTION_BANK.otp, QUESTION_BANK.upi],
  'video-calling-social-media': [
    QUESTION_BANK.whatsapp,
    QUESTION_BANK.contact,
    QUESTION_BANK.fraudCall,
  ],
};

export function courseQuizFor(slug: string | undefined): readonly QuizQuestion[] | null {
  if (!slug) return null;
  return COURSE_QUIZZES[slug] ?? null;
}
