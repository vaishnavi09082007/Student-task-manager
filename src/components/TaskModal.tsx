import React, { useEffect, useState } from 'react';
import { CloseIcon, PlusIcon } from './Icons';

interface Props {
  open: boolean;
  maxLength: number;
  submitting: boolean;
  onSubmit: (title: string) => Promise<boolean>;
  onClose: () => void;
}

export default function TaskModal({ open, maxLength, submitting, onSubmit, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!open) {
      setTitle('');
      setLocalError('');
      return;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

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
    const ok = await onSubmit(trimmed);
    if (ok) {
      setTitle('');
      onClose();
    }
  }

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
              Create new task
            </h3>
            <p className="modal-subtitle">Add an assignment, reading, or study goal to your list.</p>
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
              className="btn btn-primary"
              disabled={submitting || !title.trim()}
            >
              {submitting ? (
                <>
                  <span className="spinner spinner--sm" aria-hidden="true" />
                  Adding…
                </>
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
