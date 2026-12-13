import React, { useEffect } from 'react';
import type { NavView } from '../types';
import { getUserInitials } from '../utils/date';
import {
  BrandLogo,
  CheckCircleIcon,
  ClockIcon,
  CloseIcon,
  DashboardIcon,
  SignOutIcon,
  TasksIcon,
} from './Icons';

interface Props {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  totalCount: number;
  pendingCount: number;
  completedCount: number;
  username?: string;
  onSignOut?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({
  activeView,
  onSelectView,
  totalCount,
  pendingCount,
  completedCount,
  username,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: Props) {
  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseMobile();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navItems: Array<{
    id: NavView;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { id: 'tasks', label: 'All Tasks', icon: <TasksIcon />, badge: totalCount },
    { id: 'pending', label: 'Pending', icon: <ClockIcon />, badge: pendingCount },
    { id: 'completed', label: 'Completed', icon: <CheckCircleIcon />, badge: completedCount },
  ];

  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar${mobileOpen ? ' sidebar--open' : ''}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <BrandLogo size={34} />
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-name">StudyFlow</span>
              <span className="sidebar-brand-sub">Student Task Manager</span>
            </div>
            <button
              type="button"
              className="icon-btn sidebar-close-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <div className="sidebar-section">
            <span className="sidebar-section-label">Workspace</span>
            <nav className="sidebar-nav">
              {navItems.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-nav-item${isActive ? ' sidebar-nav-item--active' : ''}`}
                    onClick={() => {
                      onSelectView(item.id);
                      onCloseMobile();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="sidebar-nav-icon">{item.icon}</span>
                    <span className="sidebar-nav-label">{item.label}</span>
                    {typeof item.badge === 'number' && (
                      <span className={`sidebar-nav-badge${isActive ? ' sidebar-nav-badge--active' : ''}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-progress-card">
            <div className="sidebar-progress-head">
              <span>Study progress</span>
              <strong>{completionPct}%</strong>
            </div>
            <div className="progress-track" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="sidebar-progress-caption">
              {totalCount === 0
                ? 'Add tasks to track progress'
                : `${completedCount} of ${totalCount} tasks completed`}
            </p>
          </div>
        </div>

        <div className="sidebar-footer">
          {username && (
            <div className="user-profile-card">
              <div className="user-avatar" aria-hidden="true">
                {getUserInitials(username)}
              </div>
              <div className="user-meta">
                <span className="user-name" title={username}>
                  {username}
                </span>
                <span className="user-role">Student account</span>
              </div>
            </div>
          )}

          {onSignOut && (
            <button
              type="button"
              className="btn btn-ghost btn-full sidebar-signout"
              onClick={onSignOut}
            >
              <SignOutIcon size={16} />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
