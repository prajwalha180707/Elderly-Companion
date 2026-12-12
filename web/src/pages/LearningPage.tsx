import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormNotice } from '../components/ui/FormNotice';
import { BookIcon } from '../components/ui/icons';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionCard } from '../components/ui/SectionCard';
import {
  PracticeProgressPanel,
  PracticeZone,
} from '../features/practice/PracticeZone';
import { usePracticeProgress } from '../features/practice/usePracticeProgress';
import { QuestionPractice } from '../features/learning/QuestionPractice';
import { LearningProgressDashboard } from '../features/learning/LearningProgressDashboard';
import { useLearningProgress } from '../features/learning/useLearningProgress';
import {
  BuildingIcon,
  ChatIcon,
  DocumentIcon,
  GlobeIcon,
  PhoneIcon,
  ShieldIcon,
  WalletIcon,
} from '../components/ui/icons';
import { useTranslation } from '../hooks/useTranslation';
import type { TranslationKey } from '../i18n';
import {
  listLearningCategories,
  listLearningCourses,
  listLearningLessons,
  type LearningCategory,
  type LearningCourse,
  type LearningLesson,
} from '../features/learning/api';

type LearningTab = 'learn' | 'practice' | 'progress';

const TABS: readonly { id: LearningTab; labelKey: TranslationKey }[] = [
  { id: 'learn', labelKey: 'learning.tabLearn' },
  { id: 'practice', labelKey: 'learning.tabPractice' },
  { id: 'progress', labelKey: 'learning.tabProgress' },
];

const CATEGORY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'smartphone-basics': PhoneIcon,
  'whatsapp-communication': ChatIcon,
  'internet-browsing': GlobeIcon,
  'online-safety': ShieldIcon,
  'digital-payments': WalletIcon,
  'banking-awareness': BuildingIcon,
  'government-services': DocumentIcon,
  'video-calling-social-media': ChatIcon,
};

export function LearningPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialTab: LearningTab =
    searchParams.get('tab') === 'practice' ? 'practice' : 'learn';
  const [tab, setTab] = useState<LearningTab>(initialTab);
  const [continueCourseId, setContinueCourseId] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { progress, markStarted, markCompleted, reset } = usePracticeProgress();
  const learningProgress = useLearningProgress();

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    const nextTab = TABS[nextIndex];
    if (nextTab) {
      setTab(nextTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <>
      <PageHeader
        title={t('nav.learning')}
        description={t('page.learning.description')}
      />

      <div
        role="tablist"
        aria-label={t('learning.tabsLabel')}
        className="mb-6 flex flex-wrap gap-2 border-b-2 border-line pb-3"
      >
        {TABS.map((item, index) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`learning-tab-${item.id}`}
              aria-selected={active}
              aria-controls={`learning-panel-${item.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={
                active
                  ? 'min-h-14 rounded-control border-2 border-brand bg-brand px-5 py-3 text-lg font-semibold text-brand-ink'
                  : 'min-h-14 rounded-control border-2 border-line bg-surface px-5 py-3 text-lg font-semibold text-ink hover:bg-brand-soft'
              }
            >
              {t(item.labelKey)}
            </button>
          );
        })}
      </div>

      {tab === 'learn' ? (
        <div
          role="tabpanel"
          id="learning-panel-learn"
          aria-labelledby="learning-tab-learn"
        >
          <LearnPanel progress={learningProgress} requestedCourseId={continueCourseId} />
        </div>
      ) : null}

      {tab === 'practice' ? (
        <div
          role="tabpanel"
          id="learning-panel-practice"
          aria-labelledby="learning-tab-practice"
        >
          <PracticeZone
            progress={progress}
            onStarted={markStarted}
            onCompleted={markCompleted}
            onReset={reset}
          />
          <div className="mt-8 rounded-card border-2 border-line bg-surface p-6">
            <QuestionPractice
              scores={learningProgress.practiceScores}
              saving={learningProgress.savingKey === 'quiz'}
              actionError={learningProgress.actionError}
              onSaveScore={learningProgress.saveScore}
            />
          </div>
        </div>
      ) : null}

      {tab === 'progress' ? (
        <div
          role="tabpanel"
          id="learning-panel-progress"
          aria-labelledby="learning-tab-progress"
        >
          <LearningProgressDashboard
            startedCourseIds={learningProgress.startedCourseIds}
            completedLessonIds={learningProgress.completedLessonIds}
            practiceScores={learningProgress.practiceScores}
            lastCourseId={learningProgress.lastCourseId}
            loading={learningProgress.loading}
            loadError={learningProgress.loadError}
            onRetry={learningProgress.reload}
            onContinue={(courseId) => {
              setContinueCourseId(courseId);
              setTab('learn');
            }}
          />
          <div className="mt-4">
            <PracticeProgressPanel progress={progress} onReset={reset} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function LearnPanel({
  progress,
  requestedCourseId,
}: {
  progress: ReturnType<typeof useLearningProgress>;
  requestedCourseId: string | null;
}) {
  const { t, language } = useTranslation();
  const [categories, setCategories] = useState<LearningCategory[]>([]);
  const [courses, setCourses] = useState<LearningCourse[]>([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState(false);
  const [catalogueRetry, setCatalogueRetry] = useState(0);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<LearningLesson[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [lessonsError, setLessonsError] = useState(false);
  const [lessonsRetry, setLessonsRetry] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setCatalogueLoading(true);
    setCatalogueError(false);
    setCategories([]);
    setCourses([]);
    void Promise.all([
      listLearningCategories(language),
      listLearningCourses(language),
    ])
      .then(([nextCategories, nextCourses]) => {
        if (active) {
          setCategories(nextCategories);
          setCourses(nextCourses);
          setSelectedCourseId((current) =>
            current && nextCourses.some((course) => course.id === current)
              ? current
              : nextCourses.find((course) => course.id === progress.lastCourseId)?.id
                ?? nextCourses[0]?.id
                ?? null,
          );
        }
      })
      .catch(() => {
        if (active) {
          setCatalogueError(true);
        }
      })
      .finally(() => {
        if (active) {
          setCatalogueLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [language, catalogueRetry, progress.lastCourseId]);

  const selectedCourse = courses.find((course) => course.id === selectedCourseId);
  const visibleCourses = selectedCategoryId
    ? courses.filter((course) => course.category_id === selectedCategoryId)
    : courses;

  useEffect(() => {
    if (requestedCourseId && courses.some((course) => course.id === requestedCourseId)) {
      setSelectedCourseId(requestedCourseId);
    }
  }, [courses, requestedCourseId]);

  useEffect(() => {
    if (!selectedCourse) {
      setLessons([]);
      setSelectedLessonId(null);
      setLessonsLoading(false);
      setLessonsError(false);
      return;
    }

    let active = true;
    setLessonsLoading(true);
    setLessonsError(false);
    setLessons([]);
    setSelectedLessonId(null);
    void listLearningLessons(selectedCourse.id, language)
      .then((nextLessons) => {
        if (active) {
          setLessons(nextLessons);
          setSelectedLessonId(nextLessons[0]?.id ?? null);
        }
      })
      .catch(() => {
        if (active) {
          setLessonsError(true);
        }
      })
      .finally(() => {
        if (active) {
          setLessonsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedCourse, language, lessonsRetry]);

  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId);
  return (
    <div className="flex flex-col gap-8">
      {catalogueLoading ? (
        <p role="status" aria-live="polite" className="text-lg font-semibold text-ink">
          {t('learning.catalogueLoading')}
        </p>
      ) : null}
      {catalogueError ? (
        <FormNotice tone="error" title={t('learning.catalogueErrorTitle')}>
          <p>{t('learning.catalogueError')}</p>
          <Button
            className="mt-4"
            variant="secondary"
            onClick={() => setCatalogueRetry((count) => count + 1)}
          >
            {t('learning.retry')}
          </Button>
        </FormNotice>
      ) : null}
      {progress.loadError ? (
        <FormNotice tone="error" title={t('learning.progressError')}>
          <Button variant="secondary" onClick={progress.reload}>{t('learning.retry')}</Button>
        </FormNotice>
      ) : null}

      <section aria-labelledby="topics-heading">
        <h2 id="topics-heading" className="text-2xl font-bold text-ink">
          {t('learning.categoriesTitle')}
        </h2>
        {!catalogueLoading && !catalogueError && categories.length === 0 ? (
          <p className="mt-4 rounded-card border-2 border-line bg-surface p-5 text-lg text-muted">
            {t('learning.categoriesEmpty')}
          </p>
        ) : null}
        {categories.length > 0 ? (
          <ul className="mt-4 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <Card
                  title={category.title}
                  icon={(() => {
                    const Icon = CATEGORY_ICONS[category.slug] ?? BookIcon;
                    return <Icon className="h-7 w-7" />;
                  })()}
                  footer={
                    <Button
                      variant="secondary"
                      fullWidth
                      aria-pressed={selectedCategoryId === category.id}
                      onClick={() => {
                        setSelectedCategoryId(category.id);
                        const firstCourse = courses.find((course) => course.category_id === category.id);
                        setSelectedCourseId(firstCourse?.id ?? null);
                      }}
                    >
                      {category.course_count > 0
                        ? t('learning.exploreCategory')
                        : t('learning.exploreComingSoon')}
                    </Button>
                  }
                >
                  {category.description ? <p>{category.description}</p> : null}
                  <p className="mt-3 text-base font-semibold text-ink">
                    {t('learning.categoryCourseCount', { count: category.course_count })}
                  </p>
                  <p className="text-base text-muted">
                    {t('learning.categoryLessonCount', { count: category.lesson_count })}
                  </p>
                  {category.is_fallback ? (
                    <p className="mt-3 text-sm font-semibold text-muted">
                      {category.resolved_locale === 'en'
                        ? t('learning.fallbackEnglish')
                        : t('learning.fallbackCanonical')}
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="courses-heading">
        <h2 id="courses-heading" className="text-2xl font-bold text-ink">
          {t('learning.coursesTitle')}
        </h2>
        {!catalogueLoading && !catalogueError && courses.length === 0 ? (
          <p className="mt-4 rounded-card border-2 border-line bg-surface p-5 text-lg text-muted">
            {t('learning.coursesEmpty')}
          </p>
        ) : null}
        {!catalogueLoading && !catalogueError && selectedCategoryId && visibleCourses.length === 0 ? (
          <p className="mt-4 rounded-card border-2 border-line bg-surface p-5 text-lg text-muted">
            {t('learning.noCoursesForTopic')}
          </p>
        ) : null}
        {selectedCategoryId ? (
          <Button
            className="mt-3"
            variant="quiet"
            onClick={() => setSelectedCategoryId(null)}
          >
            {t('learning.showAllCourses')}
          </Button>
        ) : null}
        {visibleCourses.length > 0 ? (
          <ul className="mt-4 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCourses.map((course) => (
              <li key={course.id}>
                <Card
                  title={course.title}
                  icon={<BookIcon className="h-7 w-7" />}
                  footer={
                    <Button
                      variant={course.id === selectedCourse?.id ? 'primary' : 'secondary'}
                      fullWidth
                      aria-pressed={course.id === selectedCourse?.id}
                      disabled={
                        progress.loading
                        || progress.loadError
                        || progress.savingKey === `course:${course.id}`
                      }
                      onClick={() => {
                        void progress.markCourseStarted(course.id).then((saved) => {
                          if (saved) setSelectedCourseId(course.id);
                        });
                      }}
                    >
                      {course.id === selectedCourse?.id
                        ? t('learning.selectedCourse')
                        : progress.startedCourseIds.includes(course.id)
                          ? t('learning.continueCourse')
                          : t('learning.startLearning')}
                    </Button>
                  }
                >
                  {course.description ? <p>{course.description}</p> : null}
                  {course.level ? (
                    <p className="mt-2 font-semibold text-ink">
                      {t('learning.courseLevel')}: {courseLevelLabel(course.level, t)}
                    </p>
                  ) : null}
                  {course.is_fallback ? (
                    <p className="mt-3 text-sm font-semibold text-muted">
                      {course.resolved_locale === 'en'
                        ? t('learning.fallbackEnglish')
                        : t('learning.fallbackCanonical')}
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {progress.actionError ? (
        <p role="alert" className="text-base text-danger">
          {t('learning.progressSaveError')}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
        <SectionCard
          title={selectedCourse?.title ?? t('learning.courseDetails')}
          description={selectedCourse?.description ?? t('learning.chooseCourse')}
          icon={<BookIcon className="h-6 w-6" />}
          tone="brand"
        >
          {selectedCourse?.is_fallback ? (
            <p className="mb-4 text-sm font-semibold text-muted">
              {selectedCourse.resolved_locale === 'en'
                ? t('learning.fallbackEnglish')
                : t('learning.fallbackCanonical')}
            </p>
          ) : null}
          <h3 className="text-xl font-bold text-ink">{t('learning.lessonsTitle')}</h3>
          {lessonsLoading ? (
            <p role="status" aria-live="polite" className="mt-3 text-lg text-ink">
              {t('learning.lessonsLoading')}
            </p>
          ) : null}
          {lessonsError ? (
            <FormNotice className="mt-3" tone="error" title={t('learning.lessonsErrorTitle')}>
              <p>{t('learning.lessonsError')}</p>
              <Button
                className="mt-4"
                variant="secondary"
                onClick={() => setLessonsRetry((count) => count + 1)}
              >
                {t('learning.retry')}
              </Button>
            </FormNotice>
          ) : null}
          {!lessonsLoading && !lessonsError && selectedCourse && lessons.length === 0 ? (
            <p className="mt-3 rounded-control border-2 border-line bg-surface p-4 text-base text-muted">
              {t('learning.lessonsEmpty')}
            </p>
          ) : null}
          {lessons.length > 0 ? (
            <ul className="mt-3 flex list-none flex-col gap-2 p-0">
              {lessons.map((lesson) => (
                <li key={lesson.id}>
                  <button
                    type="button"
                    aria-pressed={lesson.id === selectedLesson?.id}
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className="min-h-14 w-full rounded-control border-2 border-line bg-surface px-4 py-3 text-left text-lg font-semibold text-ink hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft"
                  >
                    {lesson.title}
                  </button>
                  {lesson.is_fallback ? (
                    <p className="px-2 pt-2 text-sm font-semibold text-muted">
                      {lesson.resolved_locale === 'en'
                        ? t('learning.fallbackEnglish')
                        : t('learning.fallbackCanonical')}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {selectedLesson ? (
            <article className="mt-5 rounded-card border-2 border-line bg-surface p-5" aria-live="polite">
              <h4 className="text-xl font-bold text-ink">{selectedLesson.title}</h4>
              {selectedLesson.summary ? (
                <p className="mt-2 text-base font-semibold text-muted">{selectedLesson.summary}</p>
              ) : null}
              <p className="mt-2 text-sm text-muted">
                {t('learning.lessonDuration')}: {selectedLesson.estimated_minutes} {t('learning.minutes')}
              </p>
              {selectedLesson.is_fallback ? (
                <p className="mt-3 text-sm font-semibold text-muted">
                  {selectedLesson.resolved_locale === 'en'
                    ? t('learning.fallbackEnglish')
                    : t('learning.fallbackCanonical')}
                </p>
              ) : null}
              <div className="mt-4 whitespace-pre-wrap text-lg leading-relaxed text-ink">
                {selectedLesson.content}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  disabled={lessons.findIndex((lesson) => lesson.id === selectedLesson.id) <= 0}
                  onClick={() => {
                    const index = lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
                    setSelectedLessonId(lessons[index - 1]?.id ?? selectedLesson.id);
                  }}
                >
                  {t('learning.previousLesson')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={lessons.findIndex((lesson) => lesson.id === selectedLesson.id) >= lessons.length - 1}
                  onClick={() => {
                    const index = lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
                    setSelectedLessonId(lessons[index + 1]?.id ?? selectedLesson.id);
                  }}
                >
                  {t('learning.nextLesson')}
                </Button>
                <Button
                  disabled={
                    progress.completedLessonIds.includes(selectedLesson.id)
                    || progress.savingKey === `lesson:${selectedLesson.id}`
                  }
                  onClick={() => { void progress.markLessonCompleted(selectedLesson.id); }}
                >
                  {progress.completedLessonIds.includes(selectedLesson.id)
                    ? t('learning.completed')
                    : progress.savingKey === `lesson:${selectedLesson.id}`
                      ? t('learning.savingProgress')
                      : t('learning.markComplete')}
                </Button>
              </div>
            </article>
          ) : null}
        </SectionCard>
      </div>
    </div>
  );
}

function courseLevelLabel(level: string, t: ReturnType<typeof useTranslation>['t']): string {
  const keys = {
    beginner: 'learning.levelBeginner',
    intermediate: 'learning.levelIntermediate',
    advanced: 'learning.levelAdvanced',
  } as const;
  return level in keys ? t(keys[level as keyof typeof keys]) : level;
}
