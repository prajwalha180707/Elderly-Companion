import { useId, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormNotice } from '../../components/ui/FormNotice';
import { useTranslation } from '../../hooks/useTranslation';
import type { TranslationKey } from '../../i18n';
import type { LearningPracticeScore } from './useLearningProgress';
import { SAFETY_QUIZ, type QuizQuestion } from './quizBank';

export type { QuizQuestion } from './quizBank';

export function QuestionPractice({
  questions = SAFETY_QUIZ,
  titleKey = 'learning.quiz.title',
  disclaimerKey = 'learning.quiz.disclaimer',
  scores,
  saving,
  actionError,
  onSaveScore,
}: {
  questions?: readonly QuizQuestion[];
  titleKey?: TranslationKey;
  disclaimerKey?: TranslationKey;
  scores: LearningPracticeScore[];
  saving: boolean;
  actionError: boolean;
  onSaveScore: (score: number) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const autoId = useId();
  const titleId = `${autoId}-title`;
  const resultId = `${autoId}-result`;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const [saveError, setSaveError] = useState(false);
  const question = questions[index] ?? questions[0];
  const answer = answers[index];
  const isCorrect = answer === question?.correct;
  const correctCount = questions.filter(
    (item, questionIndex) => answers[questionIndex] === item.correct,
  ).length;

  if (!question) {
    return null;
  }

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
    if (index < questions.length - 1) {
      setIndex((current) => current + 1);
      return;
    }

    const score = Math.round((correctCount / questions.length) * 100);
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
      <section aria-labelledby={resultId} className="flex flex-col gap-4">
        <h3 id={resultId} className="text-xl font-bold text-ink">
          {t('learning.quiz.resultTitle')}
        </h3>
        <p role="status" className="text-lg font-semibold text-ink">
          {t('learning.quiz.result', {
            correct: correctCount,
            total: questions.length,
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
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div>
        <h3 id={titleId} className="text-xl font-bold text-ink">
          {t(titleKey)}
        </h3>
        <p className="mt-1 text-base text-muted">{t(disclaimerKey)}</p>
      </div>
      <p className="text-base font-semibold text-muted">
        {t('learning.quiz.questionNumber', {
          current: index + 1,
          total: questions.length,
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
              name={`${autoId}-question-${index}`}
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
          : index === questions.length - 1
            ? t('learning.quiz.finish')
            : t('learning.quiz.next')}
      </Button>
    </section>
  );
}
