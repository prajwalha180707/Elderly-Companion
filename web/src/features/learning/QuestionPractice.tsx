import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormNotice } from '../../components/ui/FormNotice';
import { useTranslation } from '../../hooks/useTranslation';
import type { TranslationKey } from '../../i18n';
import type { LearningPracticeScore } from './useLearningProgress';

const QUESTIONS = [
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
] as const satisfies readonly {
  keys: {
    title: TranslationKey;
    question: TranslationKey;
    options: readonly [TranslationKey, TranslationKey, TranslationKey];
    explanation: TranslationKey;
  };
  correct: number;
}[];

export function QuestionPractice({
  scores,
  saving,
  actionError,
  onSaveScore,
}: {
  scores: LearningPracticeScore[];
  saving: boolean;
  actionError: boolean;
  onSaveScore: (score: number) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const [saveError, setSaveError] = useState(false);
  const question = QUESTIONS[index] ?? QUESTIONS[0];
  const answer = answers[index];
  const isCorrect = answer === question.correct;
  const correctCount = QUESTIONS.filter(
    (item, questionIndex) => answers[questionIndex] === item.correct,
  ).length;

  function chooseAnswer(optionIndex: number) {
    setAnswers((current) => {
      const next = [...current];
      next[index] = optionIndex;
      return next;
    });
    setSaveError(false);
  }

  async function advance() {
    if (answer === undefined || saving) return;
    if (index < QUESTIONS.length - 1) {
      setIndex((current) => current + 1);
      return;
    }

    const score = Math.round((correctCount / QUESTIONS.length) * 100);
    setSaveError(false);
    if (await onSaveScore(score)) setResult(score);
    else setSaveError(true);
  }

  function retry() {
    setIndex(0);
    setAnswers([]);
    setResult(null);
    setSaveError(false);
  }

  if (result !== null) {
    return (
      <section aria-labelledby="learning-quiz-result" className="flex flex-col gap-4">
        <h3 id="learning-quiz-result" className="text-xl font-bold text-ink">
          {t('learning.quiz.resultTitle')}
        </h3>
        <p role="status" className="text-lg font-semibold text-ink">
          {t('learning.quiz.result', {
            correct: correctCount,
            total: QUESTIONS.length,
            score: result,
          })}
        </p>
        {scores.length > 0 ? (
          <p className="text-base text-muted">
            {t('learning.quiz.latestScore', { score: scores[0]?.score ?? result })}
          </p>
        ) : null}
        <Button variant="secondary" onClick={retry}>
          {t('learning.quiz.retry')}
        </Button>
      </section>
    );
  }

  return (
    <section aria-labelledby="learning-quiz-title" className="flex flex-col gap-4">
      <div>
        <h3 id="learning-quiz-title" className="text-xl font-bold text-ink">
          {t('learning.quiz.title')}
        </h3>
        <p className="mt-1 text-base text-muted">{t('learning.quiz.disclaimer')}</p>
      </div>
      <p className="text-base font-semibold text-muted">
        {t('learning.quiz.questionNumber', {
          current: index + 1,
          total: QUESTIONS.length,
        })}
      </p>
      <p className="text-lg font-bold text-ink">{t(question.keys.title)}</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t(question.keys.question)}</legend>
        <p className="text-lg text-ink">{t(question.keys.question)}</p>
        {question.keys.options.map((optionKey, optionIndex) => (
          <label
            key={optionKey}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 border-line bg-surface px-4 py-3 text-base font-semibold text-ink has-[:checked]:border-brand has-[:checked]:bg-brand-soft"
          >
            <input
              type="radio"
              name={`learning-quiz-${index}`}
              checked={answer === optionIndex}
              onChange={() => chooseAnswer(optionIndex)}
              className="h-5 w-5 accent-accent"
            />
            <span>{t(optionKey)}</span>
          </label>
        ))}
      </fieldset>

      {answer !== undefined ? (
        <FormNotice
          tone={isCorrect ? 'success' : 'error'}
          title={t(isCorrect ? 'common.correct' : 'common.tryAgain')}
        >
          <p>{t(question.keys.explanation)}</p>
        </FormNotice>
      ) : null}
      {saveError || actionError ? (
        <FormNotice tone="error" title={t('learning.quiz.saveError')}>
          <p>{t('learning.quiz.saveErrorText')}</p>
        </FormNotice>
      ) : null}
      <Button disabled={answer === undefined || saving} onClick={() => void advance()}>
        {saving
          ? t('learning.quiz.saving')
          : index === QUESTIONS.length - 1
            ? t('learning.quiz.finish')
            : t('learning.quiz.next')}
      </Button>
    </section>
  );
}
