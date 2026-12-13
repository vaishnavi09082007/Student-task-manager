import React from 'react';
import type { Task } from '../types';
import { isCreatedToday, isTaskOverdue } from '../utils/date';
import { CheckCircleIcon, ClockIcon, TasksIcon } from './Icons';

interface Props {
  tasks: Task[];
}

export default function StatsCards({ tasks }: Props) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
  const addedToday = tasks.filter((t) => isCreatedToday(t.createdAt)).length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (rate / 100) * circumference;

  return (
    <section className="stats-grid" aria-label="Task statistics">
      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Total Tasks</span>
          <span className="stat-icon stat-icon--indigo">
            <TasksIcon size={18} />
          </span>
        </div>
        <div className="stat-value">{total}</div>
        <div className="stat-foot">
          <span className="stat-badge stat-badge--neutral">+{addedToday} today</span>
          <span className="stat-hint">All study items</span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Pending Tasks</span>
          <span className="stat-icon stat-icon--amber">
            <ClockIcon size={18} />
          </span>
        </div>
        <div className="stat-value">{pending}</div>
        <div className="stat-foot">
          <span className={`stat-badge ${overdueCount > 0 ? 'stat-badge--danger' : pending > 0 ? 'stat-badge--amber' : 'stat-badge--emerald'}`}>
            {overdueCount > 0 ? `${overdueCount} overdue` : pending > 0 ? 'In queue' : 'All clear'}
          </span>
          <span className="stat-hint">
            {pending === 0 ? 'Nothing waiting' : 'Ready to tackle'}
          </span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Completed Tasks</span>
          <span className="stat-icon stat-icon--emerald">
            <CheckCircleIcon size={18} />
          </span>
        </div>
        <div className="stat-value">{completed}</div>
        <div className="stat-foot">
          <span className="stat-badge stat-badge--emerald">Finished</span>
          <span className="stat-hint">
            {completed === 0 ? 'Complete your first task' : 'Great momentum'}
          </span>
        </div>
      </article>

      <article className="stat-card stat-card--highlight">
        <div className="stat-card-top">
          <span className="stat-label">Completion Rate</span>
          <div className="ring-wrap" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 48 48">
              <defs>
                <linearGradient id="stat-ring-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="rgba(148, 163, 184, 0.2)"
                strokeWidth="4.5"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="url(#stat-ring-grad)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 24 24)"
                style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
          </div>
        </div>
        <div className="stat-value">{rate}%</div>
        <div className="stat-foot">
          <span className="stat-badge stat-badge--indigo">
            {rate === 100 && total > 0 ? '100% Complete' : 'Progress'}
          </span>
          <span className="stat-hint">
            {total === 0 ? 'No tasks tracked yet' : `${completed} of ${total} done`}
          </span>
        </div>
      </article>
    </section>
  );
}
