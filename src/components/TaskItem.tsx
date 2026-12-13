/**
 * TaskItem — a single task row with inline edit, toggle, and delete.
 */
import React, { useEffect, useState } from 'react';
import type { Task } from '../types';
import { formatTaskDate } from '../utils/date';
import { CalendarIcon, CheckIcon, EditIcon, TrashIcon } from './Icons';

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

const MAX_TITLE_LENGTH = 200;

export default function TaskItem({ task, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  useEffect(() => {
    setDraft(task.title);
  }, [task.title]);

  function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onEdit(task.id, trimmed);
    setEditing(false);
  }

  function handleEditCancel() {
    setDraft(task.title);
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') handleEditCancel();
  }

  const formattedDate = formatTaskDate(task.createdAt);

  return (
    <li className={`task-item${task.completed ? ' task-item--done' : ''}`}>
      {/* Custom accessible completion checkbox */}
      <label className="task-check-wrap">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          className="task-checkbox-native"
          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
        />
        <span className={`task-checkbox-ui${task.completed ? ' task-checkbox-ui--checked' : ''}`} aria-hidden="true">
          {task.completed && <CheckIcon size={12} />}
        </span>
      </label>

      {/* Title & metadata — normal or editing mode */}
      {editing ? (
        <form onSubmit={handleEditSubmit} className="task-edit-form">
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
          <div className="task-edit-actions">
            <button type="submit" className="btn btn-sm btn-primary" disabled={!draft.trim()}>
              Save
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleEditCancel}>
              Cancel
            </button>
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
            {formattedDate && (
              <span className="task-date">
                <CalendarIcon size={12} />
                <span>{formattedDate}</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Action buttons — hidden while editing */}
      {!editing && (
        <div className="task-actions">
          <button
            type="button"
            className="btn btn-sm btn-ghost-icon"
            onClick={() => {
              setDraft(task.title);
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
