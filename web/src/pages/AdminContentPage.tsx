import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { FormNotice } from '../components/ui/FormNotice';
import { PageHeader } from '../components/ui/PageHeader';
import { useAccount } from '../features/account/useAccount';
import { deleteAdminRecord, listAdminRecords, saveAdminRecord, type AdminRecord, type AdminResource } from '../features/admin/api';
import { useTranslation } from '../hooks/useTranslation';
import type { TranslationKey } from '../i18n';

const RESOURCES: AdminResource[] = ['learning/categories', 'learning/courses', 'learning/lessons', 'services/categories', 'services'];
const RESOURCE_LABELS: Record<AdminResource, TranslationKey> = {
  'learning/categories': 'admin.resource.learning.categories',
  'learning/courses': 'admin.resource.learning.courses',
  'learning/lessons': 'admin.resource.learning.lessons',
  'services/categories': 'admin.resource.services.categories',
  services: 'admin.resource.services',
};

function editPayload(resource: AdminResource, record: AdminRecord): Record<string, unknown> {
  const fields: Record<AdminResource, string[]> = {
    'learning/categories': ['slug', 'title', 'description', 'sort_order', 'is_active'],
    'learning/courses': ['category_id', 'slug', 'title', 'description', 'level', 'sort_order', 'is_published'],
    'learning/lessons': ['course_id', 'slug', 'title', 'summary', 'content', 'estimated_minutes', 'sort_order', 'is_published'],
    'services/categories': ['slug', 'title', 'description', 'sort_order', 'is_active'],
    services: ['category_id', 'slug', 'name', 'description', 'provider', 'official_url', 'is_verified', 'verified_at', 'is_active'],
  };
  const payload: Record<string, unknown> = {};
  for (const field of fields[resource]) if (field in record) payload[field] = record[field];
  if (resource.startsWith('learning/')) {
    const translationFields = resource === 'learning/lessons' ? ['title', 'summary', 'content'] : ['title', 'description'];
    const translations = Array.isArray(record.translations) ? record.translations : [];
    payload.translations = Object.fromEntries(translations.map((item) => {
      const translation = item as Record<string, unknown>;
      return [translation.locale, Object.fromEntries(translationFields.filter((field) => field in translation).map((field) => [field, translation[field]]))];
    }));
  }
  return payload;
}

export function AdminContentPage() {
  const { t } = useTranslation();
  const account = useAccount();
  const [resource, setResource] = useState<AdminResource>('learning/categories');
  const [records, setRecords] = useState<AdminRecord[]>([]);
  const [recordId, setRecordId] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError(false);
    try { setRecords(await listAdminRecords(resource)); }
    catch { setError(true); }
    finally { setLoading(false); }
  }, [resource]);
  useEffect(() => { void refresh(); setRecordId(''); setBody(''); }, [resource, account.profile?.is_admin, refresh]);

  async function save() {
    if (!body.trim() || saving) return;
    setSaving(true); setError(false); setSuccess(false);
    try {
      const data: unknown = JSON.parse(body);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('invalid_body');
      await saveAdminRecord(resource, data as Record<string, unknown>, recordId || undefined);
      setBody(''); setRecordId(''); setSuccess(true); await refresh();
    } catch { setError(true); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (!recordId || saving) return;
    setSaving(true); setError(false); setSuccess(false);
    try { await deleteAdminRecord(resource, recordId); setRecordId(''); setBody(''); setSuccess(true); await refresh(); }
    catch { setError(true); }
    finally { setSaving(false); }
  }

  if (account.status !== 'authenticated' || !account.profile?.is_admin) {
    return <FormNotice tone="error" title={t('admin.denied')}>{t('admin.deniedText')}</FormNotice>;
  }

  return <>
    <PageHeader title={t('admin.title')} description={t('admin.description')} />
    {error ? <FormNotice tone="error" title={t('admin.errorTitle')}>{t('admin.errorText')}</FormNotice> : null}
    {success ? <FormNotice tone="success" title={t('admin.saved')}>{t('admin.savedText')}</FormNotice> : null}
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="rounded-card border-2 border-line bg-surface p-5" aria-labelledby="admin-records-heading">
        <h2 id="admin-records-heading" className="text-xl font-bold text-ink">{t('admin.records')}</h2>
        <label className="mt-4 block text-base font-semibold" htmlFor="admin-resource">{t('admin.resource')}</label>
        <select id="admin-resource" className="mt-2 min-h-12 w-full rounded-control border-2 border-line bg-surface px-3" value={resource} onChange={(event) => setResource(event.target.value as AdminResource)}>
          {RESOURCES.map((value) => <option key={value} value={value}>{t(RESOURCE_LABELS[value])}</option>)}
        </select>
        {loading ? <p role="status" className="mt-4">{t('profile.loading')}</p> : null}
        {error ? <Button variant="secondary" onClick={() => void refresh()}>{t('admin.retry')}</Button> : null}
        {!loading && !error && records.length === 0 ? <p className="mt-4 text-muted">{t('admin.empty')}</p> : null}
        <ul className="mt-3 flex list-none flex-col gap-2 p-0">
          {records.map((record) => <li key={record.id}>
            <button type="button" className="min-h-12 w-full rounded-control border border-line p-3 text-left hover:bg-brand-soft" onClick={() => { setRecordId(record.id); setBody(JSON.stringify(editPayload(resource, record), null, 2)); }}>
              <span className="font-semibold">{String(record.title ?? record.name ?? record.slug ?? record.id)}</span>
              <span className="ml-2 text-sm text-muted">{record.is_published === false || record.is_active === false ? t('admin.draft') : t('admin.active')}</span>
            </button>
          </li>)}
        </ul>
      </section>
      <section className="rounded-card border-2 border-line bg-surface p-5" aria-labelledby="admin-editor-heading">
        <h2 id="admin-editor-heading" className="text-xl font-bold text-ink">{recordId ? t('admin.edit') : t('admin.create')}</h2>
        <p className="mt-2 leading-relaxed text-muted">{t('admin.editorHelp')}</p>
        {recordId ? <p className="mt-3 break-all text-sm text-muted">{t('admin.selectedId')}: {recordId}</p> : null}
        <label htmlFor="admin-record-json" className="mt-4 block text-base font-semibold">{t('admin.content')}</label>
        <textarea id="admin-record-json" value={body} onChange={(event) => setBody(event.target.value)} rows={14} spellCheck={false} className="mt-2 min-h-72 w-full rounded-control border-2 border-line bg-surface p-3 font-mono text-sm text-ink" />
        <div className="mt-4 flex flex-wrap gap-3">
          <Button disabled={saving || !body.trim()} onClick={() => void save()}>{saving ? t('admin.saving') : t('admin.save')}</Button>
          {recordId ? <Button variant="secondary" disabled={saving} onClick={() => void remove()}>{t('admin.delete')}</Button> : null}
          <Button variant="quiet" disabled={saving} onClick={() => { setRecordId(''); setBody(''); }}>{t('admin.clear')}</Button>
        </div>
      </section>
    </div>
  </>;
}
