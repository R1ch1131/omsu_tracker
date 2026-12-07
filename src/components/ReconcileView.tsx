import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  Moon,
  RefreshCw,
  Share,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { LabTask, Subject, UserSettings } from '../types';

interface ReconcileViewProps {
  subjects: Subject[];
  tasks: LabTask[];
  settings: UserSettings;
  dbConnected: boolean;
  lastSyncedAt: string;
  isLiveSynced: boolean;
  isSyncing: boolean;
  onSyncSchedule: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSelectSubject: (subjectId: string) => void;
  onImportData: (tasks: LabTask[], settings?: UserSettings) => void;
}

export const ReconcileView: React.FC<ReconcileViewProps> = ({
  subjects,
  tasks,
  settings,
  dbConnected,
  lastSyncedAt,
  isLiveSynced,
  isSyncing,
  onSyncSchedule,
  onUpdateSettings,
  onSelectSubject,
  onImportData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const regularSubjects = subjects.filter((s) => s.scheduleStatus === 'regular');
  const alternatingSubjects = subjects.filter((s) => s.scheduleStatus === 'alternating');
  const missingSubjects = subjects.filter((s) => s.scheduleStatus === 'not_in_grid');

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      group: 'МММ-601-О-06',
      semester: 1,
      tasks,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omsu-mmm601-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.tasks)) {
        onImportData(parsed.tasks, parsed.settings);
      }
    } catch {
      // Handled gracefully if invalid JSON
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      {/* Reconciliation Summary */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-heading">
          <span className="section-title">Сверка: план vs расписание</span>
          <span className="badge badge-lek">1 сем · 9 из 9</span>
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          Сопоставление учебного плана из <code>sinfo</code> с расписанием группы{' '}
          <strong>МММ-601-О-06</strong> за 3 недели (30.11 – 19.12).
        </div>

        {/* Missing from grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--amber)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={14} />
            Не найдены в текущей сетке ({missingSubjects.length})
          </div>
          {missingSubjects.map((s) => (
            <button
              key={s.id}
              type="button"
              className="task-card"
              style={{ textAlign: 'left', borderColor: 'rgba(245, 158, 11, 0.32)' }}
              onClick={() => onSelectSubject(s.id)}
            >
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{s.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {s.controlForm} · {s.hours} ч · Нажмите, чтобы добавить задания
              </div>
            </button>
          ))}
        </div>

        {/* Alternating weeks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sky)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={13} />
            Чередуются по неделям / подгруппам ({alternatingSubjects.length})
          </div>
          {alternatingSubjects.map((s) => (
            <button
              key={s.id}
              type="button"
              className="task-card"
              style={{ textAlign: 'left' }}
              onClick={() => onSelectSubject(s.id)}
            >
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{s.shortName}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.scheduleNote}</div>
            </button>
          ))}
        </div>

        {/* Weekly */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} />
            Идут каждую неделю ({regularSubjects.length})
          </div>
          {regularSubjects.map((s) => (
            <button
              key={s.id}
              type="button"
              className="task-card"
              style={{ textAlign: 'left' }}
              onClick={() => onSelectSubject(s.id)}
            >
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{s.shortName}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.scheduleNote}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Sync & Appearance Settings */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="section-title">Настройки и синхронизация</span>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Хранилище лабораторных</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {dbConnected ? 'PostgreSQL (облачная БД активна)' : 'Локально в браузере (localStorage)'}
            </div>
          </div>
          <span
            className="badge"
            style={{
              background: dbConnected ? 'var(--green-soft)' : 'var(--amber-soft)',
              color: dbConnected ? 'var(--green)' : 'var(--amber)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {dbConnected ? <Cloud size={12} /> : <HardDrive size={12} />}
            {dbConnected ? 'Облако' : 'Локально'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Оформление</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {settings.theme === 'dark' ? 'Тёмная тема' : 'Светлая тема'}
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
          >
            {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {settings.theme === 'dark' ? 'Светлая' : 'Тёмная'}
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Расписание ОмГУ</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {isLiveSynced ? `Обновлено: ${lastSyncedAt}` : `Снимок: ${lastSyncedAt}`}
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={onSyncSchedule}
            disabled={isSyncing}
          >
            <RefreshCw size={15} />
            {isSyncing ? 'Загрузка...' : 'Обновить'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className="btn-secondary" onClick={handleExport}>
            <Download size={15} />
            Экспорт JSON
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            Импорт JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
      </div>

      {/* iPhone Home Screen Guide */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          type="button"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
          onClick={() => setShowIosGuide((v) => !v)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700 }}>
            <Smartphone size={17} color="var(--sky)" />
            Как добавить на экран iPhone 15
          </span>
          <span style={{ fontSize: 12, color: 'var(--accent-text)', fontWeight: 600 }}>
            {showIosGuide ? 'Скрыть' : 'Открыть'}
          </span>
        </button>

        {showIosGuide && (
          <ol
            style={{
              margin: 0,
              paddingLeft: 18,
              fontSize: 13,
              color: 'var(--text-secondary)',
              lineHeight: 1.55,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <li>Откройте сайт в браузере <strong>Safari</strong> на iPhone 15.</li>
            <li>
              Нажмите кнопку <strong>Поделиться</strong>{' '}
              <Share size={13} style={{ verticalAlign: 'middle' }} /> внизу экрана.
            </li>
            <li>
              Выберите пункт <strong>«На экран „Домой“»</strong> и подтвердите.
            </li>
            <li>
              Приложение откроется на весь экран без адресной строки с учётом Dynamic Island и нижней полосы.
            </li>
          </ol>
        )}
      </div>
    </>
  );
};
