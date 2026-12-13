import React, { useState } from 'react';
import type { Task } from '../types';
import { formatTaskDate } from '../utils/date';
import { CheckIcon, EditIcon, TrashIcon } from './Icons';

interface Props {
  tasks: Task[];
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

const MAX_TITLE_LENGTH = 200;

export default function TaskTable({ tasks, onToggle, onEdit, onDelete }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  function startEdit(task: Task) {
    setEditingId(task.id);
    setDraft(task.title);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft('');
  }

  function saveEdit(e: React.FormEvent, id: string) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onEdit(id, trimmed);
    setEditingId(null);
  }

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="task-table">
          <thead>
            <tr>
              <th className="col-check">Done</th>
              <th className="col-title">Task</th>
              <th className="col-status">Status</th>
              <th className="col-date">Created</th>
              <th className="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const isEditing = editingId === task.id;
              return (
                <tr key={task.id} className={task.completed ? 'table-row--done' : ''}>
                  <td className="col-check">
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
                  </td>
                  <td className="col-title">
                    {isEditing ? (
                      <form onSubmit={(e) => saveEdit(e, task.id)} className="task-edit-form">
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') cancelEdit();
                          }}
                          className="task-edit-input"
                          maxLength={MAX_TITLE_LENGTH}
                          autoFocus
                          aria-label="Edit task title"
                        />
                        <div className="task-edit-actions">
                          <button type="submit" className="btn btn-sm btn-primary" disabled={!draft.trim()}>
                            Save
                          </button>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={cancelEdit}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <span className={`table-task-title${task.completed ? ' table-task-title--done' : ''}`}>
                        {task.title}
                      </span>
                    )}
                  </td>
                  <td className="col-status">
                    <span className={`status-pill${task.completed ? ' status-pill--done' : ' status-pill--pending'}`}>
                      <span className="status-dot" aria-hidden="true" />
                      {task.completed ? 'Completed' : 'Pending'}
                    </span>
                  </td>
                  <td className="col-date">
                    <span className="table-date">{formatTaskDate(task.createdAt)}</span>
                  </td>
                  <td className="col-actions">
                    {!isEditing && (
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost-icon"
                          onClick={() => startEdit(task)}
                          aria-label={`Edit "${task.title}"`}
                          title="Edit task"
                        >
                          <EditIcon size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-ghost"
                          onClick={() => onDelete(task.id)}
                          aria-label={`Delete "${task.title}"`}
                          title="Delete task"
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
