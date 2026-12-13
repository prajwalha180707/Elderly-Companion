import { describe, expect, it } from 'vitest';
import { COURSE_QUIZZES, courseQuizFor } from '../features/learning/courseQuizzes';
import { SAFETY_QUIZ, QUESTION_BANK } from '../features/learning/quizBank';
import { translations } from '../i18n';

const PUBLISHED_COURSES = [
  'smartphone-basics',
  'whatsapp-mastery',
  'digital-payments-upi',
  'internet-safety-cybersecurity',
  'government-digital-services',
  'internet-browsing-basics',
  'banking-awareness',
  'video-calling-social-media',
] as const;

describe('course quizzes', () => {
  it('gives every published course a three-question quiz', () => {
    for (const slug of PUBLISHED_COURSES) {
      const quiz = courseQuizFor(slug);
      expect(quiz, slug).not.toBeNull();
      expect(quiz, slug).toHaveLength(3);
      const ids = quiz?.map((question) => question.id);
      expect(new Set(ids).size, slug).toBe(3);
    }
    expect(Object.keys(COURSE_QUIZZES).sort()).toEqual([...PUBLISHED_COURSES].sort());
  });

  it('keeps every correct answer within the three options', () => {
    for (const question of Object.values(QUESTION_BANK)) {
      expect(question.correct).toBeGreaterThanOrEqual(0);
      expect(question.correct).toBeLessThanOrEqual(2);
      expect(question.keys.options).toHaveLength(3);
    }
    expect(SAFETY_QUIZ.length).toBeGreaterThan(0);
  });

  it('has a title, question, three options and an explanation in every language', () => {
    for (const language of ['en', 'hi', 'kn'] as const) {
      const dictionary = translations[language];
      for (const question of Object.values(QUESTION_BANK)) {
        const keys = [
          question.keys.title,
          question.keys.question,
          ...question.keys.options,
          question.keys.explanation,
        ];
        for (const key of keys) {
          expect(dictionary[key], `${language} ${key}`).toBeTruthy();
        }
      }
    }
  });
});
