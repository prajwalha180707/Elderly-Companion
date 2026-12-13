import { QUESTION_BANK, type QuizQuestion } from './quizBank';

/**
 * A short quiz for each published course.
 *
 * Every question is drawn from skills taught in that course's lessons, so the
 * practice reinforces what the person just read instead of testing unrelated
 * safety facts. Courses without an entry simply do not show a quiz.
 */
export const COURSE_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  'smartphone-basics': [
    QUESTION_BANK.contact,
    QUESTION_BANK.wifi,
    QUESTION_BANK.browsing,
  ],
  'whatsapp-mastery': [
    QUESTION_BANK.whatsapp,
    QUESTION_BANK.contact,
    QUESTION_BANK.otp,
  ],
  'digital-payments-upi': [
    QUESTION_BANK.upi,
    QUESTION_BANK.banking,
    QUESTION_BANK.otp,
  ],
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
  'banking-awareness': [
    QUESTION_BANK.banking,
    QUESTION_BANK.otp,
    QUESTION_BANK.upi,
  ],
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
