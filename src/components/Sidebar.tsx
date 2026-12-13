import React, { useEffect } from 'react';
import type { NavView } from '../types';
import { getUserInitials } from '../utils/date';
import {
  AnalyticsIcon,
  BrandLogo,
  CalendarIcon,
  CloseIcon,
  DashboardIcon,
  HeartIcon,
  MicIcon,
  SettingsIcon,
  SignOutIcon,
  TasksIcon,
  UserIcon,
} from './Icons';

interface Props {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  totalCount: number;
  pendingCount: number;
  completedCount: number;
  overdueCount: number;
  username?: string;
  displayName?: string;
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
  overdueCount,
  username,
  displayName,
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

  const primaryNav: Array<{
    id: NavView;
    label: string;
    icon: React.ReactNode;
    badge?: number | string;
    badgeTone?: 'warning' | 'default';
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { id: 'tasks', label: 'My Tasks', icon: <TasksIcon />, badge: pendingCount > 0 ? pendingCount : totalCount },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: <CalendarIcon size={18} />,
      badge: overdueCount > 0 ? `${overdueCount}!` : undefined,
      badgeTone: overdueCount > 0 ? 'warning' : 'default',
    },
    { id: 'analytics', label: 'Analytics', icon: <AnalyticsIcon /> },
    { id: 'voice', label: 'Voice Assistant', icon: <MicIcon /> },
  ];

  const secondaryNav: Array<{
    id: NavView;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'thankyou', label: 'Thank You', icon: <HeartIcon /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon size={18} /> },
  ];

  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const shownName = displayName?.trim() || username || 'Student';

  function navigateTo(view: NavView) {
    onSelectView(view);
    onCloseMobile();
  }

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
            <BrandLogo size={34} animated />
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-name">StudyFlow</span>
              <span className="sidebar-brand-sub">Productivity Studio</span>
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
              {primaryNav.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-nav-item${isActive ? ' sidebar-nav-item--active' : ''}`}
                    onClick={() => navigateTo(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="sidebar-nav-icon">{item.icon}</span>
                    <span className="sidebar-nav-label">{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`sidebar-nav-badge${isActive ? ' sidebar-nav-badge--active' : ''}${item.badgeTone === 'warning' ? ' sidebar-nav-badge--warning' : ''}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-section">
            <span className="sidebar-section-label">Experience & Account</span>
            <nav className="sidebar-nav">
              {secondaryNav.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-nav-item${isActive ? ' sidebar-nav-item--active' : ''}`}
                    onClick={() => navigateTo(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="sidebar-nav-icon">{item.icon}</span>
                    <span className="sidebar-nav-label">{item.label}</span>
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
            <button
              type="button"
              className="user-profile-card user-profile-card--btn"
              onClick={() => navigateTo('profile')}
              title="Open Profile"
            >
              <div className="user-avatar" aria-hidden="true">
                {getUserInitials(shownName)}
              </div>
              <div className="user-meta">
                <span className="user-name">{shownName}</span>
                <span className="user-role">{username}</span>
              </div>
            </button>
          )}

          {onSignOut && (
            <button
              type="button"
              className="btn btn-ghost btn-full sidebar-signout"
              onClick={onSignOut}
            >
              <SignOutIcon size={16} />
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
