import React from 'react';
import type { NavView } from '../types';
import { CloseIcon, MenuIcon, MicIcon, PlusIcon, SearchIcon } from './Icons';

interface Props {
  activeView: NavView;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onOpenNewTaskModal: () => void;
  onOpenVoice: () => void;
}

const VIEW_META: Record<NavView, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Your daily command center for coursework, goals, and momentum',
  },
  tasks: {
    title: 'My Tasks',
    subtitle: 'Manage priorities, deadlines, and task status in list or table view',
  },
  calendar: {
    title: 'Calendar & Deadlines',
    subtitle: 'Track upcoming due dates, overdue tasks, and important reminders',
  },
  analytics: {
    title: 'Study Analytics',
    subtitle: 'Monitor weekly productivity, completion trends, and priority balance',
  },
  voice: {
    title: 'AI Voice Assistant',
    subtitle: 'Speak commands or type questions to manage your real StudyFlow tasks',
  },
  thankyou: {
    title: 'Session Wrap-Up',
    subtitle: 'Celebrate your progress with motivational quotes and layered audio',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Customize your study goals, motion preferences, and audio controls',
  },
  profile: {
    title: 'Student Profile',
    subtitle: 'Your account identity, display name, and productivity summary',
  },
};

export default function Navbar({
  activeView,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenNewTaskModal,
  onOpenVoice,
}: Props) {
  const meta = VIEW_META[activeView];

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <MenuIcon size={20} />
        </button>
        <div className="navbar-title-group">
          <h1 className="navbar-title">{meta.title}</h1>
          <p className="navbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="navbar-actions">
        <div className="navbar-search" role="search">
          <SearchIcon size={15} className="navbar-search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks…"
            className="navbar-search-input"
            aria-label="Search tasks"
          />
          {searchQuery && (
            <button
              type="button"
              className="navbar-search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn btn-glass navbar-voice-btn"
          onClick={onOpenVoice}
          title="Open Voice Assistant"
          aria-label="Open Voice Assistant"
        >
          <MicIcon size={16} />
          <span className="btn-label-desktop">Voice</span>
        </button>

        <button
          type="button"
          className="btn btn-neon navbar-new-btn"
          onClick={onOpenNewTaskModal}
        >
          <PlusIcon size={16} />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
}
