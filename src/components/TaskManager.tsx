/**
 * TaskManager — the authenticated StudyFlow productivity workspace.
 * Coordinates Dashboard, Task Management (List & Table), Calendar,
 * Study Analytics, Voice Assistant, Thank You experience, Settings, and Profile.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  NavView,
  Task,
  TaskApi,
  TaskFilterPriority,
  TaskFilterStatus,
  TaskInputOptions,
  TaskPriority,
  TaskSort,
  ToastItem,
  UserPreferences,
  ViewMode,
} from '../types';
import { getPriorityRank, isTaskOverdue, parseDeadlineKey } from '../utils/date';
import { studyAudio } from '../utils/audioEngine';
import AnalyticsView from './AnalyticsView';
import CalendarView from './CalendarView';
import ConfirmDialog from './ConfirmDialog';
import DashboardView from './DashboardView';
import {
  AlertCircleIcon,
  AllDoneIllustration,
  CheckCircleIcon,
  CloseIcon,
  EmptyTasksIllustration,
  ListIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TableIcon,
} from './Icons';
import Navbar from './Navbar';
import ProfileView from './ProfileView';
import SettingsView from './SettingsView';
import Sidebar from './Sidebar';
import TaskItem from './TaskItem';
import TaskModal from './TaskModal';
import TaskTable from './TaskTable';
import ThankYouView from './ThankYouView';
import VoiceAssistantView from './VoiceAssistantView';

interface Props {
  api: TaskApi;
  username?: string;
  onSignOut?: () => void;
}

const MAX_TITLE_LENGTH = 200;

export default function TaskManager({ api, username, onSignOut }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>({
    dailyGoal: 5,
    studyFocusMinutes: 25,
    reducedMotion: false,
    voiceEnabled: true,
    ambientSoundEnabled: false,
    soundEffectsEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [error, setError] = useState('');

  // Quick add form state
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newDeadline, setNewDeadline] = useState('');
  const [adding, setAdding] = useState(false);

  // Navigation & filtering
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskFilterStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskFilterPriority>('all');
  const [sortBy, setSortBy] = useState<TaskSort>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Modals & toasts
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [modalInitialDeadline, setModalInitialDeadline] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      toastTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    studyAudio.setSfxEnabled(preferences.soundEffectsEnabled ?? true);
  }, [preferences.soundEffectsEnabled]);

  const pushToast = useCallback((message: string, variant: ToastItem['variant'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    toastTimers.current.push(timer);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, prefs] = await Promise.all([
        api.getTasks(),
        api.getPreferences ? api.getPreferences().catch(() => null) : Promise.resolve(null),
      ]);
      setTasks([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      if (prefs) {
        setPreferences((prev) => ({ ...prev, ...prefs }));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  async function createTaskWithOptions(
    rawTitle: string,
    options?: TaskInputOptions,
  ): Promise<boolean> {
    const title = rawTitle.trim();
    if (!title) return false;
    if (title.length > MAX_TITLE_LENGTH) {
      setError(`Task title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return false;
    }

    setAdding(true);
    setError('');
    try {
      const task = await api.createTask(title, options);
      setTasks((prev) => [task, ...prev]);
      if (preferences.soundEffectsEnabled) {
        studyAudio.playChime('start');
      }
      pushToast('Task added to your list');
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add task.');
      return false;
    } finally {
      setAdding(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const ok = await createTaskWithOptions(newTitle, {
      priority: newPriority,
      deadline: newDeadline.trim() ? newDeadline.trim() : null,
    });
    if (ok) {
      setNewTitle('');
      setNewDeadline('');
      setNewPriority('medium');
    }
  }

  async function handleToggle(id: string) {
    try {
      const updated = await api.toggleTask(id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      if (updated.completed && preferences.soundEffectsEnabled) {
        studyAudio.playChime('complete');
      }
      pushToast(
        updated.completed ? 'Task marked as completed' : 'Task moved back to pending',
        'info',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update task.');
    }
  }

  async function handleEdit(id: string, title: string, options?: TaskInputOptions) {
    try {
      const updated = await api.updateTask(id, title, options);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      pushToast('Task updated');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save task.');
    }
  }

  function requestDelete(id: string) {
    const target = tasks.find((t) => t.id === id) ?? null;
    setDeleteTarget(target);
  }

  async function deleteTaskDirect(id: string): Promise<boolean> {
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      pushToast('Task deleted', 'info');
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task.');
      return false;
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    await deleteTaskDirect(id);
  }

  async function handleSavePreferences(nextPrefs: UserPreferences): Promise<boolean> {
    if (!api.savePreferences) {
      setPreferences(nextPrefs);
      return true;
    }
    setSavingPrefs(true);
    setError('');
    try {
      const saved = await api.savePreferences(nextPrefs);
      setPreferences(saved);
      pushToast('Preferences saved');
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
      return false;
    } finally {
      setSavingPrefs(false);
    }
  }

  function handleSearchChange(query: string) {
    setSearchQuery(query);
    if (query.trim() && activeView !== 'tasks') {
      setActiveView('tasks');
    }
  }

  function openNewTaskModal(presetDeadline: string | null = null) {
    setModalInitialDeadline(presetDeadline);
    setNewTaskModalOpen(true);
  }

  const totalCount = tasks.length;
  const remaining = tasks.filter((t) => !t.completed).length;
  const completedCount = totalCount - remaining;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      if (statusFilter === 'pending' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (priorityFilter !== 'all' && (task.priority ?? 'medium') !== priorityFilter) return false;
      if (query && !task.title.toLowerCase().includes(query)) return false;
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    } else if (sortBy === 'alpha') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'priority') {
      sorted.sort((a, b) => getPriorityRank(b.priority) - getPriorityRank(a.priority));
    } else if (sortBy === 'deadline') {
      sorted.sort((a, b) => {
        const ak = parseDeadlineKey(a.deadline) ?? '9999-12-31';
        const bk = parseDeadlineKey(b.deadline) ?? '9999-12-31';
        return ak.localeCompare(bk);
      });
    }
    return sorted;
  }, [tasks, statusFilter, priorityFilter, searchQuery, sortBy]);

  // Dedicated full-screen Thank You experience when selected
  if (activeView === 'thankyou') {
    return (
      <div className={preferences.reducedMotion ? 'reduced-motion' : undefined}>
        <ThankYouView
          completedCount={completedCount}
          totalCount={totalCount}
          initialVoiceName={preferences.preferredVoiceName}
          initialAmbientEnabled={preferences.ambientSoundEnabled}
          initialSfxEnabled={preferences.soundEffectsEnabled}
          onBackToDashboard={() => setActiveView('dashboard')}
        />
      </div>
    );
  }

  return (
    <div className={`workspace-shell${preferences.reducedMotion ? ' reduced-motion' : ''}`}>
      <div className="cosmic-backdrop cosmic-backdrop--subtle" aria-hidden="true">
        <div className="aurora-orb aurora-orb--indigo" />
        <div className="aurora-orb aurora-orb--purple" />
      </div>

      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        totalCount={totalCount}
        pendingCount={remaining}
        completedCount={completedCount}
        overdueCount={overdueCount}
        username={username}
        displayName={preferences.displayName}
        onSignOut={onSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="workspace-main">
        <Navbar
          activeView={activeView}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenNewTaskModal={() => openNewTaskModal(null)}
          onOpenVoice={() => setActiveView('voice')}
        />

        <main className="workspace-content">
          {error && (
            <div className="error-banner" role="alert">
              <div className="error-banner-left">
                <AlertCircleIcon size={18} />
                <span>{error}</span>
              </div>
              <div className="error-banner-actions">
                <button type="button" className="btn btn-sm btn-secondary" onClick={loadWorkspace}>
                  <RefreshIcon size={14} />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setError('')}
                  aria-label="Dismiss error"
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="skeleton-container" aria-busy="true" aria-label="Loading tasks">
              <div className="skeleton-stats">
                <div className="skeleton-card" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
              </div>
              <div className="skeleton-panel">
                <div className="skeleton-line skeleton-line--lg" />
                <div className="skeleton-line" />
                <div className="skeleton-line" />
                <div className="skeleton-line skeleton-line--sm" />
              </div>
            </div>
          ) : activeView === 'dashboard' ? (
            <DashboardView
              tasks={tasks}
              username={username}
              displayName={preferences.displayName}
              dailyGoal={preferences.dailyGoal}
              newTitle={newTitle}
              newPriority={newPriority}
              newDeadline={newDeadline}
              adding={adding}
              maxLength={MAX_TITLE_LENGTH}
              onNewTitleChange={setNewTitle}
              onNewPriorityChange={setNewPriority}
              onNewDeadlineChange={setNewDeadline}
              onAddSubmit={handleAdd}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={requestDelete}
              onNavigate={setActiveView}
            />
          ) : activeView === 'calendar' ? (
            <CalendarView
              tasks={tasks}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={requestDelete}
              onAddForDate={(dateKey) => openNewTaskModal(dateKey)}
            />
          ) : activeView === 'analytics' ? (
            <AnalyticsView tasks={tasks} dailyGoal={preferences.dailyGoal} />
          ) : activeView === 'voice' ? (
            <VoiceAssistantView
              tasks={tasks}
              voiceEnabled={preferences.voiceEnabled}
              soundEffectsEnabled={preferences.soundEffectsEnabled}
              preferredVoiceName={preferences.preferredVoiceName}
              onCreateTask={createTaskWithOptions}
              onDeleteTaskDirect={deleteTaskDirect}
            />
          ) : activeView === 'settings' ? (
            <SettingsView
              preferences={preferences}
              saving={savingPrefs}
              onSavePreferences={handleSavePreferences}
            />
          ) : activeView === 'profile' ? (
            <ProfileView
              username={username}
              tasks={tasks}
              preferences={preferences}
              saving={savingPrefs}
              onSavePreferences={handleSavePreferences}
              onNavigate={setActiveView}
              onSignOut={onSignOut}
            />
          ) : (
            <div className="tasks-workspace">
              {/* Add Task Card */}
              <section className="panel-card">
                <form onSubmit={handleAdd} className="quick-add-grid">
                  <div className="add-task-input-wrap">
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="What do you need to do?"
                      disabled={adding}
                      className="input-control add-task-input"
                      aria-label="New task title"
                      maxLength={MAX_TITLE_LENGTH}
                    />
                    <span className="add-task-counter">
                      {newTitle.length}/{MAX_TITLE_LENGTH}
                    </span>
                  </div>

                  <div className="quick-add-row">
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                      className="select-control"
                      aria-label="New task priority"
                      disabled={adding}
                    >
                      <option value="high">High Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="low">Low Priority</option>
                    </select>

                    <input
                      type="date"
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="input-control quick-add-date"
                      aria-label="New task deadline"
                      disabled={adding}
                    />

                    <button
                      type="submit"
                      className="btn btn-neon"
                      disabled={adding || !newTitle.trim()}
                    >
                      {adding ? (
                        <>
                          <span className="spinner spinner--sm" aria-hidden="true" />
                          Adding…
                        </>
                      ) : (
                        <>
                          <PlusIcon size={16} />
                          <span>Add Task</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </section>

              {/* Toolbar: status tabs, priority filter, sort, list/table toggle */}
              <div className="tasks-toolbar">
                <div className="filter-tabs" role="tablist" aria-label="Filter tasks by status">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === 'all'}
                    className={`filter-tab${statusFilter === 'all' ? ' filter-tab--active' : ''}`}
                    onClick={() => setStatusFilter('all')}
                  >
                    All <span className="filter-tab-count">{totalCount}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === 'pending'}
                    className={`filter-tab${statusFilter === 'pending' ? ' filter-tab--active' : ''}`}
                    onClick={() => setStatusFilter('pending')}
                  >
                    Pending <span className="filter-tab-count">{remaining}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === 'completed'}
                    className={`filter-tab${statusFilter === 'completed' ? ' filter-tab--active' : ''}`}
                    onClick={() => setStatusFilter('completed')}
                  >
                    Completed <span className="filter-tab-count">{completedCount}</span>
                  </button>
                </div>

                <div className="toolbar-controls">
                  <select
                    aria-label="Filter by priority"
                    className="select-control"
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as TaskFilterPriority)}
                  >
                    <option value="all">All Priorities</option>
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>

                  <select
                    aria-label="Sort tasks"
                    className="select-control"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as TaskSort)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="deadline">Soonest deadline</option>
                    <option value="priority">Highest priority</option>
                    <option value="alpha">Title (A–Z)</option>
                  </select>

                  <div className="view-toggle" role="group" aria-label="Layout mode">
                    <button
                      type="button"
                      className={`view-toggle-btn${viewMode === 'list' ? ' view-toggle-btn--active' : ''}`}
                      onClick={() => setViewMode('list')}
                      aria-pressed={viewMode === 'list'}
                      title="Card list view"
                    >
                      <ListIcon size={16} />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      className={`view-toggle-btn${viewMode === 'table' ? ' view-toggle-btn--active' : ''}`}
                      onClick={() => setViewMode('table')}
                      aria-pressed={viewMode === 'table'}
                      title="Table view"
                    >
                      <TableIcon size={16} />
                      <span>Table</span>
                    </button>
                  </div>
                </div>
              </div>

              {totalCount === 0 ? (
                <div className="panel-card empty-state-box">
                  <EmptyTasksIllustration />
                  <h4>No tasks yet</h4>
                  <p>Add your first task above or use the Voice Assistant to create tasks hands-free.</p>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="panel-card empty-state-box">
                  {searchQuery.trim() || priorityFilter !== 'all' ? (
                    <>
                      <div className="empty-search-icon">
                        <SearchIcon size={24} />
                      </div>
                      <h4>No matching tasks</h4>
                      <p>No tasks matched your active filters. Try clearing your search or priority filter.</p>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          setSearchQuery('');
                          setPriorityFilter('all');
                          setStatusFilter('all');
                        }}
                      >
                        Reset filters
                      </button>
                    </>
                  ) : statusFilter === 'pending' ? (
                    <>
                      <AllDoneIllustration />
                      <h4>All tasks complete!</h4>
                      <p>You have zero pending tasks remaining.</p>
                    </>
                  ) : (
                    <>
                      <EmptyTasksIllustration />
                      <h4>No completed tasks yet</h4>
                      <p>Check off tasks as you finish them and they will appear here.</p>
                    </>
                  )}
                </div>
              ) : (
                <>
                  {viewMode === 'list' ? (
                    <ul className="task-list" aria-label="Task list">
                      {filteredTasks.map((task) => (
                        <TaskItem
                          key={task.id}
                          task={task}
                          onToggle={handleToggle}
                          onEdit={handleEdit}
                          onDelete={requestDelete}
                        />
                      ))}
                    </ul>
                  ) : (
                    <TaskTable
                      tasks={filteredTasks}
                      onToggle={handleToggle}
                      onEdit={handleEdit}
                      onDelete={requestDelete}
                    />
                  )}

                  <div className="tasks-footer-summary">
                    <span>
                      Showing <strong>{filteredTasks.length}</strong> of <strong>{totalCount}</strong> task{totalCount !== 1 ? 's' : ''}
                    </span>
                    <span className="summary-pill">
                      {remaining === 0 ? 'All tasks complete' : `${remaining} remaining`}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this task?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be permanently removed from your task list.`
            : ''
        }
        confirmLabel="Delete task"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Quick-add modal dialog */}
      <TaskModal
        open={newTaskModalOpen}
        maxLength={MAX_TITLE_LENGTH}
        submitting={adding}
        initialDeadline={modalInitialDeadline}
        onSubmit={createTaskWithOptions}
        onClose={() => {
          setNewTaskModalOpen(false);
          setModalInitialDeadline(null);
        }}
      />

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite" aria-atomic="true">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast toast--${toast.variant}`}>
              <CheckCircleIcon size={16} />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
