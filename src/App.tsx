import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  GitCompareArrows,
  Lock,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import {
  GROUP_INFO,
  SEED_SCHEDULE_DAYS,
  SEMESTER_1_SUBJECTS,
} from './data/semester1';
import {
  LabTask,
  ScheduleDay,
  TabKey,
  UserSettings,
  WorkStatus,
  WorkType,
} from './types';
import {
  loadScheduleCache,
  loadSettings,
  loadTasks,
  saveScheduleCache,
  saveSettings,
  saveTasks,
} from './utils/storage';
import { fetchLiveSchedule } from './utils/scheduleApi';
import {
  checkAuthStatus,
  createTasksRemote,
  deleteTaskRemote,
  fetchBootstrap,
  importBackupRemote,
  saveSettingsRemote,
  updateTaskStatusRemote,
  verifyPin,
} from './utils/backendApi';
import { ScheduleView } from './components/ScheduleView';
import { SubjectsView } from './components/SubjectsView';
import { ReconcileView } from './components/ReconcileView';
import { SubjectDetailSheet } from './components/SubjectDetailSheet';

function createTaskId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('schedule');
  const [tasks, setTasks] = useState<LabTask[]>(() => loadTasks());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());

  const [dbConnected, setDbConnected] = useState(false);
  const [pinRequired, setPinRequired] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const initialCache = useMemo(() => loadScheduleCache(), []);
  const [scheduleDays, setScheduleDays] = useState<ScheduleDay[]>(
    () => initialCache?.days ?? SEED_SCHEDULE_DAYS
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(
    () => initialCache?.syncedAt ?? '07.12.2026 15:04'
  );
  const [isLiveSynced, setIsLiveSynced] = useState<boolean>(
    () => initialCache?.isLive ?? false
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const hydrateFromBackend = useCallback(async () => {
    const data = await fetchBootstrap();
    if (!data || !data.dbConnected) return;

    setDbConnected(true);
    if (data.settings) {
      setSettings(data.settings);
      saveSettings(data.settings);
    }

    const localTasks = loadTasks();
    if (data.tasks.length === 0 && localTasks.length > 0) {
      const ok = await createTasksRemote(localTasks);
      if (ok) {
        showToast('Локальные работы перенесены в облачную БД');
      }
      return;
    }

    setTasks(data.tasks);
    saveTasks(data.tasks);
  }, [showToast]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const auth = await checkAuthStatus();
      if (cancelled || !auth) return;
      if (auth.pinRequired && !auth.authorized) {
        setPinRequired(true);
        setAuthorized(false);
        return;
      }
      await hydrateFromBackend();
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateFromBackend]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const ok = await verifyPin(pinInput);
    if (!ok) {
      setPinError('Неверный PIN-код');
      return;
    }
    setAuthorized(true);
    setPinInput('');
    await hydrateFromBackend();
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (dbConnected) {
        void saveSettingsRemote(next);
      }
      return next;
    });
  };

  const handleSyncSchedule = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      const { days } = await fetchLiveSchedule();
      const now = new Date();
      const formatted = `${String(now.getDate()).padStart(2, '0')}.${String(
        now.getMonth() + 1
      ).padStart(2, '0')}.${now.getFullYear()} ${String(now.getHours()).padStart(
        2,
        '0'
      )}:${String(now.getMinutes()).padStart(2, '0')}`;

      setScheduleDays(days);
      setLastSyncedAt(formatted);
      setIsLiveSynced(true);
      saveScheduleCache({ days, syncedAt: formatted, isLive: true });
      showToast('Расписание обновлено с eservice.omsu.ru');
    } catch {
      showToast('Офлайн-режим: используется локальный снимок');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddTask = (payload: {
    subjectId: string;
    title: string;
    type: WorkType;
    deadline?: string;
    note?: string;
  }) => {
    const now = new Date().toISOString();
    const newTask: LabTask = {
      id: createTaskId(),
      subjectId: payload.subjectId,
      title: payload.title,
      type: payload.type,
      status: 'todo',
      deadline: payload.deadline,
      note: payload.note,
      createdAt: now,
      updatedAt: now,
    };
    setTasks((prev) => [newTask, ...prev]);
    showToast('Работа добавлена');
    if (dbConnected) {
      void createTasksRemote([newTask]).then((ok) => {
        if (!ok) showToast('Ошибка сохранения в БД');
      });
    }
  };

  const handleBatchAddLabs = (subjectId: string, count: number, type: WorkType) => {
    const existingCount = tasks.filter(
      (t) => t.subjectId === subjectId && t.type === type
    ).length;
    const now = new Date().toISOString();
    const created: LabTask[] = Array.from({ length: count }, (_, idx) => ({
      id: createTaskId(),
      subjectId,
      title: `${type} №${existingCount + idx + 1}`,
      type,
      status: 'todo',
      createdAt: now,
      updatedAt: now,
    }));
    setTasks((prev) => [...prev, ...created]);
    showToast(`Добавлено: ${count} (${type.toLowerCase()})`);
    if (dbConnected) {
      void createTasksRemote(created).then((ok) => {
        if (!ok) showToast('Ошибка сохранения в БД');
      });
    }
  };

  const handleUpdateStatus = (taskId: string, status: WorkStatus) => {
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status, updatedAt: now } : t))
    );
    if (dbConnected) {
      void updateTaskStatusRemote(taskId, status).then((ok) => {
        if (!ok) showToast('Ошибка обновления в БД');
      });
    }
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    showToast('Удалено');
    if (dbConnected) {
      void deleteTaskRemote(taskId).then((ok) => {
        if (!ok) showToast('Ошибка удаления в БД');
      });
    }
  };

  const handleImportData = (importedTasks: LabTask[], importedSettings?: UserSettings) => {
    setTasks(importedTasks);
    if (importedSettings) {
      setSettings((prev) => ({ ...prev, ...importedSettings }));
    }
    showToast('Данные восстановлены из JSON');
    if (dbConnected) {
      void importBackupRemote(importedTasks, importedSettings).then((ok) => {
        if (!ok) showToast('Ошибка импорта в БД');
      });
    }
  };

  const selectedSubject = useMemo(
    () => SEMESTER_1_SUBJECTS.find((s) => s.id === selectedSubjectId) ?? null,
    [selectedSubjectId]
  );

  const selectedSubjectTasks = useMemo(
    () =>
      selectedSubjectId
        ? tasks.filter((t) => t.subjectId === selectedSubjectId)
        : [],
    [tasks, selectedSubjectId]
  );

  if (pinRequired && !authorized) {
    return (
      <div className="app-viewport">
        <div
          className="app-shell"
          style={{ justifyContent: 'center', padding: '24px 20px' }}
        >
          <form
            onSubmit={handlePinSubmit}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 20 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lock size={20} />
              </div>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>ОмГУ Трекер</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Введите PIN-код доступа
                </div>
              </div>
            </div>

            <input
              className="input"
              type="password"
              inputMode="numeric"
              placeholder="PIN-код"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              autoFocus
              required
            />

            {pinError && (
              <div style={{ fontSize: 12.5, color: 'var(--red)', fontWeight: 600 }}>
                {pinError}
              </div>
            )}

            <button type="submit" className="btn-primary">
              Войти
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      <div className="app-shell">
        {toast && <div className="toast">{toast}</div>}

        {/* Top Sticky Header */}
        <header className="top-header">
          <div className="header-row">
            <div className="brand-block">
              <div className="brand-title">
                <span>ОмГУ Трекер</span>
                <span className="group-pill">{GROUP_INFO.name}</span>
              </div>
              <div className="brand-subtitle">
                1 семестр · {GROUP_INFO.program}
              </div>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() =>
                  updateSettings({
                    theme: settings.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label="Переключить тему"
              >
                {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button
                type="button"
                className={`icon-btn ${isSyncing ? 'spinning' : ''}`}
                onClick={handleSyncSchedule}
                aria-label="Обновить расписание"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Body */}
        <main className="main-content">
          {activeTab === 'schedule' && (
            <ScheduleView
              scheduleDays={scheduleDays}
              subjects={SEMESTER_1_SUBJECTS}
              tasks={tasks}
              subgroup={settings.subgroup}
              hideNirBlocks={settings.hideNirBlocks}
              onChangeSubgroup={(subgroup) => updateSettings({ subgroup })}
              onToggleHideNir={() =>
                updateSettings({ hideNirBlocks: !settings.hideNirBlocks })
              }
              onSelectSubject={setSelectedSubjectId}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsView
              subjects={SEMESTER_1_SUBJECTS}
              tasks={tasks}
              onSelectSubject={setSelectedSubjectId}
            />
          )}

          {activeTab === 'reconcile' && (
            <ReconcileView
              subjects={SEMESTER_1_SUBJECTS}
              tasks={tasks}
              settings={settings}
              dbConnected={dbConnected}
              lastSyncedAt={lastSyncedAt}
              isLiveSynced={isLiveSynced}
              isSyncing={isSyncing}
              onSyncSchedule={handleSyncSchedule}
              onUpdateSettings={updateSettings}
              onSelectSubject={setSelectedSubjectId}
              onImportData={handleImportData}
            />
          )}
        </main>

        {/* Fixed iOS Bottom Tab Bar */}
        <nav className="bottom-nav" aria-label="Навигация">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'schedule' ? 'active' : ''}`}
            onClick={() => setActiveTab('schedule')}
          >
            <CalendarDays size={21} />
            <span>Расписание</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'subjects' ? 'active' : ''}`}
            onClick={() => setActiveTab('subjects')}
          >
            <CheckSquare size={21} />
            <span>Предметы</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'reconcile' ? 'active' : ''}`}
            onClick={() => setActiveTab('reconcile')}
          >
            <GitCompareArrows size={21} />
            <span>Сверка</span>
          </button>
        </nav>

        {/* Bottom Sheet for Subject Labs */}
        {selectedSubject && (
          <SubjectDetailSheet
            subject={selectedSubject}
            tasks={selectedSubjectTasks}
            onClose={() => setSelectedSubjectId(null)}
            onAddTask={handleAddTask}
            onBatchAddLabs={handleBatchAddLabs}
            onUpdateStatus={handleUpdateStatus}
            onDeleteTask={handleDeleteTask}
          />
        )}
      </div>
    </div>
  );
}

export default App;
