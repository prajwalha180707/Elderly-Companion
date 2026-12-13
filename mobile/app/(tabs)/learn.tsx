import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, View } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../src/components/AppText';
import { BigButton } from '../../src/components/BigButton';
import { GuidedSteps } from '../../src/components/GuidedSteps';
import { Screen } from '../../src/components/Screen';
import { useAccount } from '../../src/context/AccountContext';
import { useSettings } from '../../src/context/SettingsContext';
import { useLearningProgress } from '../../src/hooks/useLearningProgress';
import {
  SAFETY_QUIZ,
  courseQuizFor,
  type QuizQuestion,
} from '../../src/learning/courseQuizzes';
import { PracticeZone } from '../../src/practice/PracticeZone';
import { LessonStepIllustration } from '../../src/learning/LessonStepIllustration';
import {
  pauseLessonSpeech,
  playLessonSpeech,
  resumeLessonSpeech,
  stopLessonSpeech,
  type LessonSpeechState,
} from '../../src/services/speech';
import {
  listLearningCategories,
  listLearningCourses,
  listLearningLessons,
  listLessonResources,
  type LearningCategory,
  type LearningCourse,
  type LearningLesson,
  type LearningResource,
} from '../../src/services/learning';
import { useTheme } from '../../src/theme/useTheme';

type Page = 'learn' | 'tutorial' | 'practice' | 'progress' | 'quiz';
type LoadState = 'loading' | 'error' | 'ready';

const CATEGORY_ICONS: Record<string, string> = {
  'smartphone-basics': '📱',
  'whatsapp-communication': '💬',
  'internet-browsing': '🌐',
  'online-safety': '🛡️',
  'digital-payments': '💳',
  'banking-awareness': '🏦',
  'government-services': '📄',
  'video-calling-social-media': '📹',
};

function localeName(locale: string, t: (key: string) => string): string {
  if (locale === 'hi') return t('languageHindi');
  if (locale === 'kn') return t('languageKannada');
  return t('languageEnglish');
}

function fallbackMessage(
  item: { requested_locale: string; resolved_locale: string | null; is_fallback: boolean },
  t: (key: string, options?: Record<string, string>) => string,
): string | null {
  if (!item.is_fallback) return null;
  if (item.resolved_locale === 'en') return t('learn.catalogue.englishFallback');
  if (item.resolved_locale === null) return t('learn.catalogue.canonicalFallback');
  return t('learn.catalogue.languageFallback', {
    language: localeName(item.resolved_locale, t),
  });
}

export default function Learn() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { settings } = useSettings();
  const { status } = useAccount();
  const learningProgress = useLearningProgress();
  const params = useLocalSearchParams<{ page?: string }>();
  const [page, setPage] = useState<Page>(params.page === 'practice' ? 'practice' : 'learn');
  const [tutorialDone, setTutorialDone] = useState(false);
  const [categories, setCategories] = useState<LearningCategory[]>([]);
  const [courses, setCourses] = useState<LearningCourse[]>([]);
  const [catalogueState, setCatalogueState] = useState<LoadState>('loading');
  const [catalogueRetry, setCatalogueRetry] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<LearningLesson[]>([]);
  const [lessonsState, setLessonsState] = useState<LoadState>('loading');
  const [lessonsRetry, setLessonsRetry] = useState(0);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizQuestions, setQuizQuestions] = useState<readonly QuizQuestion[]>(SAFETY_QUIZ);
  const [quizIsCourse, setQuizIsCourse] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizResult, setQuizResult] = useState<number | null>(null);
  const [quizSaveError, setQuizSaveError] = useState(false);
  const [speechState, setSpeechState] = useState<LessonSpeechState>('stopped');
  const [lessonResources, setLessonResources] = useState<LearningResource[]>([]);
  const [resourcesState, setResourcesState] = useState<LoadState>('ready');
  const catalogueRequest = useRef(0);
  const lessonsRequest = useRef(0);

  useEffect(() => {
    if (params.page === 'practice') setPage('practice');
  }, [params.page]);

  useEffect(() => {
    const request = ++catalogueRequest.current;
    setCatalogueState('loading');
    setCategories([]);
    setCourses([]);
    setSelectedCategoryId(null);
    setSelectedCourseId(null);
    setLessons([]);
    setSelectedLessonId(null);
    void Promise.all([
      listLearningCategories(settings.language),
      listLearningCourses(settings.language),
    ])
      .then(([nextCategories, nextCourses]) => {
        if (request !== catalogueRequest.current) return;
        setCategories(nextCategories);
        setCourses(nextCourses);
        setSelectedCourseId(
          nextCourses.find((course) => course.id === learningProgress.lastCourseId)?.id
            ?? nextCourses[0]?.id
            ?? null,
        );
        setCatalogueState('ready');
      })
      .catch(() => {
        if (request === catalogueRequest.current) setCatalogueState('error');
      });
    return () => {
      if (catalogueRequest.current === request) catalogueRequest.current += 1;
    };
  }, [settings.language, catalogueRetry]);

  const selectedCourse = courses.find((course) => course.id === selectedCourseId) ?? null;
  const visibleCourses = useMemo(
    () => selectedCategoryId
      ? courses.filter((course) => course.category_id === selectedCategoryId)
      : courses,
    [courses, selectedCategoryId],
  );

  useEffect(() => {
    if (
      catalogueState === 'ready'
      && !learningProgress.loading
      && learningProgress.lastCourseId
      && !selectedCategoryId
      && courses.some((course) => course.id === learningProgress.lastCourseId)
    ) {
      setSelectedCourseId(learningProgress.lastCourseId);
    }
  }, [
    catalogueState,
    courses,
    learningProgress.lastCourseId,
    learningProgress.loading,
    selectedCategoryId,
  ]);

  useEffect(() => {
    const request = ++lessonsRequest.current;
    if (!selectedCourse) {
      setLessons([]);
      setSelectedLessonId(null);
      setLessonsState('ready');
      return () => {
        if (lessonsRequest.current === request) lessonsRequest.current += 1;
      };
    }

    setLessonsState('loading');
    setLessons([]);
    setSelectedLessonId(null);
    void listLearningLessons(selectedCourse.id, settings.language)
      .then((nextLessons) => {
        if (request !== lessonsRequest.current) return;
        setLessons(nextLessons);
        setSelectedLessonId(nextLessons[0]?.id ?? null);
        setLessonsState('ready');
      })
      .catch(() => {
        if (request === lessonsRequest.current) setLessonsState('error');
      });
    return () => {
      if (lessonsRequest.current === request) lessonsRequest.current += 1;
    };
  }, [selectedCourse?.id, settings.language, lessonsRetry]);

  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId) ?? null;
  useEffect(() => {
    let active = true;
    if (!selectedLesson || !selectedCourse) {
      setLessonResources([]);
      setResourcesState('ready');
      return () => {
        active = false;
      };
    }

    setResourcesState('loading');
    setLessonResources([]);
    void listLessonResources(selectedCourse.slug, selectedLesson.slug, settings.language)
      .then((resources) => {
        if (!active) return;
        setLessonResources(resources);
        setResourcesState('ready');
      })
      .catch(() => {
        if (!active) return;
        setLessonResources([]);
        setResourcesState('error');
      });
    return () => {
      active = false;
    };
  }, [selectedCourse?.slug, selectedLesson?.id, selectedLesson?.slug, settings.language]);

  useEffect(() => {
    setSpeechState('stopped');
    void stopLessonSpeech().catch(() => setSpeechState('unavailable'));
    return () => {
      void stopLessonSpeech(false).catch((error: unknown) => {
        console.warn('Could not stop lesson read-aloud speech', error);
      });
    };
  }, [selectedLesson?.id, settings.language]);

  async function markLessonCompleted() {
    if (!selectedLesson || learningProgress.savingKey === `lesson:${selectedLesson.id}`) return;
    await learningProgress.markLessonCompleted(selectedLesson.id);
  }

  const selectedProgressCompleted = selectedLesson
    ? learningProgress.completedLessonIds.includes(selectedLesson.id)
    : false;
  const completedCount = learningProgress.completedLessonIds.length;
  const totalLessons = categories.reduce((total, category) => total + category.lesson_count, 0);
  const completionPercent = totalLessons > 0
    ? Math.min(100, Math.round((completedCount / totalLessons) * 100))
    : 0;
  const currentQuestion = quizQuestions[quizIndex];
  const selectedAnswer = quizAnswers[quizIndex];
  const correctAnswers = quizQuestions.filter(
    (question, index) => quizAnswers[index] === question.correct,
  ).length;

  function openQuiz(questions: readonly QuizQuestion[] = SAFETY_QUIZ, fromCourse = false) {
    setQuizQuestions(questions);
    setQuizIsCourse(fromCourse);
    setQuizIndex(0);
    setQuizAnswers([]);
    setQuizResult(null);
    setQuizSaveError(false);
    setPage('quiz');
  }

  async function advanceQuiz() {
    if (selectedAnswer === undefined || !currentQuestion) return;
    if (quizIndex < quizQuestions.length - 1) {
      setQuizIndex((index) => index + 1);
      return;
    }
    const score = Math.round((correctAnswers / quizQuestions.length) * 100);
    setQuizSaveError(false);
    const saved = await learningProgress.saveScore(score);
    if (saved) setQuizResult(score);
    else setQuizSaveError(true);
  }

  async function readLessonAloud() {
    if (!selectedLesson) return;
    const language = selectedLesson.resolved_locale ?? 'en';
    const text = [selectedLesson.title, selectedLesson.summary, selectedLesson.content]
      .filter(Boolean)
      .join('. ');
    try {
      await playLessonSpeech(text, language, setSpeechState);
    } catch {
      setSpeechState('unavailable');
    }
  }

  async function handleResourceOpen(resource: LearningResource, download = false) {
    const url = download
      ? resource.play_store_url
      : resource.app_url ?? resource.website_url;
    if (!url) return;
    try {
      if (!download && resource.kind === 'application' && resource.android_package && Platform.OS === 'android') {
        try {
          await IntentLauncher.startActivityAsync('android.intent.action.MAIN', {
            packageName: resource.android_package,
            category: 'android.intent.category.LAUNCHER',
          });
          return;
        } catch {
          if (!resource.website_url) throw new Error('No official website fallback is available.');
          await Linking.openURL(resource.website_url);
          return;
        }
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('learn.catalogue.resourceOpenErrorTitle'), t('learn.catalogue.resourceOpenError'));
    }
  }

  if (page === 'practice') {
    return (
      <Screen>
        <AppText variant="title">{t('practice.title')}</AppText>
        <BigButton label={t('learn.back')} icon="←" variant="secondary" onPress={() => setPage('learn')} />
        <PracticeZone />
      </Screen>
    );
  }

  if (page === 'progress') {
    return (
      <Screen>
        <AppText variant="title">{t('learn.progress.title')}</AppText>
        <AppText style={{ marginTop: 6 }}>{t('learn.progress.description')}</AppText>
        <BigButton label={t('learn.back')} icon="←" variant="secondary" onPress={() => setPage('learn')} />
        {learningProgress.loading || catalogueState === 'loading' ? (
          <View accessibilityRole="progressbar" style={{ marginTop: 16, alignItems: 'center' }}>
            <ActivityIndicator color={colors.primary} />
            <AppText style={{ marginTop: 8 }}>{t('learn.progress.loading')}</AppText>
          </View>
        ) : null}
        {learningProgress.loadError || catalogueState === 'error' ? (
          <View accessibilityRole="alert" style={{ marginTop: 12 }}>
            <AppText>
              {catalogueState === 'error'
                ? t('learn.progress.catalogueError')
                : t('learn.progress.error')}
            </AppText>
            <BigButton
              label={t('common.retry')}
              icon="↻"
              variant="secondary"
              onPress={() => {
                learningProgress.reload();
                if (catalogueState === 'error') setCatalogueRetry((value) => value + 1);
              }}
            />
          </View>
        ) : null}
        {!learningProgress.loading && !learningProgress.loadError && catalogueState !== 'loading' && catalogueState !== 'error' ? (
          <>
            <View style={{ marginTop: 12, borderWidth: 2, borderColor: colors.border, borderRadius: 16, padding: 16, backgroundColor: colors.surface }}>
              <AppText variant="label">{t('learn.progress.coursesStarted')}</AppText>
              <AppText style={{ marginTop: 4 }}>{learningProgress.startedCourseIds.length}</AppText>
              <AppText variant="label" style={{ marginTop: 12 }}>{t('learn.progress.lessonsCompleted')}</AppText>
              <AppText style={{ marginTop: 4 }}>{t('learn.progress.lessonCount', { completed: String(completedCount), total: String(totalLessons) })}</AppText>
              <AppText variant="label" style={{ marginTop: 12 }}>{t('learn.progress.overall')}</AppText>
              <AppText style={{ marginTop: 4 }}>{completionPercent}%</AppText>
            </View>
            <AppText variant="label" style={{ marginTop: 18 }}>{t('learn.progress.practiceScores')}</AppText>
            {learningProgress.practiceScores.length > 0 ? (
              learningProgress.practiceScores.slice(0, 5).map((score) => (
                <AppText key={score.id} style={{ marginTop: 6 }}>
                  {t('learn.progress.score', { score: String(score.score) })}
                  {' · '}
                  {new Date(score.completedAt).toLocaleDateString(settings.language)}
                </AppText>
              ))
            ) : (
              <AppText style={{ marginTop: 6 }}>{t('learn.progress.noScores')}</AppText>
            )}
            {status === 'guest' ? <AppText style={{ marginTop: 12 }}>{t('learn.progress.guestNote')}</AppText> : null}
            <BigButton
              label={t('learn.progress.continue')}
              icon="▶"
              onPress={() => {
                const continueCourse = courses.find((course) => course.id === learningProgress.lastCourseId)
                  ?? courses[0];
                if (continueCourse) setSelectedCourseId(continueCourse.id);
                setSelectedCategoryId(null);
                setPage('learn');
              }}
            />
          </>
        ) : null}
      </Screen>
    );
  }

  if (page === 'quiz') {
    const questionId = currentQuestion?.id ?? SAFETY_QUIZ[0]?.id ?? 'otp';
    const questionPath = `learn.quiz.questions.${questionId}`;
    return (
      <Screen>
        <AppText variant="title">
          {quizResult === null
            ? t(quizIsCourse ? 'learn.quiz.courseTitle' : 'learn.quiz.title')
            : t('learn.quiz.resultTitle')}
        </AppText>
        <BigButton label={t('learn.back')} icon="←" variant="secondary" onPress={() => setPage('learn')} />
        {quizResult !== null ? (
          <>
            <AppText accessibilityRole="text" style={{ marginTop: 8 }}>
              {t('learn.quiz.result', {
                correct: String(correctAnswers),
                total: String(quizQuestions.length),
                score: String(quizResult),
              })}
            </AppText>
            {learningProgress.practiceScores[0] ? (
              <AppText style={{ marginTop: 6 }}>
                {t('learn.quiz.latestScore', { score: String(learningProgress.practiceScores[0].score) })}
              </AppText>
            ) : null}
            <BigButton
              label={t('learn.quiz.retry')}
              icon="↻"
              variant="secondary"
              onPress={() => openQuiz(quizQuestions, quizIsCourse)}
            />
          </>
        ) : (
          <>
            <AppText style={{ marginTop: 6 }}>
              {t(quizIsCourse ? 'learn.quiz.courseDisclaimer' : 'learn.quiz.disclaimer')}
            </AppText>
            <AppText variant="label" style={{ marginTop: 12 }}>
              {t('learn.quiz.questionNumber', {
                current: String(quizIndex + 1),
                total: String(quizQuestions.length),
              })}
            </AppText>
            <AppText variant="label" style={{ marginTop: 12 }}>{t(`${questionPath}.title`)}</AppText>
            <AppText style={{ marginTop: 6 }}>{t(`${questionPath}.question`)}</AppText>
            {[0, 1, 2].map((optionIndex) => (
              <BigButton
                key={`${questionId}-${optionIndex}`}
                label={t(`${questionPath}.option${optionIndex + 1}`)}
                variant="secondary"
                selected={selectedAnswer === optionIndex}
                onPress={() => {
                  setQuizAnswers((current) => {
                    const next = [...current];
                    next[quizIndex] = optionIndex;
                    return next;
                  });
                  setQuizSaveError(false);
                }}
              />
            ))}
            {selectedAnswer !== undefined ? (
              <View accessibilityRole={selectedAnswer === currentQuestion?.correct ? 'text' : 'alert'} style={{ marginTop: 8 }}>
                <AppText variant="label">
                  {t(selectedAnswer === currentQuestion?.correct ? 'learn.quiz.answerCorrect' : 'learn.quiz.answerTry')}
                </AppText>
                <AppText style={{ marginTop: 4 }}>{t(`${questionPath}.explanation`)}</AppText>
              </View>
            ) : null}
            {quizSaveError || learningProgress.actionError ? (
              <View accessibilityRole="alert" style={{ marginTop: 8 }}>
                <AppText>{t('learn.quiz.saveError')}</AppText>
              </View>
            ) : null}
            <BigButton
              label={
                learningProgress.savingKey === 'quiz'
                  ? t('learn.quiz.saving')
                  : quizIndex === quizQuestions.length - 1
                    ? t('learn.quiz.finish')
                    : t('learn.quiz.next')
              }
              disabled={
                selectedAnswer === undefined
                || learningProgress.savingKey === 'quiz'
                || learningProgress.loading
                || learningProgress.loadError
              }
              onPress={() => { void advanceQuiz(); }}
            />
          </>
        )}
      </Screen>
    );
  }

  if (page === 'tutorial') {
    return (
      <Screen>
        <AppText variant="title">{t('learn.quickGuideTitle')}</AppText>
        <AppText style={{ marginTop: 6 }}>{t('learn.quickGuideDescription')}</AppText>
        <BigButton label={t('learn.back')} icon="←" variant="secondary" onPress={() => setPage('learn')} />
        {!tutorialDone ? (
          <GuidedSteps
            title={t('learn.tutorialTitle')}
            steps={[0, 1, 2, 3].map((index) => t(`learn.tutorialSteps.${index}`))}
            finishLabel={t('learn.startQuickGuide')}
            onFinish={() => {
              setTutorialDone(true);
              Alert.alert(t('learn.tutorialTitle'), t('practice.completeTitle'));
            }}
          />
        ) : (
          <View>
            <AppText variant="label" style={{ marginTop: 16 }}>{t('practice.completeTitle')}</AppText>
            <AppText style={{ marginTop: 6 }}>{t('practice.statusNote')}</AppText>
            <BigButton label={t('learn.startQuickGuide')} icon="↻" onPress={() => setTutorialDone(false)} />
          </View>
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <AppText variant="title">{t('learn.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('learn.intro')}</AppText>
      <View style={{ marginTop: 10 }}>
        <BigButton label={t('learn.progress.open')} icon="▤" variant="secondary" onPress={() => setPage('progress')} />
        <BigButton label={t('learn.quiz.open')} icon="✓" variant="secondary" onPress={() => openQuiz()} />
      </View>

      <View style={{ marginTop: 16, borderWidth: 2, borderColor: colors.primary, borderRadius: 16, padding: 16, backgroundColor: colors.soft }}>
        <AppText variant="label">{t('learn.quickGuideTitle')}</AppText>
        <AppText style={{ marginTop: 4 }}>{t('learn.quickGuideDescription')}</AppText>
        <BigButton
          label={t('learn.startQuickGuide')}
          icon="▶"
          onPress={() => {
            setTutorialDone(false);
            setPage('tutorial');
          }}
        />
      </View>

      <AppText variant="label" style={{ marginTop: 20 }}>{t('learn.coursesTitle')}</AppText>
      {catalogueState === 'loading' ? (
        <View accessibilityRole="progressbar" style={{ marginTop: 16, alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
          <AppText style={{ marginTop: 8 }}>{t('learn.catalogue.loading')}</AppText>
        </View>
      ) : null}
      {catalogueState === 'error' ? (
        <View accessibilityRole="alert" style={{ marginTop: 12 }}>
          <AppText>{t('learn.catalogue.error')}</AppText>
          <BigButton label={t('common.retry')} icon="↻" variant="secondary" onPress={() => setCatalogueRetry((value) => value + 1)} />
        </View>
      ) : null}
      {catalogueState === 'ready' ? (
        <>
          {categories.length === 0 ? (
            <AppText style={{ marginTop: 8 }}>{t('learn.catalogue.emptyCategories')}</AppText>
          ) : null}
          {categories.length > 0 ? (
            <View style={{ marginTop: 8 }}>
              <BigButton
                label={t('learn.catalogue.allTopics')}
                variant="secondary"
                selected={selectedCategoryId === null}
                onPress={() => setSelectedCategoryId(null)}
              />
              {categories.map((category) => (
                <BigButton
                  key={category.id}
                  label={`${CATEGORY_ICONS[category.slug] ?? '📘'} ${category.title} · ${t('learn.catalogue.courseCount', { count: String(category.course_count) })} · ${t('learn.catalogue.lessonCount', { count: String(category.lesson_count) })}`}
                  variant="secondary"
                  selected={selectedCategoryId === category.id}
                  onPress={() => {
                    setSelectedCategoryId(category.id);
                    const first = courses.find((course) => course.category_id === category.id);
                    setSelectedCourseId(first?.id ?? null);
                  }}
                />
              ))}
            </View>
          ) : null}
          {courses.length === 0 ? (
            <View style={{ marginTop: 12 }}>
              <AppText variant="label">{t('learn.catalogue.emptyTitle')}</AppText>
              <AppText style={{ marginTop: 4 }}>{t('learn.catalogue.emptyText')}</AppText>
            </View>
          ) : visibleCourses.length === 0 ? (
            <AppText style={{ marginTop: 12 }}>{t('learn.catalogue.noCoursesForTopic')}</AppText>
          ) : (
            visibleCourses.map((course) => (
              <View key={course.id} style={{ marginTop: 10, borderWidth: 2, borderColor: course.id === selectedCourseId ? colors.primary : colors.border, borderRadius: 14, padding: 14, backgroundColor: colors.surface }}>
                <AppText variant="label">{course.title}</AppText>
                {course.description ? <AppText style={{ marginTop: 4 }}>{course.description}</AppText> : null}
                {course.level ? <AppText style={{ marginTop: 4 }}>{t('learn.catalogue.level', { level: course.level })}</AppText> : null}
                {fallbackMessage(course, t) ? <AppText accessibilityRole="text" style={{ marginTop: 6 }}>{fallbackMessage(course, t)}</AppText> : null}
                <BigButton
                  label={
                    course.id === selectedCourseId
                      ? t('learn.catalogue.selectedCourse')
                      : learningProgress.startedCourseIds.includes(course.id)
                        ? t('learn.catalogue.continueCourse')
                        : t('learn.catalogue.startCourse')
                  }
                  variant="secondary"
                  selected={course.id === selectedCourseId}
                  disabled={
                    learningProgress.loading
                    || learningProgress.loadError
                    || learningProgress.savingKey === `course:${course.id}`
                  }
                  onPress={() => {
                    void learningProgress.markCourseStarted(course.id).then((saved) => {
                      if (saved) setSelectedCourseId(course.id);
                    });
                  }}
                />
              </View>
            ))
          )}
          {learningProgress.loadError ? (
            <View accessibilityRole="alert" style={{ marginTop: 12 }}>
              <AppText>{t('learn.catalogue.progressError')}</AppText>
              <BigButton label={t('common.retry')} variant="secondary" onPress={learningProgress.reload} />
            </View>
          ) : null}

          {selectedCourse && visibleCourses.some((course) => course.id === selectedCourse.id) ? (
            <View style={{ marginTop: 18, borderTopWidth: 2, borderColor: colors.border, paddingTop: 14 }}>
              <AppText variant="label">{t('learn.catalogue.courseDetails')}</AppText>
              <AppText variant="title" style={{ marginTop: 6, fontSize: 24 }}>{selectedCourse.title}</AppText>
              {selectedCourse.description ? <AppText style={{ marginTop: 6 }}>{selectedCourse.description}</AppText> : null}
              <AppText variant="label" style={{ marginTop: 14 }}>{t('learn.catalogue.lessonsTitle')}</AppText>
              {lessonsState === 'loading' ? (
                <View accessibilityRole="progressbar" style={{ marginTop: 12, alignItems: 'center' }}>
                  <ActivityIndicator color={colors.primary} />
                  <AppText style={{ marginTop: 8 }}>{t('learn.catalogue.lessonsLoading')}</AppText>
                </View>
              ) : null}
              {lessonsState === 'error' ? (
                <View accessibilityRole="alert" style={{ marginTop: 10 }}>
                  <AppText>{t('learn.catalogue.lessonsError')}</AppText>
                  <BigButton label={t('common.retry')} icon="↻" variant="secondary" onPress={() => setLessonsRetry((value) => value + 1)} />
                </View>
              ) : null}
              {lessonsState === 'ready' && lessons.length === 0 ? (
                <AppText style={{ marginTop: 6 }}>{t('learn.catalogue.emptyLessons')}</AppText>
              ) : null}
              {lessons.map((lesson, index) => {
                const lessonCompleted = learningProgress.completedLessonIds.includes(lesson.id);
                return (
                  <BigButton
                    key={lesson.id}
                    label={`${index + 1}. ${lesson.title}${lessonCompleted ? ` · ${t('learn.catalogue.completed')}` : ''}`}
                    variant="secondary"
                    selected={lesson.id === selectedLessonId}
                    onPress={() => setSelectedLessonId(lesson.id)}
                  />
                );
              })}

              {selectedLesson ? (
                <View style={{ marginTop: 12, borderWidth: 2, borderColor: colors.border, borderRadius: 14, padding: 14, backgroundColor: colors.surface }}>
                  <AppText variant="title" style={{ fontSize: 24 }}>{selectedLesson.title}</AppText>
                  <AppText style={{ marginTop: 4 }}>{t('learn.catalogue.duration', { minutes: String(selectedLesson.estimated_minutes) })}</AppText>
                  {fallbackMessage(selectedLesson, t) ? <AppText style={{ marginTop: 6 }}>{fallbackMessage(selectedLesson, t)}</AppText> : null}
                  {selectedLesson.summary ? <AppText variant="label" style={{ marginTop: 12 }}>{selectedLesson.summary}</AppText> : null}
                  <View
                    accessibilityRole="summary"
                    style={{
                      marginTop: 14,
                      borderWidth: 2,
                      borderColor: colors.border,
                      borderRadius: 14,
                      padding: 12,
                      backgroundColor: colors.soft,
                    }}
                  >
                    <AppText variant="label">🔊 {t('learn.catalogue.readAloud')}</AppText>
                    <AppText accessibilityLiveRegion="polite" style={{ marginTop: 4 }}>
                      {t('learn.catalogue.playbackState')}: {t(`learn.catalogue.${speechState === 'unavailable' ? 'stopped' : speechState}`)}
                    </AppText>
                    <BigButton
                      label={t('learn.catalogue.play')}
                      icon="▶"
                      variant="secondary"
                      disabled={speechState === 'playing' || speechState === 'paused'}
                      onPress={() => { void readLessonAloud(); }}
                    />
                    <BigButton
                      label={t('learn.catalogue.pause')}
                      icon="Ⅱ"
                      variant="secondary"
                      disabled={speechState !== 'playing'}
                      onPress={() => {
                        void pauseLessonSpeech().catch(() => setSpeechState('unavailable'));
                      }}
                    />
                    <BigButton
                      label={t('learn.catalogue.resume')}
                      icon="▶"
                      variant="secondary"
                      disabled={speechState !== 'paused'}
                      onPress={() => {
                        void resumeLessonSpeech().catch(() => setSpeechState('unavailable'));
                      }}
                    />
                    <BigButton
                      label={t('learn.catalogue.stop')}
                      icon="■"
                      variant="secondary"
                      disabled={speechState === 'stopped'}
                      onPress={() => {
                        void stopLessonSpeech().catch(() => setSpeechState('unavailable'));
                      }}
                    />
                    {speechState === 'unavailable' ? (
                      <AppText accessibilityRole="alert" style={{ marginTop: 4 }}>
                        {t('learn.catalogue.speechUnavailable')}
                      </AppText>
                    ) : null}
                  </View>
                  {selectedLesson.steps.length > 0 ? (
                    <View style={{ marginTop: 18 }}>
                      <AppText variant="label">{t('learn.catalogue.tutorialStepsTitle')}</AppText>
                      {selectedLesson.steps.map((instruction, index) => (
                        <View
                          key={`${selectedLesson.id}-step-${index + 1}`}
                          style={{
                            marginTop: 12,
                            borderWidth: 2,
                            borderColor: colors.border,
                            borderRadius: 14,
                            padding: 12,
                            backgroundColor: colors.surface,
                          }}
                        >
                          <LessonStepIllustration
                            number={index + 1}
                            instruction={instruction}
                            label={t('learn.catalogue.illustrationLabel')}
                          />
                          <AppText variant="label" style={{ marginTop: 10 }}>
                            {t('learn.catalogue.step')} {index + 1}: {instruction}
                          </AppText>
                          <AppText style={{ marginTop: 6 }}>
                            {t('learn.catalogue.stepExplanation')}
                          </AppText>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {selectedLesson.content
                    .split(/\n\s*\n/)
                    .filter(Boolean)
                    .filter((paragraph) => !/^(?:Steps|कदम|ಹಂತಗಳು)\s*:/m.test(paragraph.trim()))
                    .map((paragraph, index) => (
                    <AppText key={`${selectedLesson.id}-${index}`} style={{ marginTop: 10 }}>{paragraph.trim()}</AppText>
                  ))}
                  <View style={{ marginTop: 16, borderWidth: 2, borderColor: colors.border, borderRadius: 14, padding: 12 }}>
                    <AppText variant="label">{t('learn.catalogue.commonMistakes')}</AppText>
                    <AppText style={{ marginTop: 4 }}>{t('learn.catalogue.commonMistakesText')}</AppText>
                  </View>
                  <View style={{ marginTop: 10, borderWidth: 2, borderColor: colors.border, borderRadius: 14, padding: 12 }}>
                    <AppText variant="label">{t('learn.catalogue.safetyTips')}</AppText>
                    <AppText style={{ marginTop: 4 }}>{t('learn.catalogue.safetyTipsText')}</AppText>
                  </View>
                  {resourcesState === 'loading' ? (
                    <AppText accessibilityRole="text" style={{ marginTop: 12 }}>
                      {t('learn.catalogue.resourcesLoading')}
                    </AppText>
                  ) : null}
                  {resourcesState === 'error' ? (
                    <AppText accessibilityRole="alert" style={{ marginTop: 12 }}>
                      {t('learn.catalogue.resourcesError')}
                    </AppText>
                  ) : null}
                  {lessonResources.length > 0 ? (
                    <View style={{ marginTop: 18 }}>
                      <AppText variant="label">{t('learn.catalogue.tryYourself')}</AppText>
                      {lessonResources.map((resource) => (
                        <View
                          key={`${resource.name}-${resource.kind}`}
                          style={{
                            marginTop: 10,
                            borderWidth: 2,
                            borderColor: colors.border,
                            borderRadius: 14,
                            padding: 12,
                            backgroundColor: colors.surface,
                          }}
                        >
                          <AppText variant="label">{resource.icon} {resource.name}</AppText>
                          <AppText style={{ marginTop: 2 }}>
                            {t(resource.kind === 'application'
                              ? 'learn.catalogue.resourceKindApplication'
                              : 'learn.catalogue.resourceKindWebsite')}
                          </AppText>
                          <AppText style={{ marginTop: 4 }}>{resource.description}</AppText>
                          {resource.app_url || resource.website_url ? (
                            <BigButton
                              label={t(resource.kind === 'application'
                                ? 'learn.catalogue.openApp'
                                : 'learn.catalogue.openWebsite')}
                              icon="↗"
                              onPress={() => { void handleResourceOpen(resource); }}
                            />
                          ) : null}
                          {resource.play_store_url ? (
                            <BigButton
                              label={t('learn.catalogue.downloadApp')}
                              icon="↓"
                              variant="secondary"
                              onPress={() => { void handleResourceOpen(resource, true); }}
                            />
                          ) : null}
                          {resource.website_url ? (
                            <BigButton
                              label={t('learn.catalogue.officialWebsite')}
                              icon="🌐"
                              variant="secondary"
                              onPress={() => {
                                const websiteUrl = resource.website_url;
                                if (!websiteUrl) return;
                                void Linking.openURL(websiteUrl).catch(() => {
                                  Alert.alert(
                                    t('learn.catalogue.resourceOpenErrorTitle'),
                                    t('learn.catalogue.resourceOpenError'),
                                  );
                                });
                              }}
                            />
                          ) : null}
                        </View>
                      ))}
                    </View>
                  ) : null}
                  <View style={{ marginTop: 8 }}>
                    <BigButton
                      label={t('learn.catalogue.previousLesson')}
                      variant="secondary"
                      disabled={lessons.findIndex((lesson) => lesson.id === selectedLesson.id) <= 0}
                      onPress={() => {
                        const index = lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
                        setSelectedLessonId(lessons[index - 1]?.id ?? selectedLesson.id);
                      }}
                    />
                    <BigButton
                      label={t('learn.catalogue.nextLesson')}
                      variant="secondary"
                      disabled={lessons.findIndex((lesson) => lesson.id === selectedLesson.id) >= lessons.length - 1}
                      onPress={() => {
                        const index = lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
                        setSelectedLessonId(lessons[index + 1]?.id ?? selectedLesson.id);
                      }}
                    />
                  </View>
                  <BigButton
                    label={
                      selectedProgressCompleted
                        ? t('learn.catalogue.completed')
                        : learningProgress.savingKey === `lesson:${selectedLesson.id}`
                          ? t('learn.catalogue.savingProgress')
                          : t('learn.catalogue.markComplete')
                    }
                    icon={selectedProgressCompleted ? '✓' : undefined}
                    disabled={
                      selectedProgressCompleted
                      || learningProgress.loading
                      || learningProgress.loadError
                      || learningProgress.savingKey === `lesson:${selectedLesson.id}`
                    }
                    onPress={() => { void markLessonCompleted(); }}
                  />
                  {learningProgress.actionError ? (
                    <AppText accessibilityRole="alert" style={{ marginTop: 4 }}>
                      {t('learn.catalogue.saveProgressError')}
                    </AppText>
                  ) : null}
                  {status === 'guest' ? (
                    <AppText style={{ marginTop: 8 }}>{t('learn.catalogue.guestProgressNote')}</AppText>
                  ) : null}
                  {courseQuizFor(selectedCourse.slug) ? (
                    <BigButton
                      label={t('learn.quiz.courseOpen')}
                      icon="✓"
                      variant="secondary"
                      onPress={() => {
                        const questions = courseQuizFor(selectedCourse.slug);
                        if (questions) openQuiz(questions, true);
                      }}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}
          {courses.length > 0 ? (
            <View style={{ marginTop: 18 }}>
              <AppText variant="label">{t('learn.catalogue.myProgress')}</AppText>
              <AppText style={{ marginTop: 4 }}>
                {t('learn.catalogue.progressSummary', {
                  completed: String(learningProgress.completedLessonIds.length),
                  total: String(totalLessons),
                })}
              </AppText>
            </View>
          ) : null}
        </>
      ) : null}

      <View style={{ marginTop: 20, borderWidth: 2, borderColor: colors.border, borderRadius: 16, padding: 16, backgroundColor: colors.surface }}>
        <AppText variant="label">{t('learn.practiceEntry')}</AppText>
        <AppText style={{ marginTop: 4 }}>{t('learn.practiceEntryText')}</AppText>
        <BigButton label={t('learn.openPractice')} icon="🎯" onPress={() => setPage('practice')} />
        <BigButton label={t('learn.quiz.open')} icon="✓" variant="secondary" onPress={() => openQuiz()} />
      </View>
    </Screen>
  );
}
