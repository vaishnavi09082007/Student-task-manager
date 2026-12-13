import React, { useEffect, useState } from 'react';
import type { NavView, Task, UserPreferences } from '../types';
import { getUserInitials, isTaskOverdue } from '../utils/date';
import { CheckCircleIcon, HeartIcon, ShieldIcon, SignOutIcon, SparklesIcon } from './Icons';

interface Props {
  username?: string;
  tasks: Task[];
  preferences: UserPreferences;
  saving: boolean;
  onSavePreferences: (prefs: UserPreferences) => Promise<boolean>;
  onNavigate: (view: NavView) => void;
  onSignOut?: () => void;
}

export default function ProfileView({
  username,
  tasks,
  preferences,
  saving,
  onSavePreferences,
  onNavigate,
  onSignOut,
}: Props) {
  const [displayName, setDisplayName] = useState(preferences.displayName ?? '');
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setDisplayName(preferences.displayName ?? '');
  }, [preferences.displayName]);

  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const highPriority = tasks.filter((t) => (t.priority ?? 'medium') === 'high').length;
  const overdue = tasks.filter((t) => isTaskOverdue(t)).length;

  const shownName = displayName.trim() || username || 'Student';

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(false);
    const ok = await onSavePreferences({
      ...preferences,
      displayName: displayName.trim(),
    });
    if (ok) {
      setSavedMsg(true);
      window.setTimeout(() => setSavedMsg(false), 3000);
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-grid">
        <section className="panel-card profile-hero-card">
          <div className="profile-avatar-lg" aria-hidden="true">
            {getUserInitials(shownName)}
          </div>
          <div className="profile-identity">
            <h3>{shownName}</h3>
            <p>{username ?? 'Authenticated Student'}</p>
            <span className="status-pill status-pill--done">
              <ShieldIcon size={12} />
              <span>Verified Session</span>
            </span>
          </div>

          <div className="profile-stats-row">
            <div className="profile-stat">
              <strong>{total}</strong>
              <span>Total Tasks</span>
            </div>
            <div className="profile-stat">
              <strong>{completed}</strong>
              <span>Completed</span>
            </div>
            <div className="profile-stat">
              <strong>{highPriority}</strong>
              <span>High Priority</span>
            </div>
            <div className="profile-stat">
              <strong>{overdue}</strong>
              <span>Overdue</span>
            </div>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Personalize Profile</h3>
              <p className="panel-subtitle">Set your preferred greeting name across StudyFlow</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="auth-form">
            <div className="form-group">
              <label htmlFor="profile-display-name">Display Name</label>
              <input
                id="profile-display-name"
                type="text"
                className="input-control"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={username ? username.split('@')[0] : 'Your name'}
                maxLength={60}
              />
            </div>

            <div className="form-group">
              <label htmlFor="profile-account-id">Account Email / Username</label>
              <input
                id="profile-account-id"
                type="text"
                className="input-control"
                value={username ?? ''}
                disabled
              />
            </div>

            {savedMsg && (
              <div className="form-success" role="status">
                <CheckCircleIcon size={16} />
                <span>Profile updated successfully.</span>
              </div>
            )}

            <div className="profile-actions-row">
              <button type="submit" className="btn btn-neon" disabled={saving}>
                <SparklesIcon size={15} />
                <span>{saving ? 'Saving…' : 'Update Profile'}</span>
              </button>
              <button
                type="button"
                className="btn btn-glass"
                onClick={() => onNavigate('thankyou')}
              >
                <HeartIcon size={15} />
                <span>Session Wrap-Up</span>
              </button>
              {onSignOut && (
                <button type="button" className="btn btn-secondary" onClick={onSignOut}>
                  <SignOutIcon size={15} />
                  <span>Logout</span>
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
