import React, { useState } from 'react';
import type { Task, TaskInputOptions, TaskPriority } from '../types';
import {
  formatDeadlineLabel,
  formatTaskDate,
  isTaskDueToday,
  isTaskOverdue,
  parseDeadlineKey,
} from '../utils/date';
import { AlertCircleIcon, CheckIcon, EditIcon, FlagIcon, TrashIcon } from './Icons';

interface Props {
  tasks: Task[];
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

export default function TaskTable({ tasks, onToggle, onEdit, onDelete }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [draftPriority, setDraftPriority] = useState<TaskPriority>('medium');
  const [draftDeadline, setDraftDeadline] = useState('');

  function startEdit(task: Task) {
    setEditingId(task.id);
    setDraft(task.title);
    setDraftPriority(task.priority ?? 'medium');
    setDraftDeadline(parseDeadlineKey(task.deadline) ?? '');
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft('');
  }

  function saveEdit(e: React.FormEvent, id: string) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onEdit(id, trimmed, {
      priority: draftPriority,
      deadline: draftDeadline.trim() ? draftDeadline.trim() : null,
    });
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
              <th className="col-priority">Priority</th>
              <th className="col-status">Status</th>
              <th className="col-date">Deadline</th>
              <th className="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const isEditing = editingId === task.id;
              const priority: TaskPriority = task.priority ?? 'medium';
              const overdue = isTaskOverdue(task);
              const dueToday = isTaskDueToday(task);
              const deadlineLabel = formatDeadlineLabel(task.deadline);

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
                      <form onSubmit={(e) => saveEdit(e, task.id)} className="task-edit-form task-edit-form--rich">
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
                        <div className="task-edit-extras">
                          <select
                            value={draftPriority}
                            onChange={(e) => setDraftPriority(e.target.value as TaskPriority)}
                            className="select-control select-control--compact"
                            aria-label="Edit priority"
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
                            aria-label="Edit deadline"
                          />
                          <div className="task-edit-actions">
                            <button type="submit" className="btn btn-sm btn-neon" disabled={!draft.trim()}>
                              Save
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={cancelEdit}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <span className={`table-task-title${task.completed ? ' table-task-title--done' : ''}`}>
                        {task.title}
                      </span>
                    )}
                  </td>
                  <td className="col-priority">
                    <span className={`priority-pill priority-pill--${priority}`}>
                      <FlagIcon size={11} />
                      <span>{PRIORITY_LABEL[priority]}</span>
                    </span>
                  </td>
                  <td className="col-status">
                    <span className={`status-pill${task.completed ? ' status-pill--done' : ' status-pill--pending'}`}>
                      <span className="status-dot" aria-hidden="true" />
                      {task.completed ? 'Completed' : 'Pending'}
                    </span>
                  </td>
                  <td className="col-date">
                    {deadlineLabel ? (
                      <span
                        className={`deadline-pill${overdue ? ' deadline-pill--overdue' : dueToday ? ' deadline-pill--today' : ''}`}
                      >
                        {overdue && <AlertCircleIcon size={12} />}
                        <span>{deadlineLabel}</span>
                      </span>
                    ) : (
                      <span className="table-date">{formatTaskDate(task.createdAt)}</span>
                    )}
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
