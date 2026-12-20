import type { Workspace } from './types'

const keyName = 'warmroute-workspace-key'
function workspaceKey() {
  let key = localStorage.getItem(keyName)
  if (!key || !/^[0-9a-f]{64}$/.test(key)) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), value => value.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(keyName, key)
  }
  return key
}

export class WorkspaceError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function api(path: string, method = 'GET', body?: object): Promise<Workspace> {
  const response = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Workspace-Key': workspaceKey() },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const type = response.headers.get('content-type')
  if (!type?.includes('application/json')) throw new WorkspaceError('Could not reach the WarmRoute API. Check that the backend is running.', response.status)
  const data = await response.json()
  if (!response.ok) throw new WorkspaceError(data.error || 'The request failed.', response.status)
  return data
}

export async function storageName(): Promise<string> {
  const response = await fetch('/api/health', { cache: 'no-store' })
  if (!response.ok) throw new Error('API unavailable')
  const data = await response.json()
  return data.framework === "aws-chalice" ? "aws-chalice" : data.storage
}
