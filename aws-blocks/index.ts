/**
 * Backend — aws-blocks/index.ts
 *
 * Student Task Manager (StudyFlow) — AuthBasic + KVStore.
 *
 * Data layout in KVStore:
 *   tasks:{userId}        → Task[]           (the user's full task list, stored as JSON array)
 *   prefs:{userId}        → UserPreferences  (user display & audio/workspace preferences)
 *
 * Every API method gates access with auth.requireAuth(context) so users
 * can only read and write their own data.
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
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  userId: string;
  priority?: TaskPriority;
  deadline?: string | null;
}

export interface TaskInputOptions {
  priority?: TaskPriority;
  deadline?: string | null;
}

export interface UserPreferences {
  displayName?: string;
  dailyGoal?: number;
  studyFocusMinutes?: number;
  reducedMotion?: boolean;
  voiceEnabled?: boolean;
  ambientSoundEnabled?: boolean;
  soundEffectsEnabled?: boolean;
  preferredVoiceName?: string;
}

const store = new KVStore<Task[]>(scope, 'tasks');
const prefsStore = new KVStore<UserPreferences>(scope, 'preferences');

const DEFAULT_PREFERENCES: UserPreferences = {
  dailyGoal: 5,
  studyFocusMinutes: 25,
  reducedMotion: false,
  voiceEnabled: true,
  ambientSoundEnabled: false,
  soundEffectsEnabled: true,
};

function normalizePriority(priority?: TaskPriority): TaskPriority {
  if (priority === 'low' || priority === 'medium' || priority === 'high') {
    return priority;
  }
  return 'medium';
}

function normalizeDeadline(deadline?: string | null): string | null {
  if (!deadline) return null;
  const trimmed = deadline.trim();
  return trimmed ? trimmed : null;
}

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
  async createTask(title: string, options?: TaskInputOptions): Promise<Task> {
    const user = await auth.requireAuth(context);
    const tasks = await loadTasks(user.userId);

    const task: Task = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      title: title.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
      userId: user.userId,
      priority: normalizePriority(options?.priority),
      deadline: normalizeDeadline(options?.deadline),
    };

    tasks.push(task);
    await saveTasks(user.userId, tasks);
    return task;
  },

  /** Update the title and optional metadata of an existing task. */
  async updateTask(taskId: string, title: string, options?: TaskInputOptions): Promise<Task> {
    const user = await auth.requireAuth(context);
    const tasks = await loadTasks(user.userId);

    const idx = tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error('Task not found');

    const existing = tasks[idx];
    tasks[idx] = {
      ...existing,
      title: title.trim(),
      priority: options?.priority !== undefined
        ? normalizePriority(options.priority)
        : (existing.priority ?? 'medium'),
      deadline: options?.deadline !== undefined
        ? normalizeDeadline(options.deadline)
        : (existing.deadline ?? null),
    };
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

  /** Return signed-in user profile metadata. */
  async getProfile(): Promise<{ userId: string; username: string; createdAt?: string }> {
    const user = await auth.requireAuth(context);
    return {
      userId: user.userId,
      username: user.username,
      createdAt: user.createdAt,
    };
  },

  /** Load user workspace and audio preferences. */
  async getPreferences(): Promise<UserPreferences> {
    const user = await auth.requireAuth(context);
    const stored = await prefsStore.get(`prefs:${user.userId}`);
    return { ...DEFAULT_PREFERENCES, ...(stored ?? {}) };
  },

  /** Save user workspace and audio preferences. */
  async savePreferences(prefs: UserPreferences): Promise<UserPreferences> {
    const user = await auth.requireAuth(context);
    const current = await prefsStore.get(`prefs:${user.userId}`);
    const merged: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...(current ?? {}),
      ...prefs,
    };
    await prefsStore.put(`prefs:${user.userId}`, merged);
    return merged;
  },
}));
