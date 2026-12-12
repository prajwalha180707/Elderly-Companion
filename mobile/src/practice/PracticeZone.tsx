import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '../components/AppText';
import { BigButton } from '../components/BigButton';
import { useTheme } from '../theme/useTheme';
import { PRACTICE_TASKS, findPracticeTask, PracticeField, PracticeTask } from './tasks';
import { PracticeStatus, usePracticeProgress } from './usePracticeProgress';

type Mode = 'learn' | 'practise' | 'independent';

const MODES: readonly { id: Mode; labelKey: string; noteKey: string }[] = [
  { id: 'learn', labelKey: 'practice.modeLearn', noteKey: 'practice.learnNote' },
  { id: 'practise', labelKey: 'practice.modePractise', noteKey: 'practice.practiseNote' },
  { id: 'independent', labelKey: 'practice.modeIndependent', noteKey: 'practice.independentNote' },
];

function statusKey(status: PracticeStatus | undefined): string {
  if (status === 'completed') return 'practice.completed';
  if (status === 'in-progress') return 'practice.inProgress';
  return 'practice.notStarted';
}

export function PracticeZone() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { progress, markStarted, markCompleted, reset } = usePracticeProgress();
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const activeTask = activeTaskId ? findPracticeTask(activeTaskId) : undefined;

  if (activeTask) {
    return (
      <PracticeRunner
        task={activeTask}
        onComplete={() => markCompleted(activeTask.id)}
        onExit={() => setActiveTaskId(null)}
      />
    );
  }

  const completed = Object.values(progress).filter((entry) => entry.status === 'completed').length;
  const inProgress = Object.values(progress).filter((entry) => entry.status === 'in-progress').length;

  return (
    <View>
      <PracticeNotice t={t} textKey="practice.disclaimer" />
      <AppText variant="label" style={{ marginTop: 16 }}>{t('practice.progressTitle')}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
        <Stat label={t('practice.completedCount')} value={completed} />
        <Stat label={t('practice.inProgressCount')} value={inProgress} />
        <Stat label={t('practice.totalTasks')} value={PRACTICE_TASKS.length} />
      </View>

      <AppText variant="label" style={{ marginTop: 20 }}>{t('practice.skillsTitle')}</AppText>
      <AppText style={{ marginTop: 4 }}>{t('practice.intro')}</AppText>
      {PRACTICE_TASKS.map((task) => {
        const entry = progress[task.id];
        const actionKey = entry?.status === 'completed'
          ? 'practice.again'
          : entry?.status === 'in-progress'
            ? 'practice.resume'
            : 'practice.start';
        return (
          <View
            key={task.id}
            style={{
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 16,
              padding: 14,
              marginTop: 12,
              backgroundColor: colors.surface,
            }}
          >
            <AppText variant="title" style={{ fontSize: 24 }}>{task.icon} {t(task.titleKey)}</AppText>
            <AppText style={{ marginTop: 4 }}>{t(task.descriptionKey)}</AppText>
            <AppText variant="label" style={{ marginTop: 8 }}>{t(statusKey(entry?.status))}</AppText>
            <BigButton
              label={t(actionKey)}
              icon={entry?.status === 'completed' ? '✔' : '▶'}
              onPress={() => {
                markStarted(task.id);
                setActiveTaskId(task.id);
              }}
            />
          </View>
        );
      })}

      <AppText style={{ marginTop: 16 }}>{t('practice.statusNote')}</AppText>
      <BigButton label={t('practice.reset')} icon="🗑️" variant="secondary" onPress={reset} />
      <AppText style={{ marginTop: 4 }}>{t('practice.resetNote')}</AppText>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ borderWidth: 2, borderColor: colors.border, borderRadius: 12, padding: 12, minWidth: 100 }}>
      <AppText style={{ fontSize: 16 }}>{label}</AppText>
      <AppText variant="label" style={{ fontSize: 26 }}>{value}</AppText>
    </View>
  );
}

function PracticeNotice({
  t,
  textKey,
}: {
  t: (key: string) => string;
  textKey: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{ borderWidth: 2, borderColor: colors.warning, borderRadius: 14, padding: 14, backgroundColor: colors.soft }}
    >
      <AppText variant="label" style={{ color: colors.warning }}>{t('practice.practiceMode')}</AppText>
      <AppText style={{ marginTop: 4 }}>{t(textKey)}</AppText>
    </View>
  );
}

function PracticeRunner({
  task,
  onComplete,
  onExit,
}: {
  task: PracticeTask;
  onComplete: () => void;
  onExit: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [mode, setMode] = useState<Mode>('practise');
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [missedSteps, setMissedSteps] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);

  const totalSteps = task.steps.length;
  const step = task.steps[stepIndex] ?? task.steps[0];
  const isLast = stepIndex === totalSteps - 1;
  const modeNote = MODES.find((item) => item.id === mode)?.noteKey ?? 'practice.practiseNote';

  const allFields: PracticeField[] = task.steps.flatMap((item) => item.fields);

  function reset(nextMode?: Mode) {
    setStepIndex(0);
    setValues({});
    setErrors({});
    setMissedSteps([]);
    setShowHint(false);
    setFinished(false);
    if (nextMode) setMode(nextMode);
  }

  function changeMode(next: Mode) {
    if (next !== mode) reset(next);
  }

  function handleNext() {
    const nextErrors: Record<string, boolean> = {};
    for (const field of step.fields) {
      if (!values[field.name] || values[field.name].trim() === '') {
        nextErrors[field.name] = true;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (mode === 'independent' && !missedSteps.includes(stepIndex)) {
        setMissedSteps((current) => [...current, stepIndex]);
      }
      return;
    }
    if (isLast) {
      setFinished(true);
      onComplete();
      return;
    }
    setStepIndex((current) => current + 1);
    setErrors({});
    setShowHint(false);
  }

  function labelFor(name: string, value: string): string {
    const field = allFields.find((item) => item.name === name);
    if (field?.options) {
      const option = field.options.find((item) => item.value === value);
      if (option) return t(option.labelKey);
    }
    return value;
  }

  if (finished) {
    return (
      <View>
        <PracticeNotice t={t} textKey="practice.disclaimer" />
        <AppText variant="title" style={{ marginTop: 16 }}>✔ {t('practice.completeTitle')}</AppText>
        <AppText style={{ marginTop: 8 }}>{t(task.completionKey)}</AppText>

        <AppText variant="label" style={{ marginTop: 18 }}>{t('practice.summaryTitle')}</AppText>
        {task.steps.map((taskStep, index) => {
          const skipped = missedSteps.includes(index);
          return (
            <AppText key={taskStep.titleKey} style={{ marginTop: 6 }}>
              {skipped ? '• ' : '✔ '}{t(taskStep.titleKey)}{skipped ? ` — ${t('practice.neededHelp')}` : ''}
            </AppText>
          );
        })}

        {mode === 'independent' && missedSteps.length > 0 ? (
          <View style={{ marginTop: 14 }}>
            <AppText variant="label">{t('practice.missedTitle')}</AppText>
            <AppText style={{ marginTop: 4 }}>{t('practice.missedText')}</AppText>
          </View>
        ) : null}

        <AppText style={{ marginTop: 14 }}>{t('practice.statusNote')}</AppText>
        <BigButton label={t('practice.again')} icon="↻" onPress={() => reset()} />
        <BigButton label={t('practice.backToZone')} icon="←" variant="secondary" onPress={onExit} />
      </View>
    );
  }

  return (
    <View>
      <BigButton label={t('practice.backToZone')} icon="←" variant="secondary" onPress={onExit} />
      <PracticeNotice t={t} textKey="practice.disclaimer" />
      <AppText variant="title" style={{ marginTop: 14 }}>{task.icon} {t(task.titleKey)}</AppText>
      <AppText style={{ marginTop: 4 }}>{t(task.descriptionKey)}</AppText>

      <AppText variant="label" style={{ marginTop: 14 }}>{t('practice.modeLabel')}</AppText>
      {MODES.map((item) => (
        <BigButton
          key={item.id}
          label={t(item.labelKey)}
          variant="secondary"
          selected={mode === item.id}
          onPress={() => changeMode(item.id)}
        />
      ))}
      <AppText style={{ marginTop: 4 }}>{t(modeNote)}</AppText>

      <AppText variant="label" style={{ marginTop: 18 }}>
        {t('practice.stepOf', { current: stepIndex + 1, total: totalSteps })}
      </AppText>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={t('practice.progressLabel')}
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(((stepIndex + 1) / totalSteps) * 100),
        }}
        style={{ height: 12, borderRadius: 6, backgroundColor: colors.border, marginTop: 8 }}
      >
        <View
          style={{
            height: 12,
            borderRadius: 6,
            width: `${Math.round(((stepIndex + 1) / totalSteps) * 100)}%`,
            backgroundColor: colors.primary,
          }}
        />
      </View>

      <AppText variant="label" style={{ marginTop: 18 }}>{t(step.titleKey)}</AppText>
      {mode === 'learn' ? <AppText style={{ marginTop: 4 }}>{t(step.textKey)}</AppText> : null}
      {mode === 'practise' ? (
        <>
          <BigButton
            label={showHint ? t('practice.hideHint') : t('practice.showHint')}
            variant="secondary"
            onPress={() => setShowHint((current) => !current)}
          />
          {showHint ? <AppText style={{ marginTop: 4 }}>{t(step.textKey)}</AppText> : null}
        </>
      ) : null}

      <View
        style={
          mode === 'learn'
            ? { borderWidth: 3, borderColor: colors.primary, borderRadius: 14, padding: 12, marginTop: 8 }
            : { marginTop: 8 }
        }
      >
        {step.fields.length === 0 ? (
          <View>
            {Object.entries(values).map(([name, value]) => {
              const field = allFields.find((item) => item.name === name);
              if (!field) return null;
              return (
                <AppText key={name} style={{ marginTop: 4 }}>
                  {t(field.labelKey)}: {labelFor(name, value)}
                </AppText>
              );
            })}
          </View>
        ) : (
          step.fields.map((field) => (
            <View key={field.name} style={{ marginTop: 8 }}>
              <AppText variant="label">{t(field.labelKey)}</AppText>
              {field.options ? (
                field.options.map((option) => (
                  <BigButton
                    key={option.value}
                    label={t(option.labelKey)}
                    variant="secondary"
                    selected={values[field.name] === option.value}
                    onPress={() => {
                      setValues((current) => ({ ...current, [field.name]: option.value }));
                      setErrors((current) => ({ ...current, [field.name]: false }));
                    }}
                  />
                ))
              ) : (
                <TextInput
                  accessibilityLabel={t(field.labelKey)}
                  value={values[field.name] ?? ''}
                  onChangeText={(text) => {
                    setValues((current) => ({ ...current, [field.name]: text }));
                    setErrors((current) => ({ ...current, [field.name]: false }));
                  }}
                  placeholder={field.placeholderKey ? t(field.placeholderKey) : undefined}
                  placeholderTextColor={colors.muted}
                  style={{
                    minHeight: 56,
                    borderWidth: 2,
                    borderColor: errors[field.name] ? colors.danger : colors.border,
                    borderRadius: 12,
                    backgroundColor: colors.surface,
                    color: colors.text,
                    fontSize: 18,
                    paddingHorizontal: 12,
                    marginTop: 6,
                  }}
                />
              )}
              {errors[field.name] ? (
                <AppText style={{ color: colors.danger, marginTop: 4 }}>{t('practice.errorText')}</AppText>
              ) : null}
            </View>
          ))
        )}
      </View>

      {Object.keys(errors).length > 0 ? (
        <View style={{ marginTop: 10 }}>
          <AppText variant="label" style={{ color: colors.danger }}>{t('practice.errorTitle')}</AppText>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <BigButton
            label={t('practice.back')}
            icon="←"
            variant="secondary"
            disabled={stepIndex === 0}
            onPress={() => {
              setStepIndex((current) => Math.max(0, current - 1));
              setErrors({});
              setShowHint(false);
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <BigButton
            label={isLast ? t('practice.finish') : t('practice.next')}
            icon={isLast ? '✔' : '→'}
            onPress={handleNext}
          />
        </View>
      </View>
    </View>
  );
}
