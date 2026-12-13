/**
 * TaskManager — the main authenticated workspace with Dashboard, Navigation,
 * Task List/Table views, filtering, sorting, and full CRUD actions.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NavView, Task, TaskApi, TaskSort, ToastItem, ViewMode } from '../types';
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
import Sidebar from './Sidebar';
import TaskItem from './TaskItem';
import TaskModal from './TaskModal';
import TaskTable from './TaskTable';

interface Props {
  api: TaskApi;
  username?: string;
  onSignOut?: () => void;
}

const MAX_TITLE_LENGTH = 200;

export default function TaskManager({ api, username, onSignOut }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [adding, setAdding] = useState(false);

  // Navigation & view controls
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<TaskSort>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Modals & toasts
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      toastTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const pushToast = useCallback((message: string, variant: ToastItem['variant'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    toastTimers.current.push(timer);
  }, []);

  // Wrap in useCallback so it can be a stable dep for useEffect
  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getTasks();
      // Newest first by default
      setTasks([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  // Load tasks on mount
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function createTaskByTitle(rawTitle: string): Promise<boolean> {
    const title = rawTitle.trim();
    if (!title) return false;
    if (title.length > MAX_TITLE_LENGTH) {
      setError(`Task title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return false;
    }

    setAdding(true);
    setError('');
    try {
      const task = await api.createTask(title);
      setTasks((prev) => [task, ...prev]);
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
    const ok = await createTaskByTitle(newTitle);
    if (ok) setNewTitle('');
  }

  async function handleToggle(id: string) {
    try {
      const updated = await api.toggleTask(id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      pushToast(
        updated.completed ? 'Task marked as completed' : 'Task moved back to pending',
        'info',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update task.');
    }
  }

  async function handleEdit(id: string, title: string) {
    try {
      const updated = await api.updateTask(id, title);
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

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      pushToast('Task deleted', 'info');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task.');
    }
  }

  function handleSearchChange(query: string) {
    setSearchQuery(query);
    if (query.trim() && activeView === 'dashboard') {
      setActiveView('tasks');
    }
  }

  const totalCount = tasks.length;
  const remaining = tasks.filter((t) => !t.completed).length;
  const completedCount = totalCount - remaining;

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      if (activeView === 'pending' && task.completed) return false;
      if (activeView === 'completed' && !task.completed) return false;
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
    }
    return sorted;
  }, [tasks, activeView, searchQuery, sortBy]);

  return (
    <div className="workspace-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        totalCount={totalCount}
        pendingCount={remaining}
        completedCount={completedCount}
        username={username}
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
          onOpenNewTaskModal={() => setNewTaskModalOpen(true)}
        />

        <main className="workspace-content">
          {/* Error banner */}
          {error && (
            <div className="error-banner" role="alert">
              <div className="error-banner-left">
                <AlertCircleIcon size={18} />
                <span>{error}</span>
              </div>
              <div className="error-banner-actions">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={loadTasks}
                >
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
              newTitle={newTitle}
              adding={adding}
              maxLength={MAX_TITLE_LENGTH}
              onNewTitleChange={setNewTitle}
              onAddSubmit={handleAdd}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={requestDelete}
              onNavigate={setActiveView}
            />
          ) : (
            <div className="tasks-workspace">
              {/* Add task card */}
              <section className="panel-card">
                <form onSubmit={handleAdd} className="add-task-form">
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
                  <button
                    type="submit"
                    className="btn btn-primary"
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
                        <span>Add task</span>
                      </>
                    )}
                  </button>
                </form>
              </section>

              {/* Toolbar: status tabs, sort, list/table toggle */}
              <div className="tasks-toolbar">
                <div className="filter-tabs" role="tablist" aria-label="Filter tasks by status">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'tasks'}
                    className={`filter-tab${activeView === 'tasks' ? ' filter-tab--active' : ''}`}
                    onClick={() => setActiveView('tasks')}
                  >
                    All <span className="filter-tab-count">{totalCount}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'pending'}
                    className={`filter-tab${activeView === 'pending' ? ' filter-tab--active' : ''}`}
                    onClick={() => setActiveView('pending')}
                  >
                    Pending <span className="filter-tab-count">{remaining}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'completed'}
                    className={`filter-tab${activeView === 'completed' ? ' filter-tab--active' : ''}`}
                    onClick={() => setActiveView('completed')}
                  >
                    Completed <span className="filter-tab-count">{completedCount}</span>
                  </button>
                </div>

                <div className="toolbar-controls">
                  <div className="select-wrap">
                    <label htmlFor="sort-tasks" className="sr-only">
                      Sort tasks
                    </label>
                    <select
                      id="sort-tasks"
                      className="select-control"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as TaskSort)}
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="alpha">Title (A–Z)</option>
                    </select>
                  </div>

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

              {/* Empty states vs Task list / table */}
              {totalCount === 0 ? (
                <div className="panel-card empty-state-box">
                  <EmptyTasksIllustration />
                  <h4>No tasks yet</h4>
                  <p>Add your first task above or click New Task to start organizing your coursework.</p>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="panel-card empty-state-box">
                  {searchQuery.trim() ? (
                    <>
                      <div className="empty-search-icon">
                        <SearchIcon size={24} />
                      </div>
                      <h4>No matching tasks</h4>
                      <p>No tasks matched &ldquo;{searchQuery.trim()}&rdquo;. Try a different keyword or clear the search.</p>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => setSearchQuery('')}
                      >
                        Clear search
                      </button>
                    </>
                  ) : activeView === 'pending' ? (
                    <>
                      <AllDoneIllustration />
                      <h4>All tasks complete!</h4>
                      <p>You have no pending tasks left. Enjoy your progress or add a new study goal.</p>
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
                      {remaining === 0
                        ? 'All tasks complete'
                        : `${remaining} remaining`}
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

      {/* Quick-add modal dialog from navbar */}
      <TaskModal
        open={newTaskModalOpen}
        maxLength={MAX_TITLE_LENGTH}
        submitting={adding}
        onSubmit={createTaskByTitle}
        onClose={() => setNewTaskModalOpen(false)}
      />

      {/* Toast feedback stack */}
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
