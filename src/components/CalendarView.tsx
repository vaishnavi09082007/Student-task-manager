import React, { useMemo, useState } from 'react';
import type { Task, TaskInputOptions } from '../types';
import {
  formatDeadlineLabel,
  getTodayDateKey,
  isTaskOverdue,
  parseDeadlineKey,
  toDateKey,
} from '../utils/date';
import {
  AlertCircleIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  PlusIcon,
} from './Icons';
import TaskItem from './TaskItem';

interface Props {
  tasks: Task[];
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string, options?: TaskInputOptions) => void;
  onDelete: (id: string) => void;
  onAddForDate: (dateKey: string) => void;
}

export default function CalendarView({
  tasks,
  onToggle,
  onEdit,
  onDelete,
  onAddForDate,
}: Props) {
  const todayKey = getTodayDateKey();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString([], { month: 'long', year: 'numeric' });

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach((task) => {
      const key = parseDeadlineKey(task.deadline);
      if (!key) return;
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    });
    return map;
  }, [tasks]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ key: string | null; dayNum: number | null }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      cells.push({ key: toDateKey(dateObj), dayNum: d });
    }
    return cells;
  }, [year, month]);

  const selectedTasks = tasksByDate.get(selectedDay) ?? [];

  const overdueTasks = useMemo(
    () =>
      tasks
        .filter((t) => isTaskOverdue(t))
        .sort((a, b) => (parseDeadlineKey(a.deadline) ?? '').localeCompare(parseDeadlineKey(b.deadline) ?? '')),
    [tasks],
  );

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => {
          if (t.completed) return false;
          const k = parseDeadlineKey(t.deadline);
          return Boolean(k && k >= todayKey);
        })
        .sort((a, b) => (parseDeadlineKey(a.deadline) ?? '').localeCompare(parseDeadlineKey(b.deadline) ?? ''))
        .slice(0, 6),
    [tasks, todayKey],
  );

  const importantReminders = useMemo(
    () => tasks.filter((t) => !t.completed && (t.priority ?? 'medium') === 'high').slice(0, 5),
    [tasks],
  );

  function goPrevMonth() {
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  }

  function goNextMonth() {
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }

  function goToday() {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDay(todayKey);
  }

  return (
    <div className="calendar-page">
      <div className="calendar-main-grid">
        {/* Monthly Calendar Grid */}
        <section className="panel-card calendar-card">
          <div className="calendar-header">
            <div>
              <h3 className="panel-title">{monthLabel}</h3>
              <p className="panel-subtitle">Select any date to view or schedule task deadlines</p>
            </div>
            <div className="calendar-nav-btns">
              <button type="button" className="btn btn-sm btn-secondary" onClick={goToday}>
                Today
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={goPrevMonth}
                aria-label="Previous month"
              >
                <ChevronLeftIcon size={17} />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={goNextMonth}
                aria-label="Next month"
              >
                <ChevronRightIcon size={17} />
              </button>
            </div>
          </div>

          <div className="calendar-weekdays" aria-hidden="true">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="calendar-grid" role="grid" aria-label={`Calendar for ${monthLabel}`}>
            {calendarCells.map((cell, idx) => {
              if (!cell.key || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="calendar-cell calendar-cell--empty" />;
              }

              const dayList = tasksByDate.get(cell.key) ?? [];
              const hasOverdue = dayList.some((t) => isTaskOverdue(t));
              const hasPending = dayList.some((t) => !t.completed && !isTaskOverdue(t));
              const hasDone = dayList.some((t) => t.completed);
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedDay;

              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`calendar-cell${isToday ? ' calendar-cell--today' : ''}${isSelected ? ' calendar-cell--selected' : ''}${hasOverdue ? ' calendar-cell--overdue' : ''}`}
                  onClick={() => setSelectedDay(cell.key!)}
                  aria-label={`${cell.key}, ${dayList.length} task${dayList.length !== 1 ? 's' : ''}`}
                >
                  <span className="calendar-day-num">{cell.dayNum}</span>
                  {dayList.length > 0 && (
                    <div className="calendar-dots" aria-hidden="true">
                      {hasOverdue && <span className="cal-dot cal-dot--danger" />}
                      {hasPending && <span className="cal-dot cal-dot--indigo" />}
                      {hasDone && <span className="cal-dot cal-dot--emerald" />}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Tasks */}
          <div className="calendar-selected-panel">
            <div className="panel-header" style={{ marginBottom: 12 }}>
              <div>
                <h4 className="panel-title">
                  Tasks due on {selectedDay === todayKey ? 'Today' : selectedDay}
                </h4>
                <p className="panel-subtitle">
                  {selectedTasks.length === 0
                    ? 'No tasks scheduled for this date'
                    : `${selectedTasks.length} scheduled task${selectedTasks.length !== 1 ? 's' : ''}`}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-neon"
                onClick={() => onAddForDate(selectedDay)}
              >
                <PlusIcon size={14} />
                <span>Add for Date</span>
              </button>
            </div>

            {selectedTasks.length > 0 && (
              <ul className="task-list">
                {selectedTasks.map((task) => (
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
          </div>
        </section>

        {/* Deadlines & Important Reminders Side Column */}
        <div className="calendar-side-col">
          {/* Overdue Tasks */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Overdue Tasks</h3>
                <p className="panel-subtitle">Items past their deadline</p>
              </div>
              <span className={`status-pill ${overdueTasks.length > 0 ? 'status-pill--danger' : 'status-pill--done'}`}>
                {overdueTasks.length}
              </span>
            </div>

            {overdueTasks.length === 0 ? (
              <div className="mini-empty">
                <CalendarIcon size={18} />
                <span>No overdue tasks. Great job staying on schedule!</span>
              </div>
            ) : (
              <ul className="deadline-feed">
                {overdueTasks.map((task) => (
                  <li key={task.id} className="deadline-feed-item deadline-feed-item--overdue">
                    <span className="deadline-feed-icon">
                      <AlertCircleIcon size={15} />
                    </span>
                    <div className="deadline-feed-info">
                      <span className="deadline-feed-title">{task.title}</span>
                      <span className="deadline-feed-sub">{formatDeadlineLabel(task.deadline)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Upcoming Deadlines */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Upcoming Deadlines</h3>
                <p className="panel-subtitle">Due today and ahead</p>
              </div>
            </div>

            {upcomingTasks.length === 0 ? (
              <div className="mini-empty">
                <CalendarIcon size={18} />
                <span>No upcoming deadlines scheduled yet.</span>
              </div>
            ) : (
              <ul className="deadline-feed">
                {upcomingTasks.map((task) => (
                  <li key={task.id} className="deadline-feed-item">
                    <span className="deadline-feed-icon">
                      <CalendarIcon size={15} />
                    </span>
                    <div className="deadline-feed-info">
                      <span className="deadline-feed-title">{task.title}</span>
                      <span className="deadline-feed-sub">{formatDeadlineLabel(task.deadline)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Important High-Priority Reminders */}
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Important Reminders</h3>
                <p className="panel-subtitle">High-priority pending tasks</p>
              </div>
            </div>

            {importantReminders.length === 0 ? (
              <div className="mini-empty">
                <FlagIcon size={16} />
                <span>No high-priority tasks pending.</span>
              </div>
            ) : (
              <ul className="deadline-feed">
                {importantReminders.map((task) => (
                  <li key={task.id} className="deadline-feed-item deadline-feed-item--high">
                    <span className="deadline-feed-icon">
                      <FlagIcon size={14} />
                    </span>
                    <div className="deadline-feed-info">
                      <span className="deadline-feed-title">{task.title}</span>
                      <span className="deadline-feed-sub">
                        {task.deadline ? formatDeadlineLabel(task.deadline) : 'High priority'}
                      </span>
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
