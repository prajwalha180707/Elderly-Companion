import { authorizedRequest } from '../account/accountApi';

export type AdminResource = 'learning/categories' | 'learning/courses' | 'learning/lessons' | 'services/categories' | 'services';
export type AdminRecord = Record<string, unknown> & { id: string; title?: string; name?: string; slug?: string; is_active?: boolean; is_published?: boolean };

export function listAdminRecords(resource: AdminResource): Promise<AdminRecord[]> {
  return authorizedRequest<AdminRecord[]>(`/admin/${resource}`);
}

export function saveAdminRecord(resource: AdminResource, body: Record<string, unknown>, id?: string): Promise<AdminRecord> {
  return authorizedRequest<AdminRecord>(`/admin/${resource}${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST', body: JSON.stringify(body),
  });
}

export function deleteAdminRecord(resource: AdminResource, id: string): Promise<void> {
  return authorizedRequest<void>(`/admin/${resource}/${id}`, { method: 'DELETE' });
}
