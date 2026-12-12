import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormNotice } from '../../components/ui/FormNotice';
import { useTranslation } from '../../hooks/useTranslation';
import type { LearningCourse, LearningLesson } from './api';
import { listLearningCourses, listLearningLessons } from './api';
import type { LearningPracticeScore } from './useLearningProgress';

type CatalogueState = {
  courses: LearningCourse[];
  lessons: LearningLesson[];
};

export function LearningProgressDashboard({
  startedCourseIds,
  completedLessonIds,
  practiceScores,
  lastCourseId,
  loading,
  loadError,
  onRetry,
  onContinue,
}: {
  startedCourseIds: string[];
  completedLessonIds: string[];
  practiceScores: LearningPracticeScore[];
  lastCourseId: string | null;
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  onContinue: (courseId: string) => void;
}) {
  const { t, language } = useTranslation();
  const [catalogue, setCatalogue] = useState<CatalogueState>({ courses: [], lessons: [] });
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setCatalogueLoading(true);
    setCatalogueError(false);
    void listLearningCourses(language)
      .then(async (courses) => {
        const lessonGroups = await Promise.all(
          courses.map((course) => listLearningLessons(course.id, language)),
        );
        if (active) {
          setCatalogue({
            courses,
            lessons: lessonGroups.flat(),
          });
        }
      })
      .catch(() => {
        if (active) setCatalogueError(true);
      })
      .finally(() => {
        if (active) setCatalogueLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language, retryCount]);

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const completedCount = catalogue.lessons.filter((lesson) => completedSet.has(lesson.id)).length;
  const completionPercent = catalogue.lessons.length > 0
    ? Math.round((completedCount / catalogue.lessons.length) * 100)
    : 0;
  const completedCourses = catalogue.courses.filter((course) => {
    const courseLessons = catalogue.lessons.filter((lesson) => lesson.course_id === course.id);
    return courseLessons.length > 0 && courseLessons.every((lesson) => completedSet.has(lesson.id));
  });
  const continueCourse = catalogue.courses.find((course) => course.id === lastCourseId)
    ?? catalogue.courses[0];
  const busy = loading || catalogueLoading;

  return (
    <section aria-labelledby="learning-progress-heading" className="flex flex-col gap-5">
      <div>
        <h2 id="learning-progress-heading" className="text-2xl font-bold text-ink">
          {t('learning.progressTitle')}
        </h2>
        <p className="mt-2 text-base text-muted">{t('learning.progressDescription')}</p>
      </div>

      {busy ? <p role="status">{t('learning.progressLoading')}</p> : null}
      {loadError ? (
        <FormNotice tone="error" title={t('learning.progressError')}>
          <Button variant="secondary" onClick={onRetry}>{t('learning.retry')}</Button>
        </FormNotice>
      ) : null}
      {catalogueError ? (
        <FormNotice tone="error" title={t('learning.progressCatalogueError')}>
          <Button
            variant="secondary"
            onClick={() => setRetryCount((current) => current + 1)}
          >
            {t('learning.retry')}
          </Button>
        </FormNotice>
      ) : null}

      {!busy && !loadError && !catalogueError ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-card border-2 border-line bg-surface p-4">
              <dt className="text-base text-muted">{t('learning.coursesStarted')}</dt>
              <dd className="mt-1 text-2xl font-bold text-ink">{startedCourseIds.length}</dd>
            </div>
            <div className="rounded-card border-2 border-line bg-surface p-4">
              <dt className="text-base text-muted">{t('learning.lessonsCompleted')}</dt>
              <dd className="mt-1 text-2xl font-bold text-ink">
                {completedCount} / {catalogue.lessons.length}
              </dd>
            </div>
            <div className="rounded-card border-2 border-line bg-surface p-4">
              <dt className="text-base text-muted">{t('learning.coursesCompleted')}</dt>
              <dd className="mt-1 text-2xl font-bold text-ink">{completedCourses.length}</dd>
            </div>
            <div className="rounded-card border-2 border-line bg-surface p-4">
              <dt className="text-base text-muted">{t('learning.overallProgress')}</dt>
              <dd className="mt-1 text-2xl font-bold text-ink">{completionPercent}%</dd>
            </div>
          </dl>

          <div>
            <p className="text-base font-semibold text-ink">{t('learning.overallProgress')}</p>
            <progress
              aria-label={t('learning.overallProgress')}
              className="mt-2 h-4 w-full accent-brand"
              max={100}
              value={completionPercent}
            />
          </div>

          {completedCourses.length > 0 ? (
            <div>
              <h3 className="text-lg font-bold text-ink">{t('learning.completedCourses')}</h3>
              <ul className="mt-2 list-disc pl-6 text-base text-ink">
                {completedCourses.map((course) => <li key={course.id}>{course.title}</li>)}
              </ul>
            </div>
          ) : null}

          {practiceScores.length > 0 ? (
            <div>
              <h3 className="text-lg font-bold text-ink">{t('learning.practiceScores')}</h3>
              <ul className="mt-2 list-disc pl-6 text-base text-ink">
                {practiceScores.slice(0, 5).map((score) => (
                  <li key={score.id}>
                    {t('learning.practiceScore', { score: score.score })}
                    {' · '}
                    {new Date(score.completedAt).toLocaleDateString(language)}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-base text-muted">{t('learning.noPracticeScores')}</p>
          )}

          <Button
            disabled={!continueCourse}
            onClick={() => {
              if (continueCourse) onContinue(continueCourse.id);
            }}
          >
            {t('learning.continueLearning')}
          </Button>
        </>
      ) : null}
    </section>
  );
}
