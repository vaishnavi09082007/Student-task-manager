/**
 * TaskItem — a single task row with inline edit, toggle, and delete.
 */
import React, { useState } from 'react';

interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  userId: string;
}

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export default function TaskItem({ task, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onEdit(task.id, trimmed);
    setEditing(false);
  }

  function handleEditCancel() {
    setDraft(task.title); // reset
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') handleEditCancel();
  }

  return (
    <li className={`task-item${task.completed ? ' task-item--done' : ''}`}>
      {/* Completion checkbox */}
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        className="task-checkbox"
        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
      />

      {/* Title — normal or editing mode */}
      {editing ? (
        <form onSubmit={handleEditSubmit} className="task-edit-form">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            className="task-edit-input"
            autoFocus
            aria-label="Edit task title"
          />
          <button type="submit" className="btn btn-sm btn-primary" disabled={!draft.trim()}>
            Save
          </button>
          <button type="button" className="btn btn-sm btn-outline" onClick={handleEditCancel}>
            Cancel
          </button>
        </form>
      ) : (
        <span className="task-title">{task.title}</span>
      )}

      {/* Action buttons — hidden while editing */}
      {!editing && (
        <div className="task-actions">
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => setEditing(true)}
            aria-label={`Edit "${task.title}"`}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete "${task.title}"`}
          >
            Delete
          </button>
        </div>
      )}
    </li>
  );
}
