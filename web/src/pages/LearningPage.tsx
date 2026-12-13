import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormNotice } from '../components/ui/FormNotice';
import { BookIcon, SpeakerIcon } from '../components/ui/icons';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionCard } from '../components/ui/SectionCard';
import {
  PracticeProgressPanel,
  PracticeZone,
} from '../features/practice/PracticeZone';
import { usePracticeProgress } from '../features/practice/usePracticeProgress';
import { QuestionPractice } from '../features/learning/QuestionPractice';
import { courseQuizFor } from '../features/learning/courseQuizzes';
import { LearningProgressDashboard } from '../features/learning/LearningProgressDashboard';
import { useLearningProgress } from '../features/learning/useLearningProgress';
import { LessonStepIllustration } from '../features/learning/LessonStepIllustration';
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
import { cn } from '../styles/cn';
import {
  listLearningCategories,
  listLearningCourses,
  listLearningLessons,
  listLessonResources,
  type LearningCategory,
  type LearningCourse,
  type LearningLesson,
  type LearningResource,
} from '../features/learning/api';
import {
  pauseLessonSpeech,
  playLessonSpeech,
  resumeLessonSpeech,
  stopLessonSpeech,
  type LessonSpeechState,
} from '../services/speech';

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

/**
 * Bring a freshly selected section into view. The optional call keeps jsdom
 * (which does not implement scrolling) and older browsers safe.
 */
function scrollToId(id: string) {
  if (typeof document === 'undefined') return;
  document.getElementById(id)?.scrollIntoView?.({ block: 'start' });
}

function tabFromParams(value: string | null): LearningTab {
  return value === 'practice' || value === 'progress' ? value : 'learn';
}

export function LearningPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  // The tab lives in the URL so a refresh (or the browser Back button) keeps
  // the person on the same section.
  const tab = tabFromParams(searchParams.get('tab'));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { progress, markStarted, markCompleted, reset } = usePracticeProgress();
  const learningProgress = useLearningProgress();

  function changeTab(next: LearningTab) {
    const params = new URLSearchParams(searchParams);
    if (next === 'learn') {
      params.delete('tab');
    } else {
      params.set('tab', next);
    }
    setSearchParams(params);
  }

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
      changeTab(nextTab.id);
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
              onClick={() => changeTab(item.id)}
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
          <LearnPanel progress={learningProgress} />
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
              const params = new URLSearchParams(searchParams);
              params.set('tab', 'learn');
              params.set('course', courseId);
              params.delete('lesson');
              params.delete('topic');
              setSearchParams(params);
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
}: {
  progress: ReturnType<typeof useLearningProgress>;
}) {
  const { t, language } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  // `topic`, `course` and `lesson` are the single source of truth for the
  // selected learning state. Keeping them in the URL means a refresh restores
  // exactly the same lesson instead of silently jumping back to the start.
  const topicId = searchParams.get('topic');
  const courseParam = searchParams.get('course');
  const lessonParam = searchParams.get('lesson');

  const [categories, setCategories] = useState<LearningCategory[]>([]);
  const [courses, setCourses] = useState<LearningCourse[]>([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState(false);
  const [catalogueRetry, setCatalogueRetry] = useState(0);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(courseParam);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(lessonParam);
  const [lessons, setLessons] = useState<LearningLesson[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [lessonsError, setLessonsError] = useState(false);
  const [lessonsRetry, setLessonsRetry] = useState(0);
  const [lessonResources, setLessonResources] = useState<LearningResource[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [resourcesError, setResourcesError] = useState(false);
  const [speechState, setSpeechState] = useState<LessonSpeechState>('stopped');
  const resourceRequest = useRef(0);

  function updateSelection(next: {
    topic?: string | null;
    course?: string | null;
    lesson?: string | null;
  }) {
    const params = new URLSearchParams(searchParams);
    if (next.topic !== undefined) {
      if (next.topic) params.set('topic', next.topic);
      else params.delete('topic');
    }
    if (next.course !== undefined) {
      if (next.course) params.set('course', next.course);
      else params.delete('course');
    }
    if (next.lesson !== undefined) {
      if (next.lesson) params.set('lesson', next.lesson);
      else params.delete('lesson');
    }
    setSearchParams(params);
  }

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
        if (!active) {
          return;
        }
        setCategories(nextCategories);
        setCourses(nextCourses);
        setSelectedCourseId((current) =>
          current && nextCourses.some((course) => course.id === current)
            ? current
            : nextCourses[0]?.id ?? null,
        );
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
  }, [language, catalogueRetry]);

  // A `course` in the URL (from a link, a refresh, or Back/Forward) wins.
  useEffect(() => {
    if (courseParam && courses.some((course) => course.id === courseParam)) {
      setSelectedCourseId(courseParam);
    }
  }, [courseParam, courses]);

  // A `topic` alone opens that topic's first course.
  useEffect(() => {
    if (courseParam || !topicId) return;
    const firstCourse = courses.find((course) => course.category_id === topicId);
    if (firstCourse) {
      setSelectedCourseId(firstCourse.id);
    }
  }, [courseParam, topicId, courses]);

  // With no explicit selection, resume the last started course as soon as the
  // saved progress is available (it may arrive after the catalogue).
  useEffect(() => {
    if (courseParam || topicId) return;
    if (
      progress.lastCourseId
      && courses.some((course) => course.id === progress.lastCourseId)
    ) {
      setSelectedCourseId(progress.lastCourseId);
    }
  }, [courseParam, topicId, progress.lastCourseId, courses]);

  const selectedCourse = courses.find((course) => course.id === selectedCourseId);
  const selectedCourseIdForFetch = selectedCourse?.id ?? null;
  const visibleCourses = topicId
    ? courses.filter((course) => course.category_id === topicId)
    : courses;

  // The lesson fetch runs asynchronously, so keep the latest URL choice and
  // completed lessons in refs rather than refetching the list every time one
  // of them changes.
  const lessonParamRef = useRef(lessonParam);
  const completedLessonIdsRef = useRef(progress.completedLessonIds);
  useEffect(() => {
    lessonParamRef.current = lessonParam;
  }, [lessonParam]);
  useEffect(() => {
    completedLessonIdsRef.current = progress.completedLessonIds;
  }, [progress.completedLessonIds]);

  useEffect(() => {
    if (!selectedCourseIdForFetch) {
      setLessons([]);
      setLessonsLoading(false);
      setLessonsError(false);
      return;
    }

    let active = true;
    setLessonsLoading(true);
    setLessonsError(false);
    setLessons([]);
    void listLearningLessons(selectedCourseIdForFetch, language)
      .then((nextLessons) => {
        if (!active) return;
        setLessons(nextLessons);
        setSelectedLessonId((current) => {
          if (current && nextLessons.some((lesson) => lesson.id === current)) {
            return current;
          }
          const requested = lessonParamRef.current
            ? nextLessons.find((lesson) => lesson.id === lessonParamRef.current)
            : undefined;
          if (requested) {
            return requested.id;
          }
          // Resume at the first lesson that is not completed yet.
          return nextLessons.find(
            (lesson) => !completedLessonIdsRef.current.includes(lesson.id),
          )?.id ?? nextLessons[0]?.id ?? null;
        });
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
  }, [selectedCourseIdForFetch, language, lessonsRetry]);

  // Follow a lesson link (including Back/Forward) once the list is available.
  useEffect(() => {
    if (!lessonParam) return;
    if (lessons.some((lesson) => lesson.id === lessonParam)) {
      setSelectedLessonId(lessonParam);
    }
  }, [lessonParam, lessons]);

  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId);
  const selectedLessonIndex = selectedLesson
    ? lessons.findIndex((lesson) => lesson.id === selectedLesson.id)
    : -1;
  const courseQuiz = courseQuizFor(selectedCourse?.slug);

  useEffect(() => {
    const request = ++resourceRequest.current;
    if (!selectedLesson || !selectedCourse) {
      setLessonResources([]);
      setResourcesLoading(false);
      setResourcesError(false);
      return () => {
        if (resourceRequest.current === request) resourceRequest.current += 1;
      };
    }

    setResourcesLoading(true);
    setResourcesError(false);
    setLessonResources([]);
    void listLessonResources(selectedCourse.slug, selectedLesson.slug, language)
      .then((resources) => {
        if (request === resourceRequest.current) setLessonResources(resources);
      })
      .catch(() => {
        if (request === resourceRequest.current) {
          setLessonResources([]);
          setResourcesError(true);
        }
      })
      .finally(() => {
        if (request === resourceRequest.current) setResourcesLoading(false);
      });

    return () => {
      if (resourceRequest.current === request) resourceRequest.current += 1;
    };
  }, [language, selectedCourse, selectedLesson]);

  useEffect(() => {
    setSpeechState('stopped');
    stopLessonSpeech();
    return () => stopLessonSpeech(false);
  }, [language, selectedLesson?.id]);

  function exploreCategory(category: LearningCategory) {
    const firstCourse = courses.find((course) => course.category_id === category.id);
    setSelectedCourseId(firstCourse?.id ?? null);
    setSelectedLessonId(null);
    updateSelection({
      topic: category.id,
      course: firstCourse?.id ?? null,
      lesson: null,
    });
    scrollToId('courses-heading');
  }

  function openCourse(course: LearningCourse) {
    setSelectedCourseId(course.id);
    setSelectedLessonId(null);
    updateSelection({ course: course.id, lesson: null });
    // Saving progress must never block opening the course. If the save fails,
    // the error banner appears but the content is still available.
    void progress.markCourseStarted(course.id);
    scrollToId('course-detail');
  }

  function openLesson(lessonId: string) {
    setSelectedLessonId(lessonId);
    updateSelection({ lesson: lessonId, course: selectedCourse?.id ?? null });
    scrollToId('lesson-content');
  }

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
        <h2 id="topics-heading" className="scroll-mt-24 text-2xl font-bold text-ink">
          {t('learning.categoriesTitle')}
        </h2>
        {!catalogueLoading && !catalogueError && categories.length === 0 ? (
          <p className="mt-4 rounded-card border-2 border-line bg-surface p-5 text-lg text-muted">
            {t('learning.categoriesEmpty')}
          </p>
        ) : null}
        {categories.length > 0 ? (
          <ul className="mt-4 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
            {categories.map((category) => {
              const active = topicId === category.id;
              return (
                <li key={category.id} className="h-full">
                  <div
                    className={cn(
                      'h-full cursor-pointer rounded-card',
                      active && 'ring-2 ring-brand ring-offset-2 ring-offset-canvas',
                    )}
                    onClick={() => exploreCategory(category)}
                  >
                    <Card
                      title={category.title}
                      icon={(() => {
                        const Icon = CATEGORY_ICONS[category.slug] ?? BookIcon;
                        return <Icon className="h-7 w-7" />;
                      })()}
                      footer={
                        category.course_count > 0 ? (
                          <Button
                            variant={active ? 'primary' : 'secondary'}
                            fullWidth
                            aria-pressed={active}
                            onClick={(event) => {
                              event.stopPropagation();
                              exploreCategory(category);
                            }}
                          >
                            {t('learning.exploreCategory')}
                          </Button>
                        ) : (
                          <p className="text-base font-semibold text-muted">
                            {t('learning.exploreComingSoon')}
                          </p>
                        )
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
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="courses-heading">
        <h2 id="courses-heading" className="scroll-mt-24 text-2xl font-bold text-ink">
          {t('learning.coursesTitle')}
        </h2>
        {!catalogueLoading && !catalogueError && courses.length === 0 ? (
          <p className="mt-4 rounded-card border-2 border-line bg-surface p-5 text-lg text-muted">
            {t('learning.coursesEmpty')}
          </p>
        ) : null}
        {!catalogueLoading && !catalogueError && topicId && visibleCourses.length === 0 ? (
          <p className="mt-4 rounded-card border-2 border-line bg-surface p-5 text-lg text-muted">
            {t('learning.noCoursesForTopic')}
          </p>
        ) : null}
        {topicId ? (
          <Button
            className="mt-3"
            variant="quiet"
            onClick={() => updateSelection({ topic: null })}
          >
            {t('learning.showAllCourses')}
          </Button>
        ) : null}
        {visibleCourses.length > 0 ? (
          <ul className="mt-4 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCourses.map((course) => {
              const active = course.id === selectedCourse?.id;
              return (
                <li key={course.id} className="h-full">
                  <div
                    className={cn(
                      'h-full cursor-pointer rounded-card',
                      active && 'ring-2 ring-brand ring-offset-2 ring-offset-canvas',
                    )}
                    onClick={() => openCourse(course)}
                  >
                    <Card
                      title={course.title}
                      icon={<BookIcon className="h-7 w-7" />}
                      footer={
                        <Button
                          variant={active ? 'primary' : 'secondary'}
                          fullWidth
                          aria-pressed={active}
                          disabled={progress.savingKey === `course:${course.id}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            openCourse(course);
                          }}
                        >
                          {active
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
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
      {progress.actionError ? (
        <p role="alert" className="text-base text-danger">
          {t('learning.progressSaveError')}
        </p>
      ) : null}

      <div id="course-detail" className="scroll-mt-24">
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

          <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start">
            <div>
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
                <ol className="mt-3 flex list-none flex-col gap-2 p-0">
                  {lessons.map((lesson, index) => (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        aria-label={lesson.title}
                        aria-pressed={lesson.id === selectedLesson?.id}
                        onClick={() => openLesson(lesson.id)}
                        className="min-h-14 w-full rounded-control border-2 border-line bg-surface px-4 py-3 text-left text-lg font-semibold text-ink hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft"
                      >
                        <span className="mr-2 text-muted">{index + 1}.</span>
                        {lesson.title}
                        {progress.completedLessonIds.includes(lesson.id) ? (
                          <span className="ml-2 text-sm font-bold text-success">
                            {t('learning.completed')}
                          </span>
                        ) : null}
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
                </ol>
              ) : null}
            </div>

            <div>
              {selectedLesson ? (
                <article
                  id="lesson-content"
                  className="scroll-mt-24 rounded-card border-2 border-line bg-surface p-5"
                  aria-live="polite"
                >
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
                  <section
                    aria-label={t('learning.readAloud')}
                    className="mt-4 rounded-control border-2 border-line bg-brand-soft p-4"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <SpeakerIcon className="h-8 w-8 shrink-0 text-brand" />
                      <h5 className="text-lg font-bold text-ink">{t('learning.readAloud')}</h5>
                      <p role="status" aria-live="polite" className="text-sm font-semibold text-muted">
                        {t('learning.playbackState')}: {t(`learning.${speechState === 'unavailable' ? 'stopped' : speechState}`)}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        disabled={speechState === 'playing' || speechState === 'paused'}
                        onClick={() => {
                          const languageForSpeech = selectedLesson.resolved_locale ?? 'en';
                          playLessonSpeech(
                            [selectedLesson.title, selectedLesson.summary, selectedLesson.content]
                              .filter(Boolean)
                              .join('. '),
                            languageForSpeech,
                            setSpeechState,
                          );
                        }}
                      >
                        {t('learning.play')}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={speechState !== 'playing'}
                        onClick={pauseLessonSpeech}
                      >
                        {t('learning.pause')}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={speechState !== 'paused'}
                        onClick={resumeLessonSpeech}
                      >
                        {t('learning.resume')}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={speechState === 'stopped'}
                        onClick={() => stopLessonSpeech()}
                      >
                        {t('learning.stop')}
                      </Button>
                    </div>
                    {speechState === 'unavailable' ? (
                      <p role="alert" className="mt-3 text-sm font-semibold text-muted">
                        {t('learning.speechUnavailable')}
                      </p>
                    ) : null}
                  </section>
                  <div className="mt-4 space-y-3 text-lg leading-relaxed text-ink">
                    {selectedLesson.content
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .filter((paragraph) => !/^(?:Steps|कदम|ಹಂತಗಳು)\s*:/m.test(paragraph.trim()))
                      .map((paragraph, index) => (
                        <p key={`${selectedLesson.id}-explanation-${index}`}>{paragraph.trim()}</p>
                      ))}
                  </div>
                  {selectedLesson.steps.length > 0 ? (
                    <section className="mt-6">
                      <h5 className="text-xl font-bold text-ink">{t('learning.tutorialStepsTitle')}</h5>
                      <ol className="mt-4 flex list-none flex-col gap-4 p-0">
                        {selectedLesson.steps.map((instruction, index) => (
                          <li
                            key={`${selectedLesson.id}-step-${index + 1}`}
                            className="grid gap-3 rounded-card border-2 border-line bg-surface p-4 lg:grid-cols-[minmax(12rem,0.8fr)_minmax(0,1.2fr)] lg:items-center"
                          >
                            <LessonStepIllustration
                              number={index + 1}
                              instruction={instruction}
                              label={t('learning.illustrationLabel')}
                            />
                            <div>
                              <p className="text-lg font-bold text-ink">
                                {t('learning.step')} {index + 1}: {instruction}
                              </p>
                              <p className="mt-2 text-base leading-relaxed text-muted">
                                {t('learning.stepExplanation')}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ) : null}
                  <section className="mt-5 grid gap-3 lg:grid-cols-2">
                    <div className="rounded-control border-2 border-line bg-surface p-4">
                      <h5 className="text-lg font-bold text-ink">{t('learning.commonMistakes')}</h5>
                      <p className="mt-2 text-base text-muted">{t('learning.commonMistakesText')}</p>
                    </div>
                    <div className="rounded-control border-2 border-line bg-surface p-4">
                      <h5 className="text-lg font-bold text-ink">{t('learning.safetyTips')}</h5>
                      <p className="mt-2 text-base text-muted">{t('learning.safetyTipsText')}</p>
                    </div>
                  </section>
                  {resourcesLoading ? (
                    <p role="status" aria-live="polite" className="mt-5 text-base text-muted">
                      {t('learning.resourcesLoading')}
                    </p>
                  ) : null}
                  {resourcesError ? (
                    <p role="alert" className="mt-5 text-base font-semibold text-muted">
                      {t('learning.resourcesError')}
                    </p>
                  ) : null}
                  {lessonResources.length > 0 ? (
                    <section className="mt-6">
                      <h5 className="text-xl font-bold text-ink">{t('learning.tryYourself')}</h5>
                      <ul className="mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">
                        {lessonResources.map((resource) => (
                          <li
                            key={`${resource.name}-${resource.kind}`}
                            className="rounded-control border-2 border-line bg-surface p-4"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-line bg-brand-soft text-2xl font-bold text-brand"
                              >
                                {resource.icon}
                              </span>
                              <div className="min-w-0">
                                <h6 className="text-lg font-bold text-ink">{resource.name}</h6>
                                <p className="text-sm font-semibold text-muted">
                                  {t(resource.kind === 'application'
                                    ? 'learning.resourceKindApplication'
                                    : 'learning.resourceKindWebsite')}
                                </p>
                                <p className="mt-2 text-base text-muted">{resource.description}</p>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {resource.app_url ? (
                                <a
                                  href={resource.app_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-12 items-center justify-center rounded-control border-2 border-brand bg-brand px-4 py-2 text-base font-semibold text-brand-ink"
                                >
                                  {t(resource.kind === 'application'
                                    ? 'learning.openApp'
                                    : 'learning.openWebsite')}
                                </a>
                              ) : null}
                              {resource.play_store_url ? (
                                <a
                                  href={resource.play_store_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-12 items-center justify-center rounded-control border-2 border-brand bg-surface px-4 py-2 text-base font-semibold text-brand"
                                >
                                  {t('learning.downloadApp')}
                                </a>
                              ) : null}
                              {resource.website_url ? (
                                <a
                                  href={resource.website_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-12 items-center justify-center rounded-control border-2 border-brand bg-surface px-4 py-2 text-base font-semibold text-brand"
                                >
                                  {t('learning.officialWebsite')}
                                </a>
                              ) : null}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button
                      variant="secondary"
                      disabled={selectedLessonIndex <= 0}
                      onClick={() => {
                        const previous = lessons[selectedLessonIndex - 1];
                        if (previous) openLesson(previous.id);
                      }}
                    >
                      {t('learning.previousLesson')}
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={selectedLessonIndex >= lessons.length - 1}
                      onClick={() => {
                        const next = lessons[selectedLessonIndex + 1];
                        if (next) openLesson(next.id);
                      }}
                    >
                      {t('learning.nextLesson')}
                    </Button>
                    <Button
                      disabled={
                        progress.completedLessonIds.includes(selectedLesson.id)
                        || progress.savingKey !== null
                      }
                      onClick={() => {
                        // Completing a lesson means the course is genuinely
                        // started, so record the enrolment first. This keeps
                        // "Courses started" and Resume Learning consistent even
                        // when the person arrived through a topic card.
                        void (async () => {
                          if (selectedCourse) {
                            await progress.markCourseStarted(selectedCourse.id);
                          }
                          await progress.markLessonCompleted(selectedLesson.id);
                        })();
                      }}
                    >
                      {progress.completedLessonIds.includes(selectedLesson.id)
                        ? t('learning.completed')
                        : progress.savingKey === `lesson:${selectedLesson.id}`
                          ? t('learning.savingProgress')
                          : t('learning.markComplete')}
                    </Button>
                  </div>
                </article>
              ) : (
                <p className="rounded-control border-2 border-line bg-surface p-4 text-base text-muted">
                  {t('learning.chooseLesson')}
                </p>
              )}
            </div>
          </div>

          {selectedCourse && courseQuiz ? (
            <details className="mt-6 rounded-card border-2 border-line bg-surface p-4">
              <summary className="min-h-12 cursor-pointer py-2 text-lg font-bold text-ink">
                {t('learning.courseQuizOpen')}
              </summary>
              <div className="mt-4">
                <QuestionPractice
                  questions={courseQuiz}
                  titleKey="learning.courseQuizTitle"
                  disclaimerKey="learning.courseQuizDescription"
                  scores={progress.practiceScores}
                  saving={progress.savingKey === 'quiz'}
                  actionError={progress.actionError}
                  onSaveScore={progress.saveScore}
                />
              </div>
            </details>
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
