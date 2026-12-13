import React from 'react';
import type { Task } from '../types';
import { isCreatedToday } from '../utils/date';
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

  // SVG circular progress ring geometry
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
          <span className="stat-badge stat-badge--neutral">
            +{addedToday} today
          </span>
          <span className="stat-hint">All coursework & goals</span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Pending</span>
          <span className="stat-icon stat-icon--amber">
            <ClockIcon size={18} />
          </span>
        </div>
        <div className="stat-value">{pending}</div>
        <div className="stat-foot">
          <span className={`stat-badge ${pending > 0 ? 'stat-badge--amber' : 'stat-badge--emerald'}`}>
            {pending > 0 ? 'In queue' : 'All clear'}
          </span>
          <span className="stat-hint">
            {pending === 0 ? 'Nothing left to finish' : 'Ready for focus'}
          </span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Completed</span>
          <span className="stat-icon stat-icon--emerald">
            <CheckCircleIcon size={18} />
          </span>
        </div>
        <div className="stat-value">{completed}</div>
        <div className="stat-foot">
          <span className="stat-badge stat-badge--emerald">
            Done
          </span>
          <span className="stat-hint">
            {completed === 0 ? 'Finish your first task' : 'Great momentum'}
          </span>
        </div>
      </article>

      <article className="stat-card stat-card--highlight">
        <div className="stat-card-top">
          <span className="stat-label">Completion Rate</span>
          <div className="ring-wrap" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="rgba(79, 70, 229, 0.14)"
                strokeWidth="4.5"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 24 24)"
                style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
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
