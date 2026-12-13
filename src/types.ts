export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  userId: string;
}

export interface TaskApi {
  getTasks: () => Promise<Task[]>;
  createTask: (title: string) => Promise<Task>;
  updateTask: (id: string, title: string) => Promise<Task>;
  toggleTask: (id: string) => Promise<Task>;
  deleteTask: (id: string) => Promise<{ success: true }>;
}

export type NavView = 'dashboard' | 'tasks' | 'pending' | 'completed';
export type TaskSort = 'newest' | 'oldest' | 'alpha';
export type ViewMode = 'list' | 'table';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'success' | 'info' | 'error';
}
