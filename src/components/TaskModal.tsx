import React, { useEffect, useState } from 'react';
import type { Task, TaskInputOptions, TaskPriority } from '../types';
import { parseDeadlineKey } from '../utils/date';
import { CloseIcon, PlusIcon } from './Icons';

interface Props {
  open: boolean;
  maxLength: number;
  submitting: boolean;
  initialDeadline?: string | null;
  editingTask?: Task | null;
  onSubmit: (title: string, options?: TaskInputOptions) => Promise<boolean>;
  onClose: () => void;
}

export default function TaskModal({
  open,
  maxLength,
  submitting,
  initialDeadline = null,
  editingTask = null,
  onSubmit,
  onClose,
}: Props) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!open) {
      setTitle('');
      setPriority('medium');
      setDeadline('');
      setLocalError('');
      return;
    }

    if (editingTask) {
      setTitle(editingTask.title);
      setPriority(editingTask.priority ?? 'medium');
      setDeadline(parseDeadlineKey(editingTask.deadline) ?? '');
    } else {
      setTitle('');
      setPriority('medium');
      setDeadline(initialDeadline ?? '');
    }
    setLocalError('');

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose, initialDeadline, editingTask]);

  if (!open) return null;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setLocalError('Please enter a task title.');
      return;
    }
    if (trimmed.length > maxLength) {
      setLocalError(`Task title must be ${maxLength} characters or fewer.`);
      return;
    }
    setLocalError('');
    const ok = await onSubmit(trimmed, {
      priority,
      deadline: deadline.trim() ? deadline.trim() : null,
    });
    if (ok) {
      onClose();
    }
  }

  const isEditing = Boolean(editingTask);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="modal-header modal-header--bordered">
          <div>
            <h3 id="task-modal-title" className="modal-title">
              {isEditing ? 'Edit task details' : 'Create new task'}
            </h3>
            <p className="modal-subtitle">
              {isEditing
                ? 'Update title, priority level, or deadline.'
                : 'Add an assignment, priority, and optional deadline.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="modal-form">
          <div className="form-group">
            <div className="label-row">
              <label htmlFor="modal-task-title">Task description</label>
              <span className="char-counter">
                {title.length}/{maxLength}
              </span>
            </div>
            <input
              id="modal-task-title"
              type="text"
              className="input-control"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder="e.g., Complete Calculus problem set #4"
              maxLength={maxLength}
              disabled={submitting}
              autoFocus
            />
            {localError && (
              <p className="field-error" role="alert">
                {localError}
              </p>
            )}
          </div>

          <div className="modal-two-col">
            <div className="form-group">
              <label htmlFor="modal-task-priority">Priority</label>
              <select
                id="modal-task-priority"
                className="select-control select-control--full"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                disabled={submitting}
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="modal-task-deadline">Deadline (optional)</label>
              <input
                id="modal-task-deadline"
                type="date"
                className="input-control"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-neon"
              disabled={submitting || !title.trim()}
            >
              {submitting ? (
                <>
                  <span className="spinner spinner--sm" aria-hidden="true" />
                  Saving…
                </>
              ) : isEditing ? (
                'Save changes'
              ) : (
                <>
                  <PlusIcon size={16} />
                  Add task
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
