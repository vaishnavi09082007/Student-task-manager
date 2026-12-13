/**
 * TaskItem — a single task row with priority badge, deadline/overdue indicator,
 * inline edit (title, priority, deadline), toggle, and delete.
 */
import React, { useEffect, useState } from 'react';
import type { Task, TaskInputOptions, TaskPriority } from '../types';
import {
  formatDeadlineLabel,
  formatTaskDate,
  isTaskDueToday,
  isTaskOverdue,
  parseDeadlineKey,
} from '../utils/date';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckIcon,
  EditIcon,
  FlagIcon,
  TrashIcon,
} from './Icons';

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string, options?: TaskInputOptions) => void;
  onDelete: (id: string) => void;
}

const MAX_TITLE_LENGTH = 200;

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const [draftPriority, setDraftPriority] = useState<TaskPriority>(task.priority ?? 'medium');
  const [draftDeadline, setDraftDeadline] = useState(parseDeadlineKey(task.deadline) ?? '');

  useEffect(() => {
    setDraft(task.title);
    setDraftPriority(task.priority ?? 'medium');
    setDraftDeadline(parseDeadlineKey(task.deadline) ?? '');
  }, [task.title, task.priority, task.deadline]);

  function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onEdit(task.id, trimmed, {
      priority: draftPriority,
      deadline: draftDeadline.trim() ? draftDeadline.trim() : null,
    });
    setEditing(false);
  }

  function handleEditCancel() {
    setDraft(task.title);
    setDraftPriority(task.priority ?? 'medium');
    setDraftDeadline(parseDeadlineKey(task.deadline) ?? '');
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') handleEditCancel();
  }

  const priority: TaskPriority = task.priority ?? 'medium';
  const overdue = isTaskOverdue(task);
  const dueToday = isTaskDueToday(task);
  const deadlineLabel = formatDeadlineLabel(task.deadline);
  const createdLabel = formatTaskDate(task.createdAt);

  return (
    <li
      className={`task-item${task.completed ? ' task-item--done' : ''}${overdue ? ' task-item--overdue' : ''}`}
    >
      {/* Custom accessible completion checkbox */}
      <label className="task-check-wrap">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          className="task-checkbox-native"
          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
        />
        <span
          className={`task-checkbox-ui${task.completed ? ' task-checkbox-ui--checked' : ''}`}
          aria-hidden="true"
        >
          {task.completed && <CheckIcon size={12} />}
        </span>
      </label>

      {editing ? (
        <form onSubmit={handleEditSubmit} className="task-edit-form task-edit-form--rich">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            className="task-edit-input"
            maxLength={MAX_TITLE_LENGTH}
            autoFocus
            aria-label="Edit task title"
          />
          <div className="task-edit-extras">
            <select
              value={draftPriority}
              onChange={(e) => setDraftPriority(e.target.value as TaskPriority)}
              className="select-control select-control--compact"
              aria-label="Task priority"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <input
              type="date"
              value={draftDeadline}
              onChange={(e) => setDraftDeadline(e.target.value)}
              className="input-control input-control--compact"
              aria-label="Task deadline"
            />
            <div className="task-edit-actions">
              <button type="submit" className="btn btn-sm btn-neon" disabled={!draft.trim()}>
                Save
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={handleEditCancel}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="task-content">
          <span className="task-title">{task.title}</span>
          <div className="task-meta">
            <span className={`status-pill${task.completed ? ' status-pill--done' : ' status-pill--pending'}`}>
              <span className="status-dot" aria-hidden="true" />
              {task.completed ? 'Completed' : 'Pending'}
            </span>

            <span className={`priority-pill priority-pill--${priority}`}>
              <FlagIcon size={11} />
              <span>{PRIORITY_LABEL[priority]}</span>
            </span>

            {deadlineLabel && (
              <span
                className={`deadline-pill${overdue ? ' deadline-pill--overdue' : dueToday ? ' deadline-pill--today' : ''}`}
              >
                {overdue ? <AlertCircleIcon size={12} /> : <CalendarIcon size={12} />}
                <span>{deadlineLabel}</span>
              </span>
            )}

            {createdLabel && !deadlineLabel && (
              <span className="task-date">
                <CalendarIcon size={12} />
                <span>{createdLabel}</span>
              </span>
            )}
          </div>
        </div>
      )}

      {!editing && (
        <div className="task-actions">
          <button
            type="button"
            className="btn btn-sm btn-ghost-icon"
            onClick={() => {
              setDraft(task.title);
              setDraftPriority(task.priority ?? 'medium');
              setDraftDeadline(parseDeadlineKey(task.deadline) ?? '');
              setEditing(true);
            }}
            aria-label={`Edit "${task.title}"`}
            title="Edit task"
          >
            <EditIcon size={15} />
            <span className="btn-label-desktop">Edit</span>
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger-ghost"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
          >
            <TrashIcon size={15} />
            <span className="btn-label-desktop">Delete</span>
          </button>
        </div>
      )}
    </li>
  );
}
