import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormNotice } from '../../components/ui/FormNotice';
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  ShieldIcon,
} from '../../components/ui/icons';
import { useTranslation } from '../../hooks/useTranslation';
import type { PracticeProgress } from './types';
import { PRACTICE_TASKS, findPracticeTask } from './simulations';
import { PracticeIcon } from './PracticeIcon';
import { SimulationRunner } from './SimulationRunner';

const STATUS_TONE = {
  completed: 'success',
  'in-progress': 'accent',
} as const;

type PracticeZoneProps = {
  progress: PracticeProgress;
  onStarted: (id: string) => void;
  onCompleted: (id: string) => void;
  onReset: () => void;
};

function statusKeyFor(status: 'completed' | 'in-progress' | undefined) {
  if (status === 'completed') {
    return 'practice.completed' as const;
  }
  if (status === 'in-progress') {
    return 'practice.inProgress' as const;
  }
  return 'practice.notStarted' as const;
}

export function PracticeZone({
  progress,
  onStarted,
  onCompleted,
  onReset,
}: PracticeZoneProps) {
  const { t } = useTranslation();
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const activeTask = activeTaskId ? findPracticeTask(activeTaskId) : undefined;

  if (activeTask) {
    return (
      <SimulationRunner
        task={activeTask}
        onExit={() => setActiveTaskId(null)}
        onCompleted={onCompleted}
      />
    );
  }

  function openTask(id: string) {
    onStarted(id);
    setActiveTaskId(id);
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="note"
        className="flex items-start gap-3 rounded-card border-2 border-warning/40 bg-warning-soft p-4 sm:p-5"
      >
        <ShieldIcon className="mt-0.5 h-6 w-6 shrink-0 text-warning" />
        <div>
          <p className="text-lg font-bold text-warning">{t('practice.practiceBadge')}</p>
          <p className="mt-1 text-base leading-relaxed text-ink">
            {t('practice.disclaimer')}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-card border-2 border-line bg-surface p-4 shadow-card">
          <p className="text-sm font-semibold text-muted">{t('practice.completedCount')}</p>
          <p className="mt-1 text-3xl font-bold text-ink">
            {Object.values(progress).filter((entry) => entry.status === 'completed').length}
          </p>
        </div>
        <div className="rounded-card border-2 border-line bg-surface p-4 shadow-card">
          <p className="text-sm font-semibold text-muted">{t('practice.inProgressCount')}</p>
          <p className="mt-1 text-3xl font-bold text-ink">
            {
              Object.values(progress).filter((entry) => entry.status === 'in-progress')
                .length
            }
          </p>
        </div>
        <div className="rounded-card border-2 border-line bg-surface p-4 shadow-card">
          <p className="text-sm font-semibold text-muted">{t('practice.progressLast')}</p>
          <p className="mt-1 text-lg font-bold text-ink">
            {lastActivityTitle(progress, t)}
          </p>
        </div>
      </div>

      <section aria-labelledby="practice-tasks-heading">
        <h2 id="practice-tasks-heading" className="text-2xl font-bold text-ink">
          {t('practice.tasksTitle')}
        </h2>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted">
          {t('practice.tasksIntro')}
        </p>
        <ul className="mt-4 grid list-none gap-5 p-0 md:grid-cols-2">
          {PRACTICE_TASKS.map((task) => {
            const entry = progress[task.id];
            const statusLabel = t(statusKeyFor(entry?.status));
            const actionLabel =
              entry?.status === 'completed'
                ? t('practice.again')
                : entry?.status === 'in-progress'
                  ? t('practice.resume')
                  : t('practice.start');

            return (
              <li key={task.id}>
                <div className="flex h-full flex-col gap-4 rounded-card border-2 border-line bg-surface p-5 shadow-card sm:p-6">
                  <div className="flex items-start gap-4">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                      <PracticeIcon icon={task.icon} className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-bold text-ink">{t(task.titleKey)}</h3>
                        {entry ? (
                          <Badge tone={STATUS_TONE[entry.status]}>{statusLabel}</Badge>
                        ) : (
                          <Badge tone="neutral">{statusLabel}</Badge>
                        )}
                      </div>
                      <p className="mt-2 text-base leading-relaxed text-muted">
                        {t(task.descriptionKey)}
                      </p>
                    </div>
                  </div>

                  <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                    <ClockIcon className="h-4 w-4" />
                    {t('practice.stepsCount', { count: task.steps.length })}
                  </p>

                  <Button
                    className="mt-auto"
                    variant={entry?.status === 'completed' ? 'secondary' : 'primary'}
                    fullWidth
                    onClick={() => openTask(task.id)}
                  >
                    {actionLabel}
                    {entry?.status === 'completed' ? (
                      <CheckIcon className="h-5 w-5" />
                    ) : (
                      <ArrowRightIcon className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <FormNotice tone="info" title={t('practice.progressIntro')}>
        {t('practice.noDataStored')}
      </FormNotice>

      <div className="flex flex-col gap-2">
        <Button variant="quiet" className="self-start px-4" onClick={onReset}>
          {t('practice.reset')}
        </Button>
        <p className="text-sm text-muted">{t('practice.resetNote')}</p>
      </div>
    </div>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

function lastActivityTitle(progress: PracticeProgress, t: Translate): string {
  const entries = Object.entries(progress);
  if (entries.length === 0) {
    return t('practice.progressNone');
  }
  const latest = entries.reduce((best, current) =>
    current[1].updatedAt > best[1].updatedAt ? current : best,
  );
  const task = findPracticeTask(latest[0]);
  return task ? t(task.titleKey) : t('practice.progressNone');
}

export function PracticeProgressPanel({
  progress,
  onReset,
}: {
  progress: PracticeProgress;
  onReset: () => void;
}) {
  const { t } = useTranslation();
  const completed = Object.values(progress).filter(
    (entry) => entry.status === 'completed',
  ).length;
  const inProgress = Object.values(progress).filter(
    (entry) => entry.status === 'in-progress',
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-3xl text-lg leading-relaxed text-muted">
        {t('practice.progressIntro')}
      </p>

      <dl className="grid gap-4 sm:grid-cols-3">
        {(
          [
            { labelKey: 'practice.completedCount', value: completed },
            { labelKey: 'practice.inProgressCount', value: inProgress },
            { labelKey: 'practice.totalTasks', value: PRACTICE_TASKS.length },
          ] as const
        ).map((item) => (
          <div
            key={item.labelKey}
            className="rounded-card border-2 border-line bg-surface p-4 shadow-card"
          >
            <dt className="text-sm font-semibold text-muted">{t(item.labelKey)}</dt>
            <dd className="mt-1 text-3xl font-bold text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="progress-list-heading">
        <h2 id="progress-list-heading" className="text-2xl font-bold text-ink">
          {t('practice.skillsTitle')}
        </h2>
        <ul className="mt-4 flex list-none flex-col gap-3 p-0">
          {PRACTICE_TASKS.map((task) => {
            const entry = progress[task.id];
            return (
              <li
                key={task.id}
                className="flex flex-wrap items-center gap-3 rounded-control border-2 border-line bg-surface p-4"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <PracticeIcon icon={task.icon} className="h-5 w-5" />
                </span>
                <span className="flex-1 text-base font-semibold text-ink">
                  {t(task.titleKey)}
                </span>
                <Badge tone={entry ? STATUS_TONE[entry.status] : 'neutral'}>
                  {t(statusKeyFor(entry?.status))}
                </Badge>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
        <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <span>{t('practice.noDataStored')}</span>
      </p>

      <div>
        <Button variant="secondary" onClick={onReset}>
          {t('practice.reset')}
        </Button>
        <p className="mt-2 text-sm text-muted">{t('practice.resetNote')}</p>
      </div>
    </div>
  );
}
