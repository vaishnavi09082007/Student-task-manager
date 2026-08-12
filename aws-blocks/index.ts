/**
 * Backend — aws-blocks/index.ts
 *
 * Student Task Manager — AuthBasic + KVStore only.
 *
 * Data layout in KVStore:
 *   tasks:{userId}        → Task[]   (the user's full task list, stored as JSON array)
 *
 * Every API method gates access with auth.requireAuth(context) so users
 * can only read and write their own tasks.
 */
import { ApiNamespace, Scope, AuthBasic, KVStore } from '@aws-blocks/blocks';

const scope = new Scope('student-task-manager');

// ─── Auth ────────────────────────────────────────────────────────────────────
const auth = new AuthBasic(scope, 'auth', {
  passwordPolicy: { minLength: 8 },
  crossDomain: process.env.BLOCKS_SANDBOX === 'true',
});
export const authApi = auth.createApi();

// ─── Data ────────────────────────────────────────────────────────────────────
// Store task lists as typed arrays. One KV entry per user: key = "tasks:{userId}"
interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  userId: string;
}

const store = new KVStore<Task[]>(scope, 'tasks');

// Helper: load a user's task list (never returns null)
async function loadTasks(userId: string): Promise<Task[]> {
  return (await store.get(`tasks:${userId}`)) ?? [];
}

// Helper: save a user's task list
async function saveTasks(userId: string, tasks: Task[]): Promise<void> {
  await store.put(`tasks:${userId}`, tasks);
}

// ─── API ─────────────────────────────────────────────────────────────────────
export const api = new ApiNamespace(scope, 'api', (context) => ({

  /** Return all tasks for the signed-in user. */
  async getTasks(): Promise<Task[]> {
    const user = await auth.requireAuth(context);
    return loadTasks(user.userId);
  },

  /** Create a new task and return it. */
  async createTask(title: string): Promise<Task> {
    const user = await auth.requireAuth(context);
    const tasks = await loadTasks(user.userId);

    const task: Task = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      title: title.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
      userId: user.userId,
    };

    tasks.push(task);
    await saveTasks(user.userId, tasks);
    return task;
  },

  /** Update the title of an existing task. */
  async updateTask(taskId: string, title: string): Promise<Task> {
    const user = await auth.requireAuth(context);
    const tasks = await loadTasks(user.userId);

    const idx = tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error('Task not found');

    tasks[idx] = { ...tasks[idx], title: title.trim() };
    await saveTasks(user.userId, tasks);
    return tasks[idx];
  },

  /** Toggle the completed state of a task. */
  async toggleTask(taskId: string): Promise<Task> {
    const user = await auth.requireAuth(context);
    const tasks = await loadTasks(user.userId);

    const idx = tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error('Task not found');

    tasks[idx] = { ...tasks[idx], completed: !tasks[idx].completed };
    await saveTasks(user.userId, tasks);
    return tasks[idx];
  },

  /** Delete a task by ID. */
  async deleteTask(taskId: string): Promise<{ success: true }> {
    const user = await auth.requireAuth(context);
    const tasks = await loadTasks(user.userId);

    const filtered = tasks.filter((t) => t.id !== taskId);
    if (filtered.length === tasks.length) throw new Error('Task not found');

    await saveTasks(user.userId, filtered);
    return { success: true };
  },
}));
