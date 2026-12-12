import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormNotice } from '../../components/ui/FormNotice';
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  InfoIcon,
  ShieldIcon,
} from '../../components/ui/icons';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TextField } from '../../components/ui/TextField';
import { useTranslation } from '../../hooks/useTranslation';
import type { TranslationKey } from '../../i18n';
import { PracticeIcon } from './PracticeIcon';
import type {
  PracticeField,
  PracticeMode,
  PracticeStep,
  PracticeTask,
} from './types';

const MODE_KEYS: Record<PracticeMode, TranslationKey> = {
  learn: 'practice.modeLearn',
  practise: 'practice.modePractise',
  independent: 'practice.modeIndependent',
};

const MODE_NOTE_KEYS: Record<PracticeMode, TranslationKey> = {
  learn: 'practice.learnNote',
  practise: 'practice.practiseNote',
  independent: 'practice.independentNote',
};

const MODES: readonly PracticeMode[] = ['learn', 'practise', 'independent'];

type Props = {
  task: PracticeTask;
  initialMode?: PracticeMode;
  onExit: () => void;
  onCompleted: (id: string) => void;
};

function isMissing(value: string | undefined): boolean {
  return value === undefined || value.trim() === '';
}

export function SimulationRunner({ task, initialMode = 'practise', onExit, onCompleted }: Props) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<PracticeMode>(initialMode);
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [missedSteps, setMissedSteps] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);

  const totalSteps = task.steps.length;
  const step = task.steps[stepIndex] ?? task.steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  if (!step) {
    return null;
  }

  const activeStep: PracticeStep = step;

  const fieldsByName: ReadonlyMap<string, PracticeField> = new Map(
    task.steps
      .flatMap((taskStep) => taskStep.fields ?? [])
      .map((field) => [field.name, field]),
  );

  function reset(modeOverride?: PracticeMode) {
    setStepIndex(0);
    setValues({});
    setErrors({});
    setMissedSteps([]);
    setShowHint(false);
    setFinished(false);
    if (modeOverride) {
      setMode(modeOverride);
    }
  }

  function changeMode(next: PracticeMode) {
    if (next !== mode) {
      reset(next);
    }
  }

  function validateStep(): boolean {
    const stepFields = activeStep.fields;
    if (!stepFields) {
      return true;
    }
    const nextErrors: Record<string, boolean> = {};
    for (const field of stepFields) {
      if (field.kind !== 'summary' && isMissing(values[field.name])) {
        nextErrors[field.name] = true;
      }
    }
    setErrors(nextErrors);
    const invalid = Object.keys(nextErrors).length > 0;
    if (invalid && mode === 'independent' && !missedSteps.includes(stepIndex)) {
      setMissedSteps((current) => [...current, stepIndex]);
    }
    return !invalid;
  }

  function handleNext() {
    if (!validateStep()) {
      return;
    }
    if (isLast) {
      setFinished(true);
      onCompleted(task.id);
      return;
    }
    setStepIndex((current) => current + 1);
    setErrors({});
    setShowHint(false);
  }

  function handleBack() {
    setStepIndex((current) => Math.max(0, current - 1));
    setErrors({});
    setShowHint(false);
  }

  if (finished) {
    return (
      <div className="rounded-card border-2 border-accent/30 bg-surface p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckIcon className="h-7 w-7" />
          </span>
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-accent">
              {t('practice.practiceBadge')}
            </p>
            <h2 className="text-2xl font-bold text-ink">{t(task.titleKey)}</h2>
          </div>
        </div>

        <FormNotice tone="success" title={t('practice.complete')} className="mt-5">
          {t(task.completionKey)}
        </FormNotice>

        <h3 className="mt-6 text-xl font-bold text-ink">{t('practice.summaryTitle')}</h3>
        <ol className="mt-3 flex list-none flex-col gap-2 p-0">
          {task.steps.map((taskStep, index) => {
            const skipped = missedSteps.includes(index);
            return (
              <li key={taskStep.titleKey} className="flex items-start gap-3">
                <span
                  className={
                    skipped
                      ? 'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning'
                      : 'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success-soft text-success'
                  }
                >
                  {skipped ? <InfoIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
                </span>
                <span className="text-base text-ink">
                  {t(taskStep.titleKey)}
                  {skipped ? ` — ${t('practice.neededHelp')}` : ''}
                </span>
              </li>
            );
          })}
        </ol>

        {mode === 'independent' && missedSteps.length > 0 ? (
          <FormNotice tone="info" title={t('practice.missedTitle')} className="mt-5">
            {t('practice.missedText')}
          </FormNotice>
        ) : null}

        <p className="mt-5 flex items-start gap-2 text-sm leading-relaxed text-muted">
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>{t('practice.noDataStored')}</span>
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="secondary" onClick={() => reset()}>
            {t('practice.again')}
          </Button>
          <Button variant="primary" onClick={onExit}>
            {t('practice.backToZone')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-card border-2 border-line bg-surface shadow-card">
      <div className="border-b border-line p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <PracticeIcon icon={task.icon} className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-ink sm:text-2xl">{t(task.titleKey)}</h2>
                <Badge tone="warning">{t('practice.practiceBadge')}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted">{t(task.descriptionKey)}</p>
            </div>
          </div>
          <Button variant="quiet" onClick={onExit} className="min-h-12 px-4 text-base">
            {t('practice.backToZone')}
          </Button>
        </div>

        <div
          role="group"
          aria-label={t('practice.modeLabel')}
          className="mt-5 flex flex-wrap gap-2"
        >
          {MODES.map((item) => {
            const active = item === mode;
            return (
              <button
                key={item}
                type="button"
                onClick={() => changeMode(item)}
                aria-pressed={active}
                className={
                  active
                    ? 'min-h-12 rounded-control border-2 border-brand bg-brand px-4 py-2 text-base font-semibold text-brand-ink'
                    : 'min-h-12 rounded-control border-2 border-line-strong bg-surface px-4 py-2 text-base font-semibold text-ink hover:bg-brand-soft'
                }
              >
                {t(MODE_KEYS[item])}
              </button>
            );
          })}
        </div>

        <p className="mt-3 flex items-start gap-2 rounded-control border border-line bg-surface-muted p-3 text-sm leading-relaxed text-muted">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>{t(MODE_NOTE_KEYS[mode])}</span>
        </p>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold uppercase tracking-wide text-accent">
            {t('common.stepOf', { current: stepIndex + 1, total: totalSteps })}
          </p>
          <ClockIcon className="h-5 w-5 text-muted" />
        </div>
        <ProgressBar
          className="mt-2"
          label={t('practice.progressLabel')}
          value={((stepIndex + 1) / totalSteps) * 100}
        />

        <h3 className="mt-6 text-xl font-bold text-ink">{t(step.titleKey)}</h3>

        {mode === 'learn' ? (
          <p className="mt-2 rounded-control border border-brand/30 bg-brand-soft p-4 text-base leading-relaxed text-brand-soft-ink">
            {t(step.textKey)}
          </p>
        ) : null}

        {mode === 'practise' ? (
          <div className="mt-2">
            <Button
              variant="quiet"
              className="min-h-12 px-4 text-base"
              onClick={() => setShowHint((current) => !current)}
            >
              {showHint ? t('practice.hideHint') : t('practice.showHint')}
            </Button>
            {showHint ? (
              <p className="mt-2 rounded-control border border-line bg-surface-muted p-4 text-base leading-relaxed text-muted">
                {t(step.textKey)}
              </p>
            ) : null}
          </div>
        ) : null}

        <div
          className={
            mode === 'learn'
              ? 'mt-4 rounded-control ring-2 ring-accent ring-offset-2 ring-offset-surface'
              : 'mt-4'
          }
        >
          <StepFields
            fields={step.fields ?? []}
            fieldsByName={fieldsByName}
            values={values}
            errors={errors}
            onChange={(name, value) => {
              setValues((current) => ({ ...current, [name]: value }));
              setErrors((current) => {
                if (!current[name]) {
                  return current;
                }
                const next = { ...current };
                delete next[name];
                return next;
              });
            }}
          />
        </div>

        {Object.keys(errors).length > 0 ? (
          <FormNotice tone="error" title={t('practice.errorTitle')} className="mt-4">
            {t('practice.errorRequired')}
          </FormNotice>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button variant="secondary" onClick={handleBack} disabled={isFirst}>
            {t('practice.back')}
          </Button>
          <Button variant="primary" onClick={handleNext}>
            {isLast ? t('practice.finish') : t('practice.next')}
            {isLast ? <CheckIcon className="h-5 w-5" /> : <ArrowRightIcon className="h-5 w-5" />}
          </Button>
        </div>
      </div>
    </div>
  );
}

type StepFieldsProps = {
  fields: readonly PracticeField[];
  fieldsByName: ReadonlyMap<string, PracticeField>;
  values: Record<string, string>;
  errors: Record<string, boolean>;
  onChange: (name: string, value: string) => void;
};

function StepFields({ fields, fieldsByName, values, errors, onChange }: StepFieldsProps) {
  const { t } = useTranslation();

  if (fields.length === 0) {
    return null;
  }

  function displayValue(name: string): string {
    const raw = values[name] ?? '';
    const field = fieldsByName.get(name);
    if (field && (field.kind === 'select' || field.kind === 'choice')) {
      const option = field.options.find((item) => item.value === raw);
      if (option) {
        return t(option.labelKey);
      }
    }
    return raw;
  }

  return (
    <div className="flex flex-col gap-5">
      {fields.map((field) => {
        if (field.kind === 'summary') {
          const entries = Object.entries(values).filter(([, value]) => value.trim() !== '');
          return (
            <div key={field.name} className="rounded-control border-2 border-line bg-surface-muted p-4">
              <h4 className="text-lg font-bold text-ink">{t(field.labelKey)}</h4>
              {entries.length === 0 ? (
                <p className="mt-2 text-base text-muted">{t('practice.summaryEmpty')}</p>
              ) : (
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  {entries.map(([name]) => {
                    const definition = fieldsByName.get(name);
                    if (!definition) {
                      return null;
                    }
                    return (
                      <div key={name}>
                        <dt className="text-sm font-semibold text-muted">
                          {t(definition.labelKey)}
                        </dt>
                        <dd className="text-base font-semibold text-ink">
                          {displayValue(name)}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </div>
          );
        }
        if (field.kind === 'text') {
          return (
            <TextField
              key={field.name}
              label={t(field.labelKey)}
              name={field.name}
              value={values[field.name] ?? ''}
              onChange={(event) => onChange(field.name, event.target.value)}
              placeholder={field.placeholderKey ? t(field.placeholderKey) : undefined}
              helpText={field.helpKey ? t(field.helpKey) : undefined}
              error={errors[field.name] ? t('practice.errorRequired') : undefined}
              autoComplete="off"
            />
          );
        }
        if (field.kind === 'textarea') {
          return (
            <div key={field.name} className="flex flex-col gap-2">
              <label htmlFor={field.name} className="text-lg font-semibold text-ink">
                {t(field.labelKey)}
              </label>
              <textarea
                id={field.name}
                name={field.name}
                value={values[field.name] ?? ''}
                onChange={(event) => onChange(field.name, event.target.value)}
                placeholder={field.placeholderKey ? t(field.placeholderKey) : undefined}
                rows={4}
                className="min-h-28 w-full rounded-control border-2 border-line-strong bg-surface px-4 py-3 text-lg text-ink placeholder:text-muted"
              />
            </div>
          );
        }
        if (field.kind === 'select') {
          return (
            <div key={field.name} className="flex flex-col gap-2">
              <label htmlFor={field.name} className="text-lg font-semibold text-ink">
                {t(field.labelKey)}
              </label>
              <select
                id={field.name}
                value={values[field.name] ?? ''}
                onChange={(event) => onChange(field.name, event.target.value)}
                className="min-h-14 w-full rounded-control border-2 border-line-strong bg-surface px-3 py-2 text-lg font-semibold text-ink"
              >
                <option value="">{t('practice.choose')}</option>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            </div>
          );
        }
        return (
          <fieldset key={field.name} className="rounded-control border-2 border-line p-4">
            <legend className="px-2 text-lg font-semibold text-ink">
              {t(field.labelKey)}
            </legend>
            <div className="mt-2 flex flex-col gap-2">
              {field.options.map((option) => (
                <label
                  key={option.value}
                  className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 border-line-strong bg-surface px-4 py-3 text-base font-semibold text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
                >
                  <input
                    type="radio"
                    name={field.name}
                    value={option.value}
                    checked={values[field.name] === option.value}
                    onChange={() => onChange(field.name, option.value)}
                    className="h-6 w-6 shrink-0 accent-brand"
                  />
                  <span>{t(option.labelKey)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
