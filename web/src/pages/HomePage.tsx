import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import {
  ArrowRightIcon,
  BookIcon,
  CalendarIcon,
  CareIcon,
  ChatIcon,
  CheckIcon,
  FamilyIcon,
  PhoneIcon,
  ServicesIcon,
  ShieldIcon,
  UserIcon,
} from '../components/ui/icons';
import { useAccount } from '../features/account/useAccount';
import { useTranslation } from '../hooks/useTranslation';
import { isLanguage, languageLabel, type TranslationKey } from '../i18n';

type HomeCard = {
  path: string;
  titleKey: TranslationKey;
  textKey: TranslationKey;
  icon: ReactNode;
};

const HOME_CARDS: readonly HomeCard[] = [
  {
    path: '/learning',
    titleKey: 'nav.learning',
    textKey: 'home.learningText',
    icon: <BookIcon className="h-7 w-7" />,
  },
  {
    path: '/learning?tab=practice',
    titleKey: 'learning.tabPractice',
    textKey: 'home.practiceText',
    icon: <CheckIcon className="h-7 w-7" />,
  },
  {
    path: '/care',
    titleKey: 'nav.care',
    textKey: 'home.careText',
    icon: <CareIcon className="h-7 w-7" />,
  },
  {
    path: '/services',
    titleKey: 'nav.services',
    textKey: 'home.servicesText',
    icon: <ServicesIcon className="h-7 w-7" />,
  },
  {
    path: '/family',
    titleKey: 'nav.family',
    textKey: 'home.familyText',
    icon: <FamilyIcon className="h-7 w-7" />,
  },
];

type QuickAction = {
  path: string;
  labelKey: TranslationKey;
  icon: ReactNode;
};

const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    path: '/care',
    labelKey: 'home.quickReminders',
    icon: <CalendarIcon className="h-6 w-6" />,
  },
  {
    path: '/learning',
    labelKey: 'home.quickLearn',
    icon: <BookIcon className="h-6 w-6" />,
  },
  {
    path: '/family',
    labelKey: 'home.quickFamily',
    icon: <FamilyIcon className="h-6 w-6" />,
  },
  {
    path: '/care',
    labelKey: 'home.quickEmergency',
    icon: <PhoneIcon className="h-6 w-6" />,
  },
];

export function HomePage() {
  const { t } = useTranslation();
  const account = useAccount();
  const profile = account.profile;

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section
        aria-labelledby="welcome-heading"
        className="overflow-hidden rounded-card border-2 border-line bg-surface shadow-raised"
      >
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.45fr_1fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-lg font-semibold text-accent">
                {profile ? t('home.greetingName', { name: profile.full_name }) : t('home.greeting')}
              </p>
            </div>
            <h1
              id="welcome-heading"
              className="mt-3 max-w-3xl text-3xl font-bold leading-tight text-ink sm:text-5xl"
            >
              {t('home.welcome')}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
              {t('home.intro')}
            </p>
          </div>

          <div className="rounded-card border border-line bg-surface-muted p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-ink">{t('home.accountTitle')}</h2>
              <UserIcon className="h-6 w-6 text-accent" />
            </div>

            {account.status === 'loading' ? (
              <p className="mt-4 text-base text-muted">{t('home.accountLoading')}</p>
            ) : profile ? (
              <dl className="mt-4 divide-y divide-line">
                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="text-base text-muted">{t('profile.name')}</dt>
                  <dd className="text-lg font-bold text-ink">{profile.full_name}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="text-base text-muted">
                    {t('profile.preferredLanguage')}
                  </dt>
                  <dd className="text-lg font-bold text-ink">
                    {languageLabel(
                      isLanguage(profile.preferred_language)
                        ? profile.preferred_language
                        : 'en',
                    )}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-base leading-relaxed text-muted">
                {t('home.accountGuestText')}
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2">
              {profile ? (
                <Link
                  to="/profile"
                  className="inline-flex min-h-12 items-center gap-2 text-base font-semibold text-brand underline"
                >
                  {t('settings.viewProfile')}
                  <ArrowRightIcon className="h-5 w-5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signin"
                    className="inline-flex min-h-12 items-center gap-2 text-base font-semibold text-brand underline"
                  >
                    {t('auth.signIn')}
                    <ArrowRightIcon className="h-5 w-5" />
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-12 items-center gap-2 text-base font-semibold text-brand underline"
                  >
                    {t('auth.createAccount')}
                    <ArrowRightIcon className="h-5 w-5" />
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-heading">
        <h2 id="quick-heading" className="text-2xl font-bold text-ink">
          {t('home.quickTitle')}
        </h2>
        <ul className="mt-4 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => (
            <li key={action.labelKey}>
              <Link
                to={action.path}
                className="flex min-h-20 h-full items-center gap-3 rounded-card border-2 border-line bg-surface px-4 py-4 font-semibold text-ink no-underline shadow-card transition-colors hover:border-brand hover:bg-brand-soft"
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  {action.icon}
                </span>
                <span className="min-w-0 text-base">{t(action.labelKey)}</span>
                <ArrowRightIcon className="ml-auto h-5 w-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="ai-heading"
        className="rounded-card border-2 border-brand/30 bg-brand-soft p-6 shadow-card sm:p-10"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand text-brand-ink">
              <ChatIcon className="h-8 w-8" />
            </span>
            <h2
              id="ai-heading"
              className="mt-4 text-2xl font-bold leading-tight text-brand-soft-ink sm:text-3xl"
            >
              {t('home.aiTitle')}
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-brand-soft-ink">
              {t('home.aiText')}
            </p>
            <p className="mt-2 text-base leading-relaxed text-brand-soft-ink">
              {t('home.aiHint')}
            </p>
          </div>

          <div className="shrink-0">
            <ButtonLink to="/ai-companion" className="w-full sm:w-auto sm:min-w-64">
              {t('home.aiButton')}
            </ButtonLink>
          </div>
        </div>
      </section>

      <section aria-labelledby="tasks-heading">
        <h2 id="tasks-heading" className="text-2xl font-bold text-ink">
          {t('home.tasksTitle')}
        </h2>
        <ul className="mt-6 grid list-none gap-6 p-0 sm:grid-cols-2">
          {HOME_CARDS.map((card) => {
            const title = t(card.titleKey);
            return (
              <li key={card.path}>
                <Card
                  title={title}
                  icon={card.icon}
                  accent={card.path === '/care'}
                  footer={
                    <ButtonLink to={card.path} variant="secondary" fullWidth>
                      {t('common.openWith', { name: title })}
                    </ButtonLink>
                  }
                >
                  {t(card.textKey)}
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-labelledby="safety-heading"
        className="rounded-card border-2 border-line bg-surface p-6 shadow-card sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <ShieldIcon className="h-7 w-7" />
          </span>
          <div>
            <h2 id="safety-heading" className="text-2xl font-bold text-ink">
              {t('home.safetyTitle')}
            </h2>
            <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted">
              {t('safety.notice')}
            </p>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted">
              {t('home.safetyExtra')}
            </p>
            <Link
              to="/learning"
              className="mt-4 inline-flex min-h-12 items-center gap-2 text-base font-semibold text-brand underline"
            >
              {t('home.safetyLink')}
              <ArrowRightIcon className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
