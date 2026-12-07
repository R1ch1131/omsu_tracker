import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Coffee,
  Eye,
  EyeOff,
  MapPin,
  User,
} from 'lucide-react';
import { LabTask, LessonItem, ScheduleDay, SubgroupFilter, Subject } from '../types';
import {
  addDays,
  formatDayHeading,
  formatRuDate,
  formatWeekRange,
  getMondayOfWeek,
  getTodayRuStr,
  getWeekDays,
  parseRuDate,
} from '../utils/date';

interface ScheduleViewProps {
  scheduleDays: ScheduleDay[];
  subjects: Subject[];
  tasks: LabTask[];
  subgroup: SubgroupFilter;
  hideNirBlocks: boolean;
  onChangeSubgroup: (s: SubgroupFilter) => void;
  onToggleHideNir: () => void;
  onSelectSubject: (subjectId: string) => void;
}

function getTypeBadgeClass(typeWork: LessonItem['typeWork']): string {
  switch (typeWork) {
    case 'Лек':
      return 'badge-lek';
    case 'Лаб':
      return 'badge-lab';
    case 'Прак':
      return 'badge-prak';
    default:
      return 'badge-nir';
  }
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  scheduleDays,
  subjects,
  tasks,
  subgroup,
  hideNirBlocks,
  onChangeSubgroup,
  onToggleHideNir,
  onSelectSubject,
}) => {
  const todayStr = getTodayRuStr();
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);
  const [weekMonday, setWeekMonday] = useState<Date>(() =>
    getMondayOfWeek(parseRuDate(todayStr))
  );
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const dayMap = useMemo(
    () => new Map(scheduleDays.map((d) => [d.day, d.lessons])),
    [scheduleDays]
  );

  const tasksBySubject = useMemo(() => {
    const map = new Map<string, { done: number; total: number }>();
    for (const t of tasks) {
      const prev = map.get(t.subjectId) ?? { done: 0, total: 0 };
      prev.total += 1;
      if (t.status === 'done') prev.done += 1;
      map.set(t.subjectId, prev);
    }
    return map;
  }, [tasks]);

  const weekDays = useMemo(() => getWeekDays(weekMonday), [weekMonday]);

  const filterLessons = (lessons: LessonItem[]) =>
    lessons.filter((l) => {
      if (subgroup !== 'all' && l.subgroup && l.subgroup !== subgroup) {
        return false;
      }
      return true;
    });

  const shiftWeek = (deltaWeeks: number) => {
    const nextMonday = addDays(weekMonday, deltaWeeks * 7);
    setWeekMonday(nextMonday);
    const currentWeekday = parseRuDate(selectedDay).getDay();
    const offset = currentWeekday === 0 ? 6 : currentWeekday - 1;
    setSelectedDay(formatRuDate(addDays(nextMonday, offset)));
  };

  const jumpToToday = () => {
    const todayDate = parseRuDate(todayStr);
    setWeekMonday(getMondayOfWeek(todayDate));
    setSelectedDay(todayStr);
  };

  const selectedLessons = filterLessons(dayMap.get(selectedDay) ?? []);
  const selectedNirLessons = selectedLessons.filter((l) => l.typeWork === 'ПРК_Р');
  const selectedVisibleLessons = hideNirBlocks
    ? selectedLessons.filter((l) => l.typeWork !== 'ПРК_Р')
    : selectedLessons;

  const isViewingToday = selectedDay === todayStr;

  const renderLessonCard = (lesson: LessonItem) => {
    const subj = subjectMap.get(lesson.subjectId);
    const stats = tasksBySubject.get(lesson.subjectId);
    const accentColor = subj?.color ?? '#64748b';
    const title = subj ? subj.shortName : lesson.rawName;

    return (
      <button
        key={lesson.id}
        type="button"
        className="lesson-card"
        onClick={() => subj && onSelectSubject(subj.id)}
      >
        <div className="lesson-accent" style={{ background: accentColor }} />
        <div className="lesson-body">
          <div className="lesson-top">
            <span className="lesson-time">
              {lesson.startTime} – {lesson.endTime}
            </span>
            <div className="badge-row">
              {lesson.subgroup && (
                <span className="badge badge-sub">ПГ {lesson.subgroup}</span>
              )}
              <span className={`badge ${getTypeBadgeClass(lesson.typeWork)}`}>
                {lesson.typeWork === 'ПРК_Р' ? 'НИР' : lesson.typeWork}
              </span>
            </div>
          </div>

          <div className="lesson-title">{title}</div>

          <div className="lesson-meta">
            <div className="lesson-meta-left">
              <span className="meta-item">
                <MapPin size={12} />
                {lesson.room}
              </span>
              {lesson.teacher !== '—' && (
                <span className="meta-item">
                  <User size={12} />
                  {lesson.teacher.split(' ').slice(0, 2).join(' ')}
                </span>
              )}
            </div>

            {stats && stats.total > 0 && (
              <span className="lab-mini-pill">
                <CheckSquare size={11} />
                {stats.done}/{stats.total}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <>
      {/* View Switch + Quick Filters */}
      <div className="segmented">
        <button
          type="button"
          className={`segmented-btn ${viewMode === 'day' ? 'active' : ''}`}
          onClick={() => setViewMode('day')}
        >
          День
        </button>
        <button
          type="button"
          className={`segmented-btn ${viewMode === 'week' ? 'active' : ''}`}
          onClick={() => setViewMode('week')}
        >
          Неделя
        </button>
      </div>

      {/* Subgroup & NIR Filter Chips */}
      <div className="chip-row">
        <button
          type="button"
          className={`chip ${subgroup === 'all' ? 'active' : ''}`}
          onClick={() => onChangeSubgroup('all')}
        >
          Обе подгр.
        </button>
        <button
          type="button"
          className={`chip ${subgroup === '1' ? 'active' : ''}`}
          onClick={() => onChangeSubgroup('1')}
        >
          ПГ 1
        </button>
        <button
          type="button"
          className={`chip ${subgroup === '2' ? 'active' : ''}`}
          onClick={() => onChangeSubgroup('2')}
        >
          ПГ 2
        </button>
        <button
          type="button"
          className={`chip ${hideNirBlocks ? 'active' : ''}`}
          onClick={onToggleHideNir}
        >
          {hideNirBlocks ? <EyeOff size={13} /> : <Eye size={13} />}
          {hideNirBlocks ? 'НИР свёрнут' : 'Свернуть НИР'}
        </button>
      </div>

      {/* Week Navigation */}
      <div className="week-controls">
        <button
          type="button"
          className="week-nav-btn"
          onClick={() => shiftWeek(-1)}
          aria-label="Предыдущая неделя"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="week-label-wrap">
          <span className="week-label">{formatWeekRange(weekMonday)}</span>
          {!isViewingToday && (
            <button type="button" className="today-btn" onClick={jumpToToday}>
              Сегодня
            </button>
          )}
        </div>
        <button
          type="button"
          className="week-nav-btn"
          onClick={() => shiftWeek(1)}
          aria-label="Следующая неделя"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {viewMode === 'day' ? (
        <>
          {/* 7-Day Strip */}
          <div className="days-strip">
            {weekDays.map((wd) => {
              const dayLessons = filterLessons(dayMap.get(wd.dayStr) ?? []);
              const hasRegularClass = dayLessons.some((l) => l.typeWork !== 'ПРК_Р');
              const hasNir = dayLessons.some((l) => l.typeWork === 'ПРК_Р');
              const isSelected = wd.dayStr === selectedDay;
              const isToday = wd.dayStr === todayStr;

              return (
                <button
                  key={wd.dayStr}
                  type="button"
                  className={`day-pill ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                  onClick={() => setSelectedDay(wd.dayStr)}
                >
                  <span className="day-wd">{wd.weekdayShort}</span>
                  <span className="day-num">{wd.dayNum}</span>
                  <span className="day-dots">
                    {hasRegularClass && <span className="dot class" />}
                    {hasNir && <span className="dot nir" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="section-heading">
            <span className="section-title">{formatDayHeading(selectedDay)}</span>
            <span className="section-meta">
              {selectedLessons.length > 0
                ? `${selectedLessons.length} пар`
                : 'Выходной'}
            </span>
          </div>

          {hideNirBlocks && selectedNirLessons.length > 0 && (
            <button
              type="button"
              className="nir-compact-banner"
              onClick={() => onSelectSubject('nir')}
            >
              <span>
                <strong>НИР (ПРК_Р)</strong> · {selectedNirLessons.length} пары (08:45–16:05 · 4-0)
              </span>
              <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Открыть →</span>
            </button>
          )}

          {selectedVisibleLessons.length === 0 ? (
            <div className="empty-state">
              <Coffee size={26} style={{ opacity: 0.55 }} />
              <div>
                {selectedNirLessons.length > 0 && hideNirBlocks
                  ? 'Очных пар в сетке больше нет (только утренний блок НИР).'
                  : 'На этот день занятий в расписании нет.'}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {selectedVisibleLessons.map(renderLessonCard)}
            </div>
          )}
        </>
      ) : (
        /* Week Overview Mode */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {weekDays.slice(0, 6).map((wd) => {
            const allLessons = filterLessons(dayMap.get(wd.dayStr) ?? []);
            const nirCount = allLessons.filter((l) => l.typeWork === 'ПРК_Р').length;
            const visible = hideNirBlocks
              ? allLessons.filter((l) => l.typeWork !== 'ПРК_Р')
              : allLessons;

            return (
              <div key={wd.dayStr} className="week-day-group">
                <div className="week-day-title">
                  <span>
                    {wd.weekdayFull}, {wd.dayNum} {wd.monthShort}
                    {wd.dayStr === todayStr ? ' · Сегодня' : ''}
                  </span>
                  {hideNirBlocks && nirCount > 0 && (
                    <span style={{ fontWeight: 500, fontSize: 11.5 }}>+НИР ({nirCount})</span>
                  )}
                </div>
                {visible.length === 0 ? (
                  <div
                    className="card"
                    style={{ padding: '10px 14px', fontSize: 12.5, color: 'var(--text-muted)' }}
                  >
                    {nirCount > 0 && hideNirBlocks ? 'Только НИР (08:45–16:05)' : 'Занятий нет'}
                  </div>
                ) : (
                  visible.map(renderLessonCard)
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
