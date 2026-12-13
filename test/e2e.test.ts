/**
 * End-to-end tests — Student Task Manager
 *
 * Tests the API via direct imports (same typed client the frontend uses).
 * Run:  npm run test:e2e
 */
import { test } from 'node:test';
import assert from 'node:assert';
import { spawn, type ChildProcess } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { installCookieJar, isServerRunning } from '@aws-blocks/blocks/utils';
import type { api as ApiType, authApi as AuthApiType } from 'aws-blocks';

// Install cookie jar — Node's fetch doesn't persist cookies between requests,
// which would break authenticated API calls.
installCookieJar();

let server: ChildProcess | null = null;
let api: typeof ApiType;
let authApi: typeof AuthApiType;

/**
 * signUpOrIn — idempotent sign-in helper.
 *
 * The local mock persists users across test runs (in .bb-data/).
 * A plain `signUp` call returns `signedOut` with a UserAlreadyExists error
 * when the account already exists, which breaks tests that assume a clean
 * slate.  This helper tries signUp first; if the account already exists it
 * falls back to signIn with the same credentials so the session is always
 * established regardless of prior runs.
 */
async function signUpOrIn(
  client: typeof AuthApiType,
  username: string,
  password: string,
): Promise<void> {
  let state = await client.setAuthState({ action: 'signUp', username, password });
  if (state.state !== 'signedIn') {
    // Account already exists — sign in instead
    state = await client.setAuthState({ action: 'signIn', username, password });
  }
  if (state.state !== 'signedIn') {
    throw new Error(
      `signUpOrIn: could not establish session for ${username}: ${state.error ?? 'unknown error'}`,
    );
  }
}

// ─── Setup ───────────────────────────────────────────────────────────────────

test.before(async () => {
  if (!await isServerRunning()) {
    server = spawn('npm', ['run', 'dev:server'], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
      env: { ...process.env, NODE_OPTIONS: '' },
    });
    server.unref();
    await setTimeout(2000);
  }

  const mod = await import('aws-blocks');
  api = mod.api;
  authApi = mod.authApi;

  // Wait for the server to be ready
  for (let i = 0; i < 30; i++) {
    try {
      await authApi.getAuthState();
      return;
    } catch {
      await setTimeout(1000);
    }
  }
  throw new Error('Dev server did not become ready within 30s');
});

test.after(() => {
  if (server?.pid) {
    try { process.kill(-server.pid, 'SIGTERM'); } catch {}
  }
});

// ─── Auth ─────────────────────────────────────────────────────────────────────

test('auth: starts signed out', async () => {
  const state = await authApi.getAuthState();
  assert.strictEqual(state.state, 'signedOut');
});

test('auth: sign up creates account and signs in', async () => {
  // Uses signUpOrIn so the test is idempotent across repeated runs: if the
  // account already exists in .bb-data the helper falls back to signIn.
  await signUpOrIn(authApi, 'student@example.com', 'TestPass99!');
  const state = await authApi.getAuthState();
  assert.strictEqual(state.state, 'signedIn');
  assert.strictEqual(state.user?.username, 'student@example.com');
});

test('auth: unauthenticated access is rejected', async () => {
  await authApi.setAuthState({ action: 'signOut' });

  await assert.rejects(
    () => api.getTasks(),
    (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      return msg.includes('Authentication') || msg.includes('Session') || msg.includes('401');
    },
  );

  // Sign back in for remaining tests
  await authApi.setAuthState({
    action: 'signIn',
    username: 'student@example.com',
    password: 'TestPass99!',
  });
});

// ─── Task CRUD ────────────────────────────────────────────────────────────────

test('tasks: create a task', async () => {
  const task = await api.createTask('Read chapter 3');
  assert.strictEqual(task.title, 'Read chapter 3');
  assert.strictEqual(task.completed, false);
  assert.ok(task.id);
  assert.ok(task.createdAt);
  assert.strictEqual(task.userId, 'student@example.com');
});

test('tasks: list returns only own tasks', async () => {
  const tasks = await api.getTasks();
  assert.ok(tasks.length >= 1);
  assert.ok(tasks.every((t) => t.userId === 'student@example.com'));
});

test('tasks: toggle marks task complete then incomplete', async () => {
  const [task] = await api.getTasks();
  const toggled = await api.toggleTask(task.id);
  assert.strictEqual(toggled.completed, !task.completed);

  const toggledBack = await api.toggleTask(task.id);
  assert.strictEqual(toggledBack.completed, task.completed);
});

test('tasks: edit updates title', async () => {
  const task = await api.createTask('Old title');
  const updated = await api.updateTask(task.id, 'New title');
  assert.strictEqual(updated.title, 'New title');
  assert.strictEqual(updated.id, task.id);
});

test('tasks: delete removes task', async () => {
  const task = await api.createTask('Temporary task');
  const before = await api.getTasks();
  assert.ok(before.some((t) => t.id === task.id));

  await api.deleteTask(task.id);

  const after = await api.getTasks();
  assert.ok(!after.some((t) => t.id === task.id));
});

test('tasks: create and update preserve priority and deadline', async () => {
  const created = await api.createTask('Java Assignment', {
    priority: 'high',
    deadline: '2026-12-20',
  });
  assert.strictEqual(created.priority, 'high');
  assert.strictEqual(created.deadline, '2026-12-20');

  const updated = await api.updateTask(created.id, 'Java Assignment Final', {
    priority: 'low',
    deadline: '2026-12-22',
  });
  assert.strictEqual(updated.title, 'Java Assignment Final');
  assert.strictEqual(updated.priority, 'low');
  assert.strictEqual(updated.deadline, '2026-12-22');

  await api.deleteTask(created.id);
});

test('profile and preferences: persist per-user settings', async () => {
  const profile = await api.getProfile();
  assert.strictEqual(profile.username, 'student@example.com');

  const saved = await api.savePreferences({
    displayName: 'Alex',
    dailyGoal: 7,
    voiceEnabled: true,
    soundEffectsEnabled: false,
  });
  assert.strictEqual(saved.displayName, 'Alex');
  assert.strictEqual(saved.dailyGoal, 7);
  assert.strictEqual(saved.soundEffectsEnabled, false);

  const loaded = await api.getPreferences();
  assert.strictEqual(loaded.displayName, 'Alex');
  assert.strictEqual(loaded.dailyGoal, 7);
});

// ─── User isolation ───────────────────────────────────────────────────────────

test('tasks: second user cannot see first user tasks', async () => {
  // Record first user's task count
  const user1Tasks = await api.getTasks();

  // Sign in as a different user (account may already exist from a prior run)
  await authApi.setAuthState({ action: 'signOut' });
  await signUpOrIn(authApi, 'other@example.com', 'OtherPass99!');

  const user2Tasks = await api.getTasks();

  // The second user should see no tasks from the first user
  const overlap = user2Tasks.filter((t2) =>
    user1Tasks.some((t1) => t1.id === t2.id),
  );
  assert.strictEqual(overlap.length, 0, 'User 2 should not see User 1 tasks');

  // Clean up — sign back in as user 1
  await authApi.setAuthState({ action: 'signOut' });
  await signUpOrIn(authApi, 'student@example.com', 'TestPass99!');
});
