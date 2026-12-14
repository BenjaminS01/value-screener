import { ApiError, apiFetch } from './apiClient'

export type Role = 'ADMIN' | 'USER'

export interface AuthUser {
  username: string
  role: Role
  guest: boolean
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    return await apiFetch<AuthUser>('/api/auth/me', { handleUnauthorized: false })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null
    throw e
  }
}

export function login(username: string, password: string): Promise<AuthUser> {
  return apiFetch<AuthUser>('/api/auth/login', {
    method: 'POST',
    body: { username, password },
    handleUnauthorized: false,
  })
}

export function redeemAccessLink(code: string): Promise<AuthUser> {
  return apiFetch<AuthUser>('/api/auth/access-link', {
    method: 'POST',
    body: { code },
    handleUnauthorized: false,
  })
}

export async function logout(): Promise<void> {
  try {
    await apiFetch<void>('/api/auth/logout', { method: 'POST', handleUnauthorized: false })
  } catch (e) {
    // 401 means the session is already gone, which is what logout wants anyway.
    if (e instanceof ApiError && e.status === 401) return
    throw e
  }
}
