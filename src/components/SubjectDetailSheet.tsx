import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { LabTask, Subject, WorkStatus, WorkType } from '../types';

interface SubjectDetailSheetProps {
  subject: Subject;
  tasks: LabTask[];
  onClose: () => void;
  onAddTask: (payload: {
    subjectId: string;
    title: string;
    type: WorkType;
    deadline?: string;
    note?: string;
  }) => void;
  onBatchAddLabs: (subjectId: string, count: number, type: WorkType) => void;
  onUpdateStatus: (taskId: string, status: WorkStatus) => void;
  onDeleteTask: (taskId: string) => void;
}

const WORK_TYPES: WorkType[] = ['Лаб', 'Практ', 'ДЗ', 'Отчёт'];

export const SubjectDetailSheet: React.FC<SubjectDetailSheetProps> = ({
  subject,
  tasks,
  onClose,
  onAddTask,
  onBatchAddLabs,
  onUpdateStatus,
  onDeleteTask,
}) => {
  const [showAddForm, setShowAddForm] = useState(tasks.length === 0);
  const [title, setTitle] = useState('');
  const [workType, setWorkType] = useState<WorkType>('Лаб');
  const [deadline, setDeadline] = useState('');
  const [note, setNote] = useState('');
  const [batchCount, setBatchCount] = useState(4);

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      subjectId: subject.id,
      title: trimmed,
      type: workType,
      deadline: deadline.trim() || undefined,
      note: note.trim() || undefined,
    });
    setTitle('');
    setDeadline('');
    setNote('');
    setShowAddForm(false);
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span
                className="badge"
                style={{ background: `${subject.color}26`, color: subject.color }}
              >
                {subject.controlForm}
              </span>
              <span className="badge badge-nir">{subject.hours} ч</span>
            </div>
            <div style={{ fontSize: 16.5, fontWeight: 700, lineHeight: 1.25 }}>
              {subject.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {subject.teachers.length > 0 ? subject.teachers.join(', ') : 'Преподаватель не указан'}
              {' · '}
              {subject.scheduleNote}
            </div>
          </div>
          <button
            className="icon-btn"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-scroll">
          {/* Progress Bar */}
          <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
              <span>Прогресс по работам</span>
              <span>
                {doneCount} / {tasks.length} ({pct}%)
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${pct}%`, background: subject.color }}
              />
            </div>
            {inProgressCount > 0 && (
              <div style={{ fontSize: 12, color: 'var(--amber)' }}>
                Сейчас в работе: {inProgressCount}
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn-primary"
              style={{ flex: 1 }}
              onClick={() => setShowAddForm((v) => !v)}
            >
              <Plus size={17} />
              {showAddForm ? 'Скрыть форму' : 'Добавить работу'}
            </button>
            <button
              className="btn-secondary"
              onClick={() => onBatchAddLabs(subject.id, batchCount, workType)}
              title="Создать серию работ автоматически"
            >
              <Layers size={15} />
              +{batchCount} {workType.toLowerCase()}
            </button>
            <select
              aria-label="Количество для пакетного создания"
              value={batchCount}
              onChange={(e) => setBatchCount(Number(e.target.value))}
              className="btn-secondary"
              style={{ width: 64, padding: '0 8px' }}
            >
              {[2, 3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  ×{n}
                </option>
              ))}
            </select>
          </div>

          {/* Add Single Task Form */}
          {showAddForm && (
            <form
              onSubmit={handleSubmit}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div className="chip-row">
                {WORK_TYPES.map((t) => (
                  <button
                    type="button"
                    key={t}
                    className={`chip ${workType === t ? 'active' : ''}`}
                    onClick={() => setWorkType(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input
                className="input"
                type="text"
                placeholder={`Название (например, ${workType} №${tasks.length + 1})`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  className="input"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  aria-label="Дедлайн"
                />
                <input
                  className="input"
                  type="text"
                  placeholder="Заметка"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary">
                Сохранить работу
              </button>
            </form>
          )}

          {/* Tasks List */}
          {tasks.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={26} style={{ opacity: 0.5 }} />
              <div>Пока нет добавленных лабораторных или заданий.</div>
              <div style={{ fontSize: 12 }}>
                Добавьте работу вручную выше или нажмите «+{batchCount} {workType.toLowerCase()}» для быстрого создания списка.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`task-card ${task.status === 'done' ? 'done' : ''}`}
                >
                  <div className="task-top">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="badge badge-lek">{task.type}</span>
                        {task.deadline && (
                          <span
                            className="badge"
                            style={{
                              background: 'var(--amber-soft)',
                              color: 'var(--amber)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            <Calendar size={10} />
                            {task.deadline.split('-').reverse().join('.')}
                          </span>
                        )}
                      </div>
                      <div className="task-title">{task.title}</div>
                      {task.note && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {task.note}
                        </div>
                      )}
                    </div>
                    <button
                      className="icon-btn"
                      style={{ width: 32, height: 32, borderRadius: 9 }}
                      onClick={() => onDeleteTask(task.id)}
                      aria-label="Удалить работу"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="status-pills">
                    <button
                      type="button"
                      className={`status-btn ${task.status === 'todo' ? 'active-todo' : ''}`}
                      onClick={() => onUpdateStatus(task.id, 'todo')}
                    >
                      Не начата
                    </button>
                    <button
                      type="button"
                      className={`status-btn ${task.status === 'in_progress' ? 'active-progress' : ''}`}
                      onClick={() => onUpdateStatus(task.id, 'in_progress')}
                    >
                      <Clock size={12} />
                      В работе
                    </button>
                    <button
                      type="button"
                      className={`status-btn ${task.status === 'done' ? 'active-done' : ''}`}
                      onClick={() => onUpdateStatus(task.id, 'done')}
                    >
                      <CheckCircle2 size={12} />
                      Сдана
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
