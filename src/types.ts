export type ControlForm = 'Экзамен' | 'Дифференцированный зачет' | 'Зачет';

export type ScheduleStatus = 'regular' | 'alternating' | 'not_in_grid';

export type Subgroup = '1' | '2';
export type SubgroupFilter = 'all' | Subgroup;

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  controlForm: ControlForm;
  hours: number;
  color: string;
  teachers: string[];
  scheduleStatus: ScheduleStatus;
  scheduleNote: string;
  subgroups?: Subgroup[];
}

export type WorkType = 'Лаб' | 'Практ' | 'ДЗ' | 'Отчёт';
export type WorkStatus = 'todo' | 'in_progress' | 'done';

export interface LabTask {
  id: string;
  subjectId: string;
  title: string;
  type: WorkType;
  status: WorkStatus;
  deadline?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export type LessonTypeWork = 'Лек' | 'Прак' | 'Лаб' | 'ПРК_Р';

export interface LessonItem {
  id: string;
  day: string; // DD.MM.YYYY
  timeSlot: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  rawName: string;
  typeWork: LessonTypeWork;
  teacher: string;
  room: string;
  subgroup?: Subgroup;
}

export interface ScheduleDay {
  day: string; // DD.MM.YYYY
  lessons: LessonItem[];
}

export type ThemeMode = 'dark' | 'light';

export type TabKey = 'schedule' | 'subjects' | 'reconcile';

export interface UserSettings {
  subgroup: SubgroupFilter;
  hideNirBlocks: boolean;
  theme: ThemeMode;
}
