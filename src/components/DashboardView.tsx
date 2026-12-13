import React from 'react';
import type { NavView, Task } from '../types';
import { formatTaskDate, isCreatedThisWeek, isCreatedToday } from '../utils/date';
import {
  AllDoneIllustration,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  EmptyTasksIllustration,
  PlusIcon,
  SparklesIcon,
} from './Icons';
import StatsCards from './StatsCards';
import TaskItem from './TaskItem';

interface Props {
  tasks: Task[];
  username?: string;
  newTitle: string;
  adding: boolean;
  maxLength: number;
  onNewTitleChange: (val: string) => void;
  onAddSubmit: (e: React.FormEvent) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (view: NavView) => void;
}

export default function DashboardView({
  tasks,
  username,
  newTitle,
  adding,
  maxLength,
  onNewTitleChange,
  onAddSubmit,
  onToggle,
  onEdit,
  onDelete,
  onNavigate,
}: Props) {
  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);
  const focusQueue = pendingTasks.slice(0, 5);
  const recentCompleted = completedTasks.slice(0, 4);

  const total = tasks.length;
  const completedCount = completedTasks.length;
  const pendingCount = pendingTasks.length;
  const rate = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const addedToday = tasks.filter((t) => isCreatedToday(t.createdAt)).length;
  const addedThisWeek = tasks.filter((t) => isCreatedThisWeek(t.createdAt)).length;

  const todayFormatted = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const displayName = username ? username.split('@')[0] : 'Student';

  return (
    <div className="dashboard">
      {/* Welcome Hero Banner */}
      <section className="welcome-banner">
        <div className="welcome-copy">
          <div className="welcome-eyebrow">
            <SparklesIcon size={14} />
            <span>{todayFormatted}</span>
          </div>
          <h2 className="welcome-heading">Welcome back, {displayName}</h2>
          <p className="welcome-text">
            {total === 0
              ? 'Start organizing your coursework, readings, and study milestones below.'
              : pendingCount === 0
                ? 'Amazing work — every task on your list is complete.'
                : `You have ${pendingCount} pending task${pendingCount !== 1 ? 's' : ''} remaining. Stay focused and take them one step at a time.`}
          </p>
        </div>
        <div className="welcome-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('tasks')}
          >
            <span>Open All Tasks</span>
            <ArrowRightIcon size={15} />
          </button>
        </div>
      </section>

      {/* KPI Cards */}
      <StatsCards tasks={tasks} />

      {/* Main 2-column dashboard grid */}
      <div className="dashboard-grid">
        <div className="dashboard-col-main">
          {/* Quick Add Task Card */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Quick Add Task</h3>
                <p className="panel-subtitle">Capture an assignment or reminder right away</p>
              </div>
              <span className="char-counter">
                {newTitle.length}/{maxLength}
              </span>
            </div>

            <form onSubmit={onAddSubmit} className="add-task-form">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => onNewTitleChange(e.target.value)}
                placeholder="What do you need to study or submit?"
                disabled={adding}
                className="input-control add-task-input"
                aria-label="New task title"
                maxLength={maxLength}
              />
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

          {/* Active Focus Queue */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Up Next</h3>
                <p className="panel-subtitle">
                  {pendingCount > 0
                    ? `Showing ${focusQueue.length} of ${pendingCount} pending task${pendingCount !== 1 ? 's' : ''}`
                    : 'Your pending task queue is empty'}
                </p>
              </div>
              {pendingCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => onNavigate('pending')}
                >
                  <span>View all</span>
                  <ArrowRightIcon size={14} />
                </button>
              )}
            </div>

            {total === 0 ? (
              <div className="empty-state-box">
                <EmptyTasksIllustration />
                <h4>No tasks yet</h4>
                <p>Add your first study task above to build momentum.</p>
              </div>
            ) : pendingCount === 0 ? (
              <div className="empty-state-box empty-state-box--success">
                <AllDoneIllustration />
                <h4>All caught up!</h4>
                <p>You have completed all {total} tasks on your list.</p>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => onNavigate('completed')}
                >
                  Review completed tasks
                </button>
              </div>
            ) : (
              <ul className="task-list" aria-label="Upcoming pending tasks">
                {focusQueue.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={onToggle}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="dashboard-col-side">
          {/* Progress Breakdown Card */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Progress Breakdown</h3>
                <p className="panel-subtitle">Completion status across all tasks</p>
              </div>
            </div>

            <div className="breakdown-block">
              <div className="breakdown-bar-head">
                <span>Overall completion</span>
                <strong>{rate}%</strong>
              </div>
              <div className="breakdown-bar" role="progressbar" aria-valuenow={rate} aria-valuemin={0} aria-valuemax={100}>
                <div className="breakdown-bar-fill" style={{ width: `${rate}%` }} />
              </div>
              <div className="breakdown-legend">
                <div className="legend-item">
                  <span className="legend-dot legend-dot--emerald" />
                  <span>Completed ({completedCount})</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot legend-dot--amber" />
                  <span>Pending ({pendingCount})</span>
                </div>
              </div>
            </div>

            <div className="activity-metrics">
              <div className="activity-metric">
                <span className="activity-metric-label">Created today</span>
                <strong className="activity-metric-val">{addedToday}</strong>
              </div>
              <div className="activity-metric">
                <span className="activity-metric-label">Added this week</span>
                <strong className="activity-metric-val">{addedThisWeek}</strong>
              </div>
            </div>
          </section>

          {/* Recently Completed */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Recently Completed</h3>
                <p className="panel-subtitle">Latest finished items</p>
              </div>
              {completedCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => onNavigate('completed')}
                >
                  <span>History</span>
                  <ArrowRightIcon size={14} />
                </button>
              )}
            </div>

            {recentCompleted.length === 0 ? (
              <div className="mini-empty">
                <CheckCircleIcon size={20} />
                <span>Complete a task to see it here.</span>
              </div>
            ) : (
              <ul className="recent-list">
                {recentCompleted.map((task) => (
                  <li key={task.id} className="recent-item">
                    <span className="recent-icon">
                      <CheckCircleIcon size={15} />
                    </span>
                    <div className="recent-info">
                      <span className="recent-title">{task.title}</span>
                      <span className="recent-date">{formatTaskDate(task.createdAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Study Tip Card */}
          <section className="panel-card tip-card">
            <div className="tip-icon">
              <BookOpenIcon size={18} />
            </div>
            <div>
              <h4 className="tip-title">Keyboard tip</h4>
              <p className="tip-desc">
                Click <strong>Edit</strong> on any task to rename it inline, press <kbd>Enter</kbd> to save or <kbd>Esc</kbd> to cancel. Switch between Card List and Table views in <strong>All Tasks</strong>.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
