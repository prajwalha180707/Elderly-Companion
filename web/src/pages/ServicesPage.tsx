import { useEffect, useMemo, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { GlobeIcon, ShieldIcon } from '../components/ui/icons';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionCard } from '../components/ui/SectionCard';
import { useTranslation } from '../hooks/useTranslation';
import type { TranslationKey } from '../i18n';
import {
  listDirectoryServices,
  listServiceCategories,
  type DirectoryService,
  type ServiceCategory,
} from '../features/services/api';

type LoadState = 'loading' | 'error' | 'ready';

const FEATURED_OFFICIAL_LINKS = [
  { nameKey: 'services.digilocker', textKey: 'services.digilockerText', href: 'https://www.digilocker.gov.in/' },
  { nameKey: 'services.umang', textKey: 'services.umangText', href: 'https://web.umang.gov.in/' },
  { nameKey: 'services.uidai', textKey: 'services.uidaiText', href: 'https://uidai.gov.in/' },
  { nameKey: 'services.nha', textKey: 'services.nhaText', href: 'https://nha.gov.in/' },
] as const;

const CATEGORY_LABELS: Record<string, TranslationKey> = {
  government: 'services.government',
  'government-services': 'services.government',
  banking: 'services.banking',
  payments: 'services.banking',
  'banking-payments': 'services.banking',
  travel: 'services.travel',
  communication: 'services.communication',
  daily: 'services.daily',
  'daily-needs': 'services.daily',
};

function safeHttpsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function formatVerificationDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}

export function ServicesPage() {
  const { t, language } = useTranslation();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<DirectoryService[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setState('loading');
    setCategories([]);
    setServices([]);
    void Promise.all([listServiceCategories(language), listDirectoryServices(language)])
      .then(([nextCategories, nextServices]) => {
        if (!active) return;
        setCategories(nextCategories);
        setServices(nextServices);
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [retry, language]);

  const grouped = useMemo(() => {
    const byId = new Map(categories.map((category) => [category.id, category]));
    const groups = new Map<string, { category: ServiceCategory | null; services: DirectoryService[] }>();
    for (const service of services) {
      const category = byId.get(service.category_id) ?? null;
      const key = category?.id ?? 'other';
      const group = groups.get(key) ?? { category, services: [] };
      group.services.push(service);
      groups.set(key, group);
    }
    return [...groups.values()];
  }, [categories, services]);

  const categoryTitle = (category: ServiceCategory | null): string => {
    if (!category) return t('services.otherCategory');
    const key = CATEGORY_LABELS[category.slug.toLowerCase()];
    return category.is_fallback && key ? t(key) : category.title;
  };

  return (
    <>
      <PageHeader
        title={t('nav.services')}
        description={t('page.services.description')}
        badge={<Badge tone="accent">{t('common.externalNote')}</Badge>}
      />

      <section aria-labelledby="featured-official-links-heading" className="mb-8">
        <h2 id="featured-official-links-heading" className="text-2xl font-bold text-ink">
          {t('services.verifiedTitle')}
        </h2>
        <p className="mt-2 max-w-3xl text-lg leading-relaxed text-muted">
          {t('services.verifiedText')}
        </p>
        <ul className="mt-4 grid list-none gap-5 p-0 md:grid-cols-2">
          {FEATURED_OFFICIAL_LINKS
            .filter((link) => !services.some((service) => service.is_verified && service.official_url === link.href))
            .map((link) => (
              <li key={link.nameKey} className="flex flex-col gap-3 rounded-card border-2 border-line bg-surface p-6">
                <h3 className="text-xl font-bold text-ink">{t(link.nameKey)}</h3>
                <p className="flex-1 text-base leading-relaxed text-muted">{t(link.textKey)}</p>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-14 items-center justify-center gap-2 rounded-control border-2 border-brand bg-surface px-5 py-3 text-lg font-semibold text-brand hover:bg-brand-soft focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <GlobeIcon className="h-5 w-5" />
                  {t('services.openOfficial')}
                </a>
              </li>
            ))}
        </ul>
      </section>

      <section aria-labelledby="service-directory-heading" className="flex flex-col gap-5">
        <div>
          <h2 id="service-directory-heading" className="text-2xl font-bold text-ink">
            {t('services.directoryTitle')}
          </h2>
          <p className="mt-2 max-w-3xl text-lg leading-relaxed text-muted">
            {t('services.directoryIntro')}
          </p>
          <p className="mt-2 flex items-start gap-2 text-base leading-relaxed text-muted">
            <ShieldIcon className="mt-1 h-5 w-5 shrink-0 text-accent" />
            {t('services.providedAsIs')}
          </p>
          {services.some((service) => service.is_fallback) || categories.some((category) => category.is_fallback) ? (
            <p role="status" className="mt-2 text-base text-muted">{t('services.translationFallback')}</p>
          ) : null}
        </div>

        {state === 'loading' ? (
          <p role="status" className="rounded-card border-2 border-line bg-surface p-6 text-lg text-ink">
            {t('services.directoryLoading')}
          </p>
        ) : null}

        {state === 'error' ? (
          <div role="alert" className="rounded-card border-2 border-danger bg-surface p-6">
            <p className="text-lg font-semibold text-ink">{t('services.directoryError')}</p>
            <Button className="mt-4" variant="secondary" onClick={() => setRetry((value) => value + 1)}>
              {t('services.directoryRetry')}
            </Button>
          </div>
        ) : null}

        {state === 'ready' && services.length === 0 ? (
          <div className="rounded-card border-2 border-line bg-surface p-6">
            <p className="text-xl font-bold text-ink">{t('services.directoryEmptyTitle')}</p>
            <p className="mt-2 text-lg leading-relaxed text-muted">{t('services.directoryEmptyText')}</p>
          </div>
        ) : null}

        {state === 'ready' && services.length > 0 ? (
          <div className="flex flex-col gap-8">
            {grouped.map(({ category, services: categoryServices }) => (
              <section key={category?.id ?? 'other'} aria-label={categoryTitle(category)}>
                <h3 className="text-xl font-bold text-ink">{categoryTitle(category)}</h3>
                {category?.description ? (
                  <p className="mt-1 text-base leading-relaxed text-muted">{category.description}</p>
                ) : null}
                <ul className="mt-4 grid list-none gap-5 p-0 sm:grid-cols-2">
                  {categoryServices.map((service) => {
                    const httpsUrl = safeHttpsUrl(service.official_url);
                    return (
                      <li key={service.id} className="flex h-full flex-col gap-3 rounded-card border-2 border-line bg-surface p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xl font-bold text-ink">{service.name}</h4>
                          <Badge tone={service.is_verified ? 'success' : 'neutral'}>
                            {service.is_verified ? t('services.verified') : t('services.unverified')}
                          </Badge>
                        </div>
                        {service.provider ? <p className="text-base font-semibold text-muted">{service.provider}</p> : null}
                        <p className="flex-1 text-base leading-relaxed text-muted">
                          {service.description ?? t('services.noDescription')}
                        </p>
                        {service.is_verified && service.verified_at ? (
                          <time dateTime={service.verified_at} className="text-sm text-muted">
                            {t('services.verifiedAt', { date: formatVerificationDate(service.verified_at, language) })}
                          </time>
                        ) : null}
                        {service.is_verified && httpsUrl ? (
                          <a
                            href={httpsUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-control border-2 border-brand bg-surface px-5 py-3 text-lg font-semibold text-brand hover:bg-brand-soft focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            <GlobeIcon className="h-5 w-5" />
                            {t('services.openOfficial')}
                          </a>
                        ) : service.is_verified ? (
                          <p role="note" className="text-base text-muted">{t('services.invalidLink')}</p>
                        ) : (
                          <p role="note" className="text-base text-muted">{t('services.unverifiedLink')}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        ) : null}
      </section>
      <SectionCard
        className="mt-8"
        title={t('services.safetyTitle')}
        description={t('services.safetyText')}
        icon={<ShieldIcon className="h-6 w-6" />}
        tone="accent"
      />
    </>
  );
}
