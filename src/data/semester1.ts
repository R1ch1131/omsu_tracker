import { LessonItem, LessonTypeWork, ScheduleDay, Subject } from '../types';

export const GROUP_INFO = {
  name: 'МММ-601-О-06',
  groupId: 18888,
  semester: 1,
  program: 'Прикладная математика и информатика',
  faculty: 'ФЦТМК',
  course: '1 курс · Магистратура',
};

export const TIME_SLOTS: Record<number, { start: string; end: string }> = {
  1: { start: '08:45', end: '10:20' },
  2: { start: '10:30', end: '12:05' },
  3: { start: '12:45', end: '14:20' },
  4: { start: '14:30', end: '16:05' },
  5: { start: '16:15', end: '17:50' },
  6: { start: '18:00', end: '19:35' },
  7: { start: '19:45', end: '21:20' },
  8: { start: '21:30', end: '23:05' },
};

export const SEMESTER_1_SUBJECTS: Subject[] = [
  {
    id: 'deeplearning',
    name: 'Технологии программирования и обучения глубоких сетей',
    shortName: 'Глубокие нейросети',
    controlForm: 'Экзамен',
    hours: 108,
    color: '#6366f1',
    teachers: ['Ушакова Евгения Валерьевна'],
    scheduleStatus: 'alternating',
    scheduleNote: 'Раз в 2 недели · Ср 16:15–19:35 · 4-201',
  },
  {
    id: 'multivariate',
    name: 'Анализ многомерных статистических данных',
    shortName: 'Многомерный стат. анализ',
    controlForm: 'Экзамен',
    hours: 144,
    color: '#0ea5e9',
    teachers: ['Агалаков Сергей Астафьевич'],
    scheduleStatus: 'alternating',
    scheduleNote: 'Черед. недели · Вт (/2) и Пт (/1) · 4-317',
    subgroups: ['1', '2'],
  },
  {
    id: 'genetic',
    name: 'Генетические алгоритмы',
    shortName: 'Генетические алгоритмы',
    controlForm: 'Экзамен',
    hours: 108,
    color: '#10b981',
    teachers: ['Еремеев Антон Валентинович'],
    scheduleStatus: 'alternating',
    scheduleNote: 'Раз в 2 недели · Ср 16:15–19:35 · 4-305',
  },
  {
    id: 'noncoop',
    name: 'Некооперативные игры',
    controlForm: 'Экзамен',
    shortName: 'Некооперативные игры',
    hours: 144,
    color: '#f59e0b',
    teachers: ['Ильев Виктор Петрович'],
    scheduleStatus: 'regular',
    scheduleNote: 'Каждую неделю · Чт 16:15 · 4-112',
  },
  {
    id: 'calendar',
    name: 'Календарное планирование',
    shortName: 'Календарное планирование',
    controlForm: 'Дифференцированный зачет',
    hours: 144,
    color: '#ec4899',
    teachers: ['Сервах Владимир Вицентьевич'],
    scheduleStatus: 'alternating',
    scheduleNote: 'Раз в 2 недели · Пн 16:15–19:35 · 4-206',
  },
  {
    id: 'english',
    name: 'Иностранный язык',
    shortName: 'Иностранный язык',
    controlForm: 'Зачет',
    hours: 144,
    color: '#8b5cf6',
    teachers: ['Данилова Светлана Валерьевна'],
    scheduleStatus: 'regular',
    scheduleNote: 'Каждую неделю · Чт 18:00 · 4-101',
  },
  {
    id: 'nir',
    name: 'Производственная практика: научно-исследовательская работа',
    shortName: 'НИР (Практика)',
    controlForm: 'Зачет',
    hours: 324,
    color: '#64748b',
    teachers: [],
    scheduleStatus: 'regular',
    scheduleNote: 'Пн, Вт, Чт, Пт · 08:45–16:05 · 4-0',
  },
  {
    id: 'tech-practice',
    name: 'Учебная практика: технологическая (проектно-технологическая) практика',
    shortName: 'Технологическая практика',
    controlForm: 'Зачет',
    hours: 72,
    color: '#14b8a6',
    teachers: [],
    scheduleStatus: 'not_in_grid',
    scheduleNote: 'Нет в расписании 30.11–19.12 (сверка по учебному плану)',
  },
  {
    id: 'history-math',
    name: 'История и методология математики и информатики',
    shortName: 'История и методология',
    controlForm: 'Зачет',
    hours: 72,
    color: '#f97316',
    teachers: [],
    scheduleStatus: 'not_in_grid',
    scheduleNote: 'Нет в расписании 30.11–19.12 (сверка по учебному плану)',
  },
];

export function matchSubjectId(rawName: string): string {
  const lower = rawName.toLowerCase();
  for (const subj of SEMESTER_1_SUBJECTS) {
    if (lower.includes(subj.name.toLowerCase())) {
      return subj.id;
    }
  }
  if (lower.includes('глубоких сетей')) return 'deeplearning';
  if (lower.includes('многомерных')) return 'multivariate';
  if (lower.includes('генетические')) return 'genetic';
  if (lower.includes('некооперативные')) return 'noncoop';
  if (lower.includes('календарное')) return 'calendar';
  if (lower.includes('иностранный')) return 'english';
  if (lower.includes('научно-исследовательская')) return 'nir';
  if (lower.includes('технологическая')) return 'tech-practice';
  if (lower.includes('история и методология')) return 'history-math';
  return 'unknown';
}

function makeNirBlocks(day: string): LessonItem[] {
  return [1, 2, 3, 4].map((slot) => ({
    id: `${day}-nir-${slot}`,
    day,
    timeSlot: slot,
    startTime: TIME_SLOTS[slot].start,
    endTime: TIME_SLOTS[slot].end,
    subjectId: 'nir',
    rawName: 'Производственная практика: научно-исследовательская работа ПРК_Р',
    typeWork: 'ПРК_Р',
    teacher: '—',
    room: '4-0',
  }));
}

function makeLesson(
  day: string,
  slot: number,
  subjectId: string,
  typeWork: LessonTypeWork,
  teacher: string,
  room: string,
  subgroup?: '1' | '2'
): LessonItem {
  const subject = SEMESTER_1_SUBJECTS.find((s) => s.id === subjectId);
  return {
    id: `${day}-${subjectId}-${slot}-${subgroup ?? 'all'}`,
    day,
    timeSlot: slot,
    startTime: TIME_SLOTS[slot].start,
    endTime: TIME_SLOTS[slot].end,
    subjectId,
    rawName: subject ? `${subject.name} ${typeWork}` : typeWork,
    typeWork,
    teacher,
    room,
    subgroup,
  };
}

// Snapshot verified from https://eservice.omsu.ru/schedule/#/schedule/group/18888 (30.11.2026 - 20.12.2026)
export const SEED_SCHEDULE_DAYS: ScheduleDay[] = [
  // Week 1: 30.11 - 06.12
  { day: '30.11.2026', lessons: [...makeNirBlocks('30.11.2026')] },
  {
    day: '01.12.2026',
    lessons: [
      ...makeNirBlocks('01.12.2026'),
      makeLesson('01.12.2026', 5, 'multivariate', 'Лаб', 'Агалаков Сергей Астафьевич', '4-317', '2'),
      makeLesson('01.12.2026', 6, 'multivariate', 'Лаб', 'Агалаков Сергей Астафьевич', '4-317', '2'),
    ],
  },
  {
    day: '02.12.2026',
    lessons: [
      makeLesson('02.12.2026', 5, 'genetic', 'Лек', 'Еремеев Антон Валентинович', '4-305'),
      makeLesson('02.12.2026', 6, 'genetic', 'Прак', 'Еремеев Антон Валентинович', '4-305'),
    ],
  },
  {
    day: '03.12.2026',
    lessons: [
      ...makeNirBlocks('03.12.2026'),
      makeLesson('03.12.2026', 5, 'noncoop', 'Лек', 'Ильев Виктор Петрович', '4-112'),
      makeLesson('03.12.2026', 6, 'english', 'Лаб', 'Данилова Светлана Валерьевна', '4-101'),
    ],
  },
  { day: '04.12.2026', lessons: [...makeNirBlocks('04.12.2026')] },

  // Week 2 (Current): 07.12 - 13.12
  {
    day: '07.12.2026',
    lessons: [
      ...makeNirBlocks('07.12.2026'),
      makeLesson('07.12.2026', 5, 'calendar', 'Лек', 'Сервах Владимир Вицентьевич', '4-206'),
      makeLesson('07.12.2026', 6, 'calendar', 'Прак', 'Сервах Владимир Вицентьевич', '4-206'),
    ],
  },
  { day: '08.12.2026', lessons: [...makeNirBlocks('08.12.2026')] },
  {
    day: '09.12.2026',
    lessons: [
      makeLesson('09.12.2026', 5, 'deeplearning', 'Лек', 'Ушакова Евгения Валерьевна', '4-201'),
      makeLesson('09.12.2026', 6, 'deeplearning', 'Лаб', 'Ушакова Евгения Валерьевна', '4-201'),
    ],
  },
  {
    day: '10.12.2026',
    lessons: [
      ...makeNirBlocks('10.12.2026'),
      makeLesson('10.12.2026', 5, 'noncoop', 'Лек', 'Ильев Виктор Петрович', '4-112'),
      makeLesson('10.12.2026', 6, 'english', 'Лаб', 'Данилова Светлана Валерьевна', '4-101'),
    ],
  },
  {
    day: '11.12.2026',
    lessons: [
      ...makeNirBlocks('11.12.2026'),
      makeLesson('11.12.2026', 5, 'multivariate', 'Лаб', 'Агалаков Сергей Астафьевич', '4-317', '1'),
      makeLesson('11.12.2026', 6, 'multivariate', 'Лаб', 'Агалаков Сергей Астафьевич', '4-317', '1'),
    ],
  },

  // Week 3: 14.12 - 20.12
  { day: '14.12.2026', lessons: [...makeNirBlocks('14.12.2026')] },
  {
    day: '15.12.2026',
    lessons: [
      ...makeNirBlocks('15.12.2026'),
      makeLesson('15.12.2026', 5, 'multivariate', 'Лаб', 'Агалаков Сергей Астафьевич', '4-317', '2'),
      makeLesson('15.12.2026', 6, 'multivariate', 'Лаб', 'Агалаков Сергей Астафьевич', '4-317', '2'),
    ],
  },
  {
    day: '16.12.2026',
    lessons: [
      makeLesson('16.12.2026', 5, 'genetic', 'Лек', 'Еремеев Антон Валентинович', '4-305'),
      makeLesson('16.12.2026', 6, 'genetic', 'Прак', 'Еремеев Антон Валентинович', '4-305'),
    ],
  },
  {
    day: '17.12.2026',
    lessons: [
      ...makeNirBlocks('17.12.2026'),
      makeLesson('17.12.2026', 5, 'noncoop', 'Лек', 'Ильев Виктор Петрович', '4-112'),
      makeLesson('17.12.2026', 6, 'english', 'Лаб', 'Данилова Светлана Валерьевна', '4-101'),
    ],
  },
  { day: '18.12.2026', lessons: [...makeNirBlocks('18.12.2026')] },
];
