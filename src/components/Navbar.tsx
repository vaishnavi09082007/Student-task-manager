import React from 'react';
import type { NavView } from '../types';
import { CloseIcon, MenuIcon, PlusIcon, SearchIcon } from './Icons';

interface Props {
  activeView: NavView;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onOpenNewTaskModal: () => void;
}

const VIEW_META: Record<NavView, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your coursework, milestones, and daily progress',
  },
  tasks: {
    title: 'All Tasks',
    subtitle: 'Manage, organize, and update every task in one workspace',
  },
  pending: {
    title: 'Pending Tasks',
    subtitle: 'Focus on assignments and study items waiting to be completed',
  },
  completed: {
    title: 'Completed Tasks',
    subtitle: 'Review everything you have accomplished so far',
  },
};

export default function Navbar({
  activeView,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenNewTaskModal,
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
          className="btn btn-primary navbar-new-btn"
          onClick={onOpenNewTaskModal}
        >
          <PlusIcon size={16} />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
}
