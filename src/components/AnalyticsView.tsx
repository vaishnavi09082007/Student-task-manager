import React from 'react';
import type { Task } from '../types';
import { isCreatedToday, isTaskOverdue, parseDeadlineKey, toDateKey } from '../utils/date';
import { AnalyticsIcon, CheckCircleIcon, ClockIcon, FlagIcon } from './Icons';

interface Props {
  tasks: Task[];
  dailyGoal?: number;
}

interface CircularRingProps {
  value: number;
  label: string;
  sublabel: string;
  accentId: string;
  fromColor: string;
  toColor: string;
}

function CircularRing({ value, label, sublabel, accentId, fromColor, toColor }: CircularRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="analytics-ring-card">
      <div className="analytics-ring-svg-wrap">
        <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
          <defs>
            <linearGradient id={accentId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={fromColor} />
              <stop offset="100%" stopColor={toColor} />
            </linearGradient>
          </defs>
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="8"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={`url(#${accentId})`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 48 48)"
            style={{ transition: 'stroke-dashoffset 0.65s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <span className="analytics-ring-value">{clamped}%</span>
      </div>
      <div className="analytics-ring-meta">
        <h4>{label}</h4>
        <p>{sublabel}</p>
      </div>
    </div>
  );
}

export default function AnalyticsView({ tasks, dailyGoal = 5 }: Props) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const overallRate = total > 0 ? (completed / total) * 100 : 0;

  const highTasks = tasks.filter((t) => (t.priority ?? 'medium') === 'high');
  const highDone = highTasks.filter((t) => t.completed).length;
  const highRate = highTasks.length > 0 ? (highDone / highTasks.length) * 100 : 0;

  const withDeadline = tasks.filter((t) => Boolean(parseDeadlineKey(t.deadline)));
  const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
  const onTimeCount = withDeadline.length - overdue;
  const onTrackRate = withDeadline.length > 0 ? (onTimeCount / withDeadline.length) * 100 : 100;

  const createdToday = tasks.filter((t) => isCreatedToday(t.createdAt)).length;
  const completedToday = tasks.filter((t) => t.completed && isCreatedToday(t.createdAt)).length;
  const dailyGoalPct = dailyGoal > 0 ? Math.min(100, Math.round((completedToday / dailyGoal) * 100)) : 0;

  // Build 7-day productivity chart from real task createdAt timestamps
  const days = Array.from({ length: 7 }, (_, offset) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - offset));
    const key = toDateKey(d);
    const label = d.toLocaleDateString([], { weekday: 'short' });
    const dayTasks = tasks.filter((t) => {
      const created = new Date(t.createdAt);
      return !Number.isNaN(created.getTime()) && toDateKey(created) === key;
    });
    const dayCompleted = dayTasks.filter((t) => t.completed).length;
    return {
      key,
      label,
      total: dayTasks.length,
      completed: dayCompleted,
    };
  });

  const maxBar = Math.max(1, ...days.map((d) => d.total));

  const priorityGroups = (['high', 'medium', 'low'] as const).map((p) => {
    const group = tasks.filter((t) => (t.priority ?? 'medium') === p);
    const done = group.filter((t) => t.completed).length;
    return {
      priority: p,
      total: group.length,
      done,
      pct: group.length > 0 ? Math.round((done / group.length) * 100) : 0,
    };
  });

  return (
    <div className="analytics-page">
      {/* Top 3 Animated Progress Rings */}
      <section className="analytics-rings-grid" aria-label="Progress indicators">
        <CircularRing
          value={overallRate}
          label="Overall Completion"
          sublabel={`${completed} of ${total} tasks completed`}
          accentId="ring-overall"
          fromColor="#38bdf8"
          toColor="#6366f1"
        />
        <CircularRing
          value={highRate}
          label="High-Priority Focus"
          sublabel={
            highTasks.length > 0
              ? `${highDone} of ${highTasks.length} high-priority done`
              : 'No high-priority tasks yet'
          }
          accentId="ring-priority"
          fromColor="#a855f7"
          toColor="#ec4899"
        />
        <CircularRing
          value={withDeadline.length > 0 ? onTrackRate : 0}
          label="Deadline Health"
          sublabel={
            withDeadline.length > 0
              ? `${overdue} overdue of ${withDeadline.length} scheduled`
              : 'Add deadlines to track schedule health'
          }
          accentId="ring-deadline"
          fromColor="#10b981"
          toColor="#38bdf8"
        />
      </section>

      <div className="analytics-main-grid">
        {/* Weekly Productivity Chart */}
        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Weekly Productivity Chart</h3>
              <p className="panel-subtitle">Tasks created and completed over the past 7 days</p>
            </div>
            <span className="status-pill status-pill--pending">
              <AnalyticsIcon size={13} />
              <span>7-Day Trend</span>
            </span>
          </div>

          <div className="weekly-chart" role="img" aria-label="7 day productivity bar chart">
            {days.map((day) => {
              const totalHeight = Math.round((day.total / maxBar) * 100);
              const doneHeight = Math.round((day.completed / maxBar) * 100);
              return (
                <div key={day.key} className="weekly-col">
                  <div className="weekly-bars-wrap" title={`${day.label}: ${day.completed} completed / ${day.total} created`}>
                    <div className="weekly-bar weekly-bar--total" style={{ height: `${Math.max(day.total > 0 ? 12 : 4, totalHeight)}%` }}>
                      <span className="weekly-bar-tip">{day.total}</span>
                    </div>
                    <div className="weekly-bar weekly-bar--done" style={{ height: `${Math.max(day.completed > 0 ? 12 : 4, doneHeight)}%` }}>
                      <span className="weekly-bar-tip">{day.completed}</span>
                    </div>
                  </div>
                  <span className="weekly-day-label">{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className="breakdown-legend" style={{ marginTop: 14 }}>
            <div className="legend-item">
              <span className="legend-dot legend-dot--indigo" />
              <span>Created tasks</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot legend-dot--emerald" />
              <span>Completed tasks</span>
            </div>
          </div>
        </section>

        {/* Daily Stats & Priority Breakdown */}
        <div className="analytics-side-col">
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Daily Study Snapshot</h3>
                <p className="panel-subtitle">Today&apos;s activity vs daily goal ({dailyGoal} tasks)</p>
              </div>
            </div>

            <div className="daily-stat-rows">
              <div className="daily-stat-box">
                <CheckCircleIcon size={18} />
                <div>
                  <strong>{completedToday}</strong>
                  <span>Completed today</span>
                </div>
              </div>
              <div className="daily-stat-box">
                <ClockIcon size={18} />
                <div>
                  <strong>{createdToday}</strong>
                  <span>Added today</span>
                </div>
              </div>
            </div>

            <div className="breakdown-block" style={{ marginTop: 14 }}>
              <div className="breakdown-bar-head">
                <span>Daily goal progress</span>
                <strong>{dailyGoalPct}%</strong>
              </div>
              <div className="breakdown-bar">
                <div className="breakdown-bar-fill" style={{ width: `${dailyGoalPct}%` }} />
              </div>
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Priority Breakdown</h3>
                <p className="panel-subtitle">Completion rate across priority tiers</p>
              </div>
            </div>

            <div className="priority-bars">
              {priorityGroups.map((g) => (
                <div key={g.priority} className="priority-bar-row">
                  <div className="priority-bar-head">
                    <span className={`priority-pill priority-pill--${g.priority}`}>
                      <FlagIcon size={11} />
                      <span>{g.priority.charAt(0).toUpperCase() + g.priority.slice(1)}</span>
                    </span>
                    <span className="priority-bar-count">
                      {g.done}/{g.total} ({g.pct}%)
                    </span>
                  </div>
                  <div className="priority-track">
                    <div
                      className={`priority-fill priority-fill--${g.priority}`}
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="analytics-summary-note">
              {pending === 0 && total > 0
                ? 'Outstanding work — 100% of your tracked tasks are complete.'
                : `${pending} pending task${pending !== 1 ? 's' : ''} remaining across all priorities.`}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
