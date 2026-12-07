import { LabTask, ScheduleDay, UserSettings } from '../types';

const TASKS_KEY = 'omsu_tracker_tasks_v1';
const SETTINGS_KEY = 'omsu_tracker_settings_v1';
const SCHEDULE_CACHE_KEY = 'omsu_tracker_schedule_cache_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  subgroup: 'all',
  hideNirBlocks: false,
  theme: 'dark',
};

export function loadTasks(): LabTask[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: LabTask[]): void {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ScheduleCache {
  days: ScheduleDay[];
  syncedAt: string;
  isLive: boolean;
}

export function loadScheduleCache(): ScheduleCache | null {
  try {
    const raw = localStorage.getItem(SCHEDULE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ScheduleCache;
  } catch {
    return null;
  }
}

export function saveScheduleCache(cache: ScheduleCache): void {
  try {
    localStorage.setItem(SCHEDULE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}
