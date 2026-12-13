export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskInputOptions {
  priority?: TaskPriority;
  deadline?: string | null;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  userId: string;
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

export interface TaskApi {
  getTasks: () => Promise<Task[]>;
  createTask: (title: string, options?: TaskInputOptions) => Promise<Task>;
  updateTask: (id: string, title: string, options?: TaskInputOptions) => Promise<Task>;
  toggleTask: (id: string) => Promise<Task>;
  deleteTask: (id: string) => Promise<{ success: true }>;
  getProfile?: () => Promise<{ userId: string; username: string; createdAt?: string }>;
  getPreferences?: () => Promise<UserPreferences>;
  savePreferences?: (prefs: UserPreferences) => Promise<UserPreferences>;
}

export type NavView =
  | 'dashboard'
  | 'tasks'
  | 'calendar'
  | 'analytics'
  | 'voice'
  | 'thankyou'
  | 'settings'
  | 'profile';

export type TaskFilterStatus = 'all' | 'pending' | 'completed';
export type TaskFilterPriority = 'all' | TaskPriority;
export type TaskSort = 'newest' | 'oldest' | 'deadline' | 'priority' | 'alpha';
export type ViewMode = 'list' | 'table';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'success' | 'info' | 'error';
}
