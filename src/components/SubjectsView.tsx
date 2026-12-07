import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, PlusCircle } from 'lucide-react';
import { LabTask, Subject } from '../types';

interface SubjectsViewProps {
  subjects: Subject[];
  tasks: LabTask[];
  onSelectSubject: (subjectId: string) => void;
}

type SubjectFilter = 'all' | 'with_tasks' | 'exam' | 'credit';

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  tasks,
  onSelectSubject,
}) => {
  const [filter, setFilter] = useState<SubjectFilter>('all');

  const statsBySubject = useMemo(() => {
    const map = new Map<string, { total: number; done: number; inProgress: number }>();
    for (const s of subjects) {
      map.set(s.id, { total: 0, done: 0, inProgress: 0 });
    }
    for (const t of tasks) {
      const entry = map.get(t.subjectId);
      if (!entry) continue;
      entry.total += 1;
      if (t.status === 'done') entry.done += 1;
      if (t.status === 'in_progress') entry.inProgress += 1;
    }
    return map;
  }, [subjects, tasks]);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress').length;
  const remainingTasks = totalTasks - doneTasks;
  const overallPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const filteredSubjects = subjects.filter((s) => {
    const st = statsBySubject.get(s.id);
    if (filter === 'with_tasks') return (st?.total ?? 0) > 0;
    if (filter === 'exam') return s.controlForm === 'Экзамен';
    if (filter === 'credit') return s.controlForm !== 'Экзамен';
    return true;
  });

  return (
    <>
      {/* Overall Semester 1 Progress Card */}
      <div className="summary-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
              1 семестр · 9 дисциплин
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Трекер лабораторных
            </div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--sky)' }}>
            {overallPct}%
          </div>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${overallPct}%`,
              background: 'linear-gradient(90deg, #6366f1, #38bdf8)',
            }}
          />
        </div>

        <div className="summary-stats">
          <div className="stat-box">
            <span className="stat-val" style={{ color: 'var(--green)' }}>
              {doneTasks}
            </span>
            <span className="stat-lbl">Сдано</span>
          </div>
          <div className="stat-box">
            <span className="stat-val" style={{ color: 'var(--amber)' }}>
              {inProgressTasks}
            </span>
            <span className="stat-lbl">В работе</span>
          </div>
          <div className="stat-box">
            <span className="stat-val">{remainingTasks}</span>
            <span className="stat-lbl">Осталось</span>
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="chip-row">
        <button
          type="button"
          className={`chip ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Все ({subjects.length})
        </button>
        <button
          type="button"
          className={`chip ${filter === 'exam' ? 'active' : ''}`}
          onClick={() => setFilter('exam')}
        >
          Экзамены (4)
        </button>
        <button
          type="button"
          className={`chip ${filter === 'credit' ? 'active' : ''}`}
          onClick={() => setFilter('credit')}
        >
          Зачёты (5)
        </button>
        <button
          type="button"
          className={`chip ${filter === 'with_tasks' ? 'active' : ''}`}
          onClick={() => setFilter('with_tasks')}
        >
          С работами
        </button>
      </div>

      {/* Subject Cards */}
      {filteredSubjects.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={24} style={{ opacity: 0.55 }} />
          <div>По этому фильтру пока нет предметов с добавленными работами.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredSubjects.map((subj) => {
            const st = statsBySubject.get(subj.id) ?? { total: 0, done: 0, inProgress: 0 };
            const pct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;

            return (
              <button
                key={subj.id}
                type="button"
                className="subject-card"
                onClick={() => onSelectSubject(subj.id)}
              >
                <div className="subject-color-bar" style={{ background: subj.color }} />
                <div className="subject-content">
                  <div className="subject-header">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                      <div className="subject-name">{subj.name}</div>
                      <div className="subject-sub">
                        {subj.teachers.length > 0 ? subj.teachers[0] : subj.scheduleNote}
                      </div>
                    </div>
                    <ChevronRight size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  </div>

                  <div className="badge-row">
                    <span
                      className="badge"
                      style={{ background: `${subj.color}24`, color: subj.color }}
                    >
                      {subj.controlForm}
                    </span>
                    <span className="badge badge-nir">{subj.hours} ч</span>
                    {subj.scheduleStatus === 'not_in_grid' && (
                      <span className="badge" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
                        Нет в сетке
                      </span>
                    )}
                    {subj.scheduleStatus === 'alternating' && (
                      <span className="badge badge-lek">Чередование</span>
                    )}
                  </div>

                  {st.total > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%`, background: subj.color }}
                        />
                      </div>
                      <div className="subject-footer">
                        <span style={{ color: 'var(--text-secondary)' }}>
                          Выполнено: <strong style={{ color: 'var(--text)' }}>{st.done}</strong> из {st.total}
                        </span>
                        {st.inProgress > 0 && (
                          <span style={{ color: 'var(--amber)', fontWeight: 600 }}>
                            В работе: {st.inProgress}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        color: 'var(--accent-text)',
                        fontWeight: 600,
                      }}
                    >
                      <PlusCircle size={14} />
                      Добавить лабораторные / задания
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
};
