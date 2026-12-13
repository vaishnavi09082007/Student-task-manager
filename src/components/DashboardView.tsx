import React from 'react';
import type { NavView, Task, TaskInputOptions, TaskPriority } from '../types';
import {
  formatDeadlineLabel,
  formatTaskDate,
  getPriorityRank,
  isCreatedThisWeek,
  isCreatedToday,
  isTaskOverdue,
  MOTIVATIONAL_QUOTES,
  parseDeadlineKey,
} from '../utils/date';
import {
  AlertCircleIcon,
  AllDoneIllustration,
  AnalyticsIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  EmptyTasksIllustration,
  HeartIcon,
  MicIcon,
  PlusIcon,
  SparklesIcon,
} from './Icons';
import StatsCards from './StatsCards';
import TaskItem from './TaskItem';

interface Props {
  tasks: Task[];
  username?: string;
  displayName?: string;
  dailyGoal?: number;
  newTitle: string;
  newPriority: TaskPriority;
  newDeadline: string;
  adding: boolean;
  maxLength: number;
  onNewTitleChange: (val: string) => void;
  onNewPriorityChange: (val: TaskPriority) => void;
  onNewDeadlineChange: (val: string) => void;
  onAddSubmit: (e: React.FormEvent) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string, options?: TaskInputOptions) => void;
  onDelete: (id: string) => void;
  onNavigate: (view: NavView) => void;
}

export default function DashboardView({
  tasks,
  username,
  displayName,
  dailyGoal = 5,
  newTitle,
  newPriority,
  newDeadline,
  adding,
  maxLength,
  onNewTitleChange,
  onNewPriorityChange,
  onNewDeadlineChange,
  onAddSubmit,
  onToggle,
  onEdit,
  onDelete,
  onNavigate,
}: Props) {
  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);

  // Sort focus queue: overdue first, then priority desc, then earliest deadline / newest
  const focusQueue = [...pendingTasks]
    .sort((a, b) => {
      const aOver = isTaskOverdue(a) ? 1 : 0;
      const bOver = isTaskOverdue(b) ? 1 : 0;
      if (aOver !== bOver) return bOver - aOver;
      const pDiff = getPriorityRank(b.priority) - getPriorityRank(a.priority);
      if (pDiff !== 0) return pDiff;
      const aKey = parseDeadlineKey(a.deadline) ?? '9999-12-31';
      const bKey = parseDeadlineKey(b.deadline) ?? '9999-12-31';
      if (aKey !== bKey) return aKey.localeCompare(bKey);
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 5);

  const upcomingDeadlines = [...pendingTasks]
    .filter((t) => Boolean(parseDeadlineKey(t.deadline)))
    .sort((a, b) => (parseDeadlineKey(a.deadline) ?? '').localeCompare(parseDeadlineKey(b.deadline) ?? ''))
    .slice(0, 4);

  const recentCompleted = completedTasks.slice(0, 3);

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

  const quoteIndex = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
  const dailyQuote = MOTIVATIONAL_QUOTES[quoteIndex];
  const shownName = displayName?.trim() || (username ? username.split('@')[0] : 'Student');

  return (
    <div className="dashboard">
      {/* Welcome Hero Banner */}
      <section className="welcome-banner">
        <div className="welcome-copy">
          <div className="welcome-eyebrow">
            <SparklesIcon size={14} />
            <span>{todayFormatted}</span>
          </div>
          <h2 className="welcome-heading">Welcome back, {shownName}</h2>
          <p className="welcome-quote">&ldquo;{dailyQuote}&rdquo;</p>
          <p className="welcome-text">
            {total === 0
              ? 'Add your first study goal below to launch your productivity streak.'
              : pendingCount === 0
                ? 'Every task on your list is complete. Ready to celebrate your study session?'
                : `You have ${pendingCount} pending task${pendingCount !== 1 ? 's' : ''} and a daily goal of ${dailyGoal} tasks.`}
          </p>
        </div>

        <div className="welcome-actions">
          <button
            type="button"
            className="btn btn-glass"
            onClick={() => onNavigate('voice')}
          >
            <MicIcon size={15} />
            <span>Voice Assistant</span>
          </button>
          <button
            type="button"
            className="btn btn-neon"
            onClick={() => onNavigate('thankyou')}
          >
            <HeartIcon size={15} />
            <span>Finish Study Session</span>
          </button>
        </div>
      </section>

      {/* KPI Cards */}
      <StatsCards tasks={tasks} />

      {/* Main 2-column dashboard grid */}
      <div className="dashboard-grid">
        <div className="dashboard-col-main">
          {/* Quick Add Task Card (with Priority & Deadline) */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Quick Add Task</h3>
                <p className="panel-subtitle">Capture a task with priority and optional deadline</p>
              </div>
              <span className="char-counter">
                {newTitle.length}/{maxLength}
              </span>
            </div>

            <form onSubmit={onAddSubmit} className="quick-add-grid">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => onNewTitleChange(e.target.value)}
                placeholder="What do you need to study or submit?"
                disabled={adding}
                className="input-control quick-add-title"
                aria-label="New task title"
                maxLength={maxLength}
              />
              <div className="quick-add-row">
                <select
                  value={newPriority}
                  onChange={(e) => onNewPriorityChange(e.target.value as TaskPriority)}
                  className="select-control"
                  aria-label="Task priority"
                  disabled={adding}
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>

                <input
                  type="date"
                  value={newDeadline}
                  onChange={(e) => onNewDeadlineChange(e.target.value)}
                  className="input-control quick-add-date"
                  aria-label="Task deadline"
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

          {/* Priority Focus Queue */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Priority Focus Queue</h3>
                <p className="panel-subtitle">
                  {pendingCount > 0
                    ? `Top ${focusQueue.length} of ${pendingCount} pending tasks ordered by urgency`
                    : 'Your pending task queue is empty'}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-glass"
                onClick={() => onNavigate('tasks')}
              >
                <span>All Tasks</span>
                <ArrowRightIcon size={14} />
              </button>
            </div>

            {total === 0 ? (
              <div className="empty-state-box">
                <EmptyTasksIllustration />
                <h4>No tasks yet</h4>
                <p>Add your first study task above or ask the Voice Assistant to create one.</p>
              </div>
            ) : pendingCount === 0 ? (
              <div className="empty-state-box empty-state-box--success">
                <AllDoneIllustration />
                <h4>All caught up!</h4>
                <p>You have completed all {total} tasks on your list.</p>
                <button
                  type="button"
                  className="btn btn-sm btn-neon"
                  onClick={() => onNavigate('thankyou')}
                >
                  Celebrate Progress
                </button>
              </div>
            ) : (
              <ul className="task-list" aria-label="Priority pending tasks">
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
          {/* Upcoming Deadlines Card */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Upcoming Deadlines</h3>
                <p className="panel-subtitle">Scheduled assignments & alerts</p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => onNavigate('calendar')}
              >
                <CalendarIcon size={14} />
                <span>Calendar</span>
              </button>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="mini-empty">
                <CalendarIcon size={18} />
                <span>Add a deadline date to tasks to see reminders here.</span>
              </div>
            ) : (
              <ul className="deadline-feed">
                {upcomingDeadlines.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <li key={task.id} className={`deadline-feed-item${overdue ? ' deadline-feed-item--overdue' : ''}`}>
                      <span className="deadline-feed-icon">
                        {overdue ? <AlertCircleIcon size={15} /> : <CalendarIcon size={15} />}
                      </span>
                      <div className="deadline-feed-info">
                        <span className="deadline-feed-title">{task.title}</span>
                        <span className="deadline-feed-sub">{formatDeadlineLabel(task.deadline)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Progress Breakdown Card */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Study Momentum</h3>
                <p className="panel-subtitle">Overall task completion</p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => onNavigate('analytics')}
              >
                <AnalyticsIcon size={14} />
                <span>Analytics</span>
              </button>
            </div>

            <div className="breakdown-block">
              <div className="breakdown-bar-head">
                <span>Completion rate</span>
                <strong>{rate}%</strong>
              </div>
              <div
                className="breakdown-bar"
                role="progressbar"
                aria-valuenow={rate}
                aria-valuemin={0}
                aria-valuemax={100}
              >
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
                <p className="panel-subtitle">Latest finished tasks</p>
              </div>
            </div>

            {recentCompleted.length === 0 ? (
              <div className="mini-empty">
                <CheckCircleIcon size={18} />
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
        </div>
      </div>
    </div>
  );
}
