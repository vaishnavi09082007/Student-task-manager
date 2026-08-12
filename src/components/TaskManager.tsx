/**
 * TaskManager — the main task CRUD view shown to authenticated users.
 */
import React, { useEffect, useState } from 'react';
import TaskItem from './TaskItem';

interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  userId: string;
}

interface Props {
  api: {
    getTasks: () => Promise<Task[]>;
    createTask: (title: string) => Promise<Task>;
    updateTask: (id: string, title: string) => Promise<Task>;
    toggleTask: (id: string) => Promise<Task>;
    deleteTask: (id: string) => Promise<{ success: true }>;
  };
}

export default function TaskManager({ api }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [adding, setAdding] = useState(false);

  // Load tasks on mount
  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    setLoading(true);
    setError('');
    try {
      const list = await api.getTasks();
      // Newest first
      setTasks([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    setAdding(true);
    setError('');
    try {
      const task = await api.createTask(title);
      setTasks((prev) => [task, ...prev]);
      setNewTitle('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add task.');
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(id: string) {
    try {
      const updated = await api.toggleTask(id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update task.');
    }
  }

  async function handleEdit(id: string, title: string) {
    try {
      const updated = await api.updateTask(id, title);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save task.');
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task.');
    }
  }

  const remaining = tasks.filter((t) => !t.completed).length;

  return (
    <div className="task-manager">
      {/* Add task form */}
      <form onSubmit={handleAdd} className="add-task-form">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="What do you need to do?"
          disabled={adding}
          className="add-task-input"
          aria-label="New task title"
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={adding || !newTitle.trim()}
        >
          {adding ? 'Adding…' : 'Add task'}
        </button>
      </form>

      {/* Error banner */}
      {error && (
        <div className="error-banner" role="alert">
          {error}
          <button
            type="button"
            className="error-dismiss"
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* Task list */}
      {loading ? (
        <div className="loading">Loading your tasks…</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p>No tasks yet. Add one above to get started!</p>
        </div>
      ) : (
        <>
          <ul className="task-list" aria-label="Task list">
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </ul>
          <p className="task-summary">
            {remaining === 0
              ? '🎉 All tasks complete!'
              : `${remaining} task${remaining !== 1 ? 's' : ''} remaining`}
          </p>
        </>
      )}
    </div>
  );
}
