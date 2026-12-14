import { apiFetch } from './apiClient'

export interface AccessLinkItem {
  id: string
  label: string
  createdAt: string
  validUntil: string
  lastUsedAt: string | null
}

export type CreatedAccessLink = Omit<AccessLinkItem, 'lastUsedAt'> & { code: string }

export function listAccessLinks(): Promise<AccessLinkItem[]> {
  return apiFetch<AccessLinkItem[]>('/api/admin/access-links')
}

export function createAccessLink(label: string, validDays: number): Promise<CreatedAccessLink> {
  return apiFetch<CreatedAccessLink>('/api/admin/access-links', { method: 'POST', body: { label, validDays } })
}

export async function revokeAccessLink(id: string): Promise<void> {
  await apiFetch<void>(`/api/admin/access-links/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
