import { LabTask, UserSettings, WorkStatus } from '../types';

export interface AuthStatus {
  pinRequired: boolean;
  authorized: boolean;
}

export interface BootstrapResponse {
  dbConnected: boolean;
  tasks: LabTask[];
  settings: UserSettings | null;
}

export async function checkAuthStatus(): Promise<AuthStatus | null> {
  try {
    const res = await fetch('/api/auth/status', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as AuthStatus;
  } catch {
    return null;
  }
}

export async function verifyPin(pin: string): Promise<boolean> {
  const res = await fetch('/api/auth/verify', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  return res.ok;
}

export async function fetchBootstrap(): Promise<BootstrapResponse | null> {
  try {
    const res = await fetch('/api/bootstrap', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as BootstrapResponse;
  } catch {
    return null;
  }
}

export async function createTasksRemote(tasks: LabTask[]): Promise<boolean> {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tasks }),
  });
  return res.ok;
}

export async function updateTaskStatusRemote(
  taskId: string,
  status: WorkStatus
): Promise<boolean> {
  const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return res.ok;
}

export async function deleteTaskRemote(taskId: string): Promise<boolean> {
  const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  return res.ok;
}

export async function saveSettingsRemote(settings: UserSettings): Promise<boolean> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return res.ok;
}

export async function importBackupRemote(
  tasks: LabTask[],
  settings?: UserSettings
): Promise<boolean> {
  const res = await fetch('/api/import', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tasks, settings }),
  });
  return res.ok;
}
