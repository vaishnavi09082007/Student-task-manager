import type { Task, TaskPriority } from '../types';

export function formatTaskDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfTarget.getTime()) / 86_400_000);

  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  if (diffDays === 0) return `Today, ${timeStr}`;
  if (diffDays === 1) return `Yesterday, ${timeStr}`;
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' }) + `, ${timeStr}`;
  }
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDeadlineKey(deadline?: string | null): string | null {
  if (!deadline) return null;
  // Accepts YYYY-MM-DD or full ISO string
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(deadline.trim());
  if (match) return match[1];
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return null;
  return toDateKey(parsed);
}

export function isTaskOverdue(task: Task): boolean {
  if (task.completed) return false;
  const key = parseDeadlineKey(task.deadline);
  if (!key) return false;
  return key < getTodayDateKey();
}

export function isTaskDueToday(task: Task): boolean {
  if (task.completed) return false;
  const key = parseDeadlineKey(task.deadline);
  if (!key) return false;
  return key === getTodayDateKey();
}

export function formatDeadlineLabel(deadline?: string | null): string {
  const key = parseDeadlineKey(deadline);
  if (!key) return '';
  const todayKey = getTodayDateKey();
  const [y, m, d] = key.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - startToday.getTime()) / 86_400_000);

  if (key === todayKey) return 'Due today';
  if (diffDays === 1) return 'Due tomorrow';
  if (diffDays === -1) return 'Overdue by 1 day';
  if (diffDays < -1) return `Overdue by ${Math.abs(diffDays)} days`;
  if (diffDays > 1 && diffDays <= 6) {
    return `Due ${target.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`;
  }
  return `Due ${target.toLocaleDateString([], { month: 'short', day: 'numeric', year: target.getFullYear() !== now.getFullYear() ? 'numeric' : undefined })}`;
}

export function getPriorityRank(priority?: TaskPriority): number {
  if (priority === 'high') return 3;
  if (priority === 'medium') return 2;
  if (priority === 'low') return 1;
  return 2;
}

export function isCreatedToday(iso: string): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function isCreatedThisWeek(iso: string): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  const diffMs = Date.now() - date.getTime();
  return diffMs >= 0 && diffMs <= 7 * 86_400_000;
}

export function getUserInitials(username?: string): string {
  if (!username) return 'ST';
  const clean = username.split('@')[0].trim();
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'ST';
}

export const MOTIVATIONAL_QUOTES = [
  'Success is the sum of small efforts repeated every day.',
  'Your future is created by what you do today.',
  'Dream big, work hard and make it happen.',
  'Every completed task is one step closer to success.',
  'Believe in yourself. You are capable of amazing things.',
];
