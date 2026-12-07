import { GROUP_INFO, matchSubjectId, TIME_SLOTS } from '../data/semester1';
import { LessonItem, LessonTypeWork, ScheduleDay, Subgroup } from '../types';

interface OmsuRawLesson {
  id: number;
  day: string;
  time: number;
  lesson: string;
  type_work: string;
  teacher: string;
  group: string;
  auditCorps: string;
}

interface OmsuScheduleResponse {
  success: boolean;
  data: Array<{
    day: string;
    lessons: OmsuRawLesson[];
  }>;
}

function normalizeTypeWork(typeWork: string): LessonTypeWork {
  if (typeWork === 'Лек' || typeWork === 'Прак' || typeWork === 'Лаб' || typeWork === 'ПРК_Р') {
    return typeWork;
  }
  if (typeWork.toLowerCase().includes('лек')) return 'Лек';
  if (typeWork.toLowerCase().includes('лаб')) return 'Лаб';
  if (typeWork.toLowerCase().includes('прк')) return 'ПРК_Р';
  return 'Прак';
}

function extractSubgroup(groupName: string): Subgroup | undefined {
  if (groupName.endsWith('/1')) return '1';
  if (groupName.endsWith('/2')) return '2';
  return undefined;
}

export async function fetchLiveSchedule(): Promise<{ days: ScheduleDay[]; source: 'proxy' | 'direct' }> {
  const endpoints: Array<{ url: string; source: 'proxy' | 'direct' }> = [
    { url: `/omsu-schedule-api/schedule/group/${GROUP_INFO.groupId}`, source: 'proxy' },
    { url: `https://eservice.omsu.ru/schedule/backend/schedule/group/${GROUP_INFO.groupId}`, source: 'direct' },
  ];

  let lastError: unknown = null;

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint.url, { headers: { Accept: 'application/json' } });
      if (!res.ok) continue;
      const json = (await res.json()) as OmsuScheduleResponse;
      if (!json?.success || !Array.isArray(json.data)) continue;

      const days: ScheduleDay[] = json.data.map((entry) => ({
        day: entry.day,
        lessons: entry.lessons
          .slice()
          .sort((a, b) => a.time - b.time)
          .map((item): LessonItem => {
            const slot = TIME_SLOTS[item.time] ?? { start: '00:00', end: '00:00' };
            return {
              id: String(item.id),
              day: item.day,
              timeSlot: item.time,
              startTime: slot.start,
              endTime: slot.end,
              subjectId: matchSubjectId(item.lesson),
              rawName: item.lesson,
              typeWork: normalizeTypeWork(item.type_work),
              teacher: item.teacher === '-' ? '—' : item.teacher,
              room: item.auditCorps || '—',
              subgroup: extractSubgroup(item.group),
            };
          }),
      }));

      return { days, source: endpoint.source };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error('Не удалось загрузить расписание с eservice.omsu.ru');
}
